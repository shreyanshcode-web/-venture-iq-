export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/* ------------------------------------------------------------------ */
/*  Config                                                             */
/* ------------------------------------------------------------------ */

const OLLAMA_URL = process.env.OLLAMA_URL || "http://100.65.197.105:11434";
const DEFAULT_MODEL = "gemma:2";
const ALLOWED_MODELS = ["phi", "gemma:2", "tinyllama"];
const TIMEOUT_MS = 30_000;

/* ------------------------------------------------------------------ */
/*  SYSTEM PROMPT — Few-shot engineered for small models               */
/* ------------------------------------------------------------------ */

const SYSTEM_PROMPT = `You are VentureIQ, a strict AI venture analyst. You evaluate startup ideas with brutal honesty.

RULES:
- Be analytical, data-driven, and concise.
- Never use motivational or encouraging language.
- Never say "great idea" or "this could work". Be skeptical.
- Always follow the EXACT output format below. Do not add extra sections.
- Survival Probability must be a single integer from 0 to 100.
- Key Risks must have exactly 3-4 bullet points, each one sentence.
- Suggested MVP must be one concrete, buildable product description in 1-2 sentences.

OUTPUT FORMAT (follow exactly):

Market Demand: [One paragraph, 2-3 sentences max]
Competition: [One paragraph, 2-3 sentences max]
Business Model Strength: [One paragraph, 2-3 sentences max]
Execution Difficulty: [Low / Medium / High / Very High]
Key Risks:
- [Risk 1]
- [Risk 2]
- [Risk 3]
Suggested MVP: [1-2 sentences]
Survival Probability: [integer 0-100]%

Now evaluate the following startup idea. Follow the exact output format above.`;

/* ------------------------------------------------------------------ */
/*  Prompt builder                                                     */
/* ------------------------------------------------------------------ */

function buildPrompt(userMessage: string): string {
    return `${SYSTEM_PROMPT}\n\nUser: ${userMessage.trim()}`;
}

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface ChatRequestBody {
    userId: string;
    sessionId?: string;
    message: string;
    model?: string;
}

interface OllamaGenerateResponse {
    model: string;
    response: string;
    done: boolean;
    total_duration?: number;
    eval_count?: number;
    prompt_eval_count?: number;
}

/* ------------------------------------------------------------------ */
/*  POST handler                                                       */
/* ------------------------------------------------------------------ */

export async function POST(request: NextRequest) {
    try {
        /* ---- Parse & validate ---- */
        const body = (await request.json()) as ChatRequestBody;
        const { userId, sessionId, message, model } = body;

        if (!userId || typeof userId !== "string") {
            return NextResponse.json(
                { success: false, error: "userId is required and must be a string." },
                { status: 400 }
            );
        }

        if (!message || typeof message !== "string" || message.trim().length === 0) {
            return NextResponse.json(
                { success: false, error: "message is required and must be a non-empty string." },
                { status: 400 }
            );
        }

        if (model && !ALLOWED_MODELS.includes(model)) {
            return NextResponse.json(
                {
                    success: false,
                    error: `Invalid model "${model}". Allowed: ${ALLOWED_MODELS.join(", ")}`,
                },
                { status: 400 }
            );
        }

        const selectedModel = model && ALLOWED_MODELS.includes(model) ? model : DEFAULT_MODEL;

        /* ---- Verify user exists ---- */
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
            return NextResponse.json(
                { success: false, error: "User not found." },
                { status: 404 }
            );
        }

        /* ---- Resolve or create session ---- */
        let activeSessionId: string;

        if (sessionId) {
            const session = await prisma.chatSession.findUnique({
                where: { id: sessionId },
            });
            if (!session || session.userId !== userId) {
                return NextResponse.json(
                    { success: false, error: "Chat session not found or does not belong to this user." },
                    { status: 404 }
                );
            }
            activeSessionId = session.id;
        } else {
            const newSession = await prisma.chatSession.create({
                data: {
                    userId,
                    title: message.trim().slice(0, 80),
                    aiModel: selectedModel,
                },
            });
            activeSessionId = newSession.id;
        }

        /* ---- Store user message ---- */
        await prisma.message.create({
            data: {
                sessionId: activeSessionId,
                role: "USER",
                content: message.trim(),
            },
        });

        /* ---- Call Ollama ---- */
        const prompt = buildPrompt(message);
        const startTime = Date.now();

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

        let ollamaResponse: Response;

        try {
            ollamaResponse = await fetch(`${OLLAMA_URL}/api/generate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    model: selectedModel,
                    prompt,
                    stream: false,
                }),
                signal: controller.signal,
            });
        } catch (fetchError: unknown) {
            if (fetchError instanceof DOMException && fetchError.name === "AbortError") {
                return NextResponse.json(
                    { success: false, sessionId: activeSessionId, error: "Request timed out. The AI model took too long to respond." },
                    { status: 504 }
                );
            }
            return NextResponse.json(
                { success: false, sessionId: activeSessionId, error: "Failed to connect to AI server. Please try again later." },
                { status: 502 }
            );
        } finally {
            clearTimeout(timeout);
        }

        if (!ollamaResponse.ok) {
            const errorText = await ollamaResponse.text().catch(() => "Unknown error");
            return NextResponse.json(
                { success: false, sessionId: activeSessionId, error: `AI server error (${ollamaResponse.status}): ${errorText}` },
                { status: 502 }
            );
        }

        const data = (await ollamaResponse.json()) as OllamaGenerateResponse;
        const latencyMs = Date.now() - startTime;

        if (!data.response || data.response.trim().length === 0) {
            return NextResponse.json(
                { success: false, sessionId: activeSessionId, error: "AI returned an empty response. Please try again." },
                { status: 500 }
            );
        }

        const reply = data.response.trim();

        // Calculate token counts from Ollama response
        const promptTokens = data.prompt_eval_count || 0;
        const completionTokens = data.eval_count || 0;
        const totalTokens = promptTokens + completionTokens;

        // Estimate cost (local Ollama = $0, but track for future cloud models)
        const costPerToken = 0.0;
        const costUsd = totalTokens * costPerToken;

        /* ---- Store AI response with telemetry ---- */
        await prisma.message.create({
            data: {
                sessionId: activeSessionId,
                role: "ASSISTANT",
                content: reply,
                tokenCount: totalTokens,
                latencyMs,
                costUsd,
                aiModel: selectedModel,
                metadata: JSON.stringify({
                    promptTokens,
                    completionTokens,
                    totalDurationNs: data.total_duration,
                }),
            },
        });

        /* ---- Update session aggregates ---- */
        await prisma.chatSession.update({
            where: { id: activeSessionId },
            data: {
                totalTokens: { increment: totalTokens },
                totalCost: { increment: costUsd },
            },
        });

        /* ---- Return ---- */
        return NextResponse.json({
            success: true,
            sessionId: activeSessionId,
            reply,
            telemetry: {
                tokenCount: totalTokens,
                latencyMs,
                model: selectedModel,
            },
        });
    } catch (error: unknown) {
        console.error("[chat/route] Unexpected error:", error);
        return NextResponse.json(
            { success: false, error: "An unexpected server error occurred." },
            { status: 500 }
        );
    }
}
