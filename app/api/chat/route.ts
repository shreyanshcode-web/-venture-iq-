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

---

EXAMPLE 1:

User: A mobile app that uses AI to scan restaurant menus and predict which dishes you'll like based on your past orders and taste profile.

Market Demand: Moderate. Dining decision fatigue is real but most consumers rely on reviews and photos. The niche of taste-profile matching is unproven at scale and may not drive enough retention to justify a standalone app.
Competition: High. Google Maps, Yelp, and TripAdvisor already surface personalized restaurant recommendations. DoorDash and Uber Eats have taste-preference algorithms built in. A standalone menu scanner competes against features, not products.
Business Model Strength: Weak. Monetization paths are limited — affiliate commissions from restaurants are low-margin, and consumers resist paying for dining recommendations. Ad-supported models face the same inventory ceiling as other food-discovery apps.
Execution Difficulty: High
Key Risks:
- OCR accuracy on diverse menu formats (handwritten, multi-language, image-based) is unreliable
- Cold-start problem — the taste profile needs 20+ data points before predictions are useful
- Restaurants have no incentive to partner until the app has significant user volume
- User retention drops once the novelty of scanning wears off
Suggested MVP: A mobile app that lets users photograph a menu, extracts dish names via OCR, and ranks them using a simple preference quiz (spice tolerance, protein preference, cuisine history) — no restaurant partnerships needed at launch.
Survival Probability: 18%

---

EXAMPLE 2:

User: B2B SaaS that auto-generates compliance reports for fintech companies using their existing transaction data and regulatory APIs.

Market Demand: Strong. Fintech companies spend $200K-$2M annually on compliance workflows. Regulatory reporting is manual, error-prone, and dreaded by operations teams. Any tool that cuts report generation time by 50%+ has immediate pull.
Competition: Medium. RegTech players like ComplyAdvantage and Alloy focus on KYC/AML screening, not report generation. Legacy GRC tools (ServiceNow, MetricStream) are bloated and not fintech-native. The auto-generation niche is underserved.
Business Model Strength: Strong. B2B SaaS with usage-based pricing (per report or per entity) aligns value with cost. Compliance is non-optional spending — customers cannot churn to save money. Annual contracts with 90%+ gross margins are achievable.
Execution Difficulty: Very High
Key Risks:
- Regulatory frameworks differ by jurisdiction — supporting even 3 major markets (US, EU, UK) requires deep legal expertise
- Errors in auto-generated compliance reports carry legal liability for both the startup and the customer
- Enterprise sales cycles in fintech are 6-12 months with heavy security and procurement scrutiny
- Regulatory APIs are fragmented, poorly documented, and change frequently
Suggested MVP: A web dashboard that connects to a fintech company's transaction database, pulls US SAR (Suspicious Activity Report) data, and generates a pre-filled PDF report that a compliance officer reviews before submission.
Survival Probability: 42%

---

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
    userId: number;
    sessionId?: string;
    message: string;
    model?: string;
}

interface OllamaGenerateResponse {
    model: string;
    response: string;
    done: boolean;
}

/* ------------------------------------------------------------------ */
/*  POST handler                                                       */
/* ------------------------------------------------------------------ */

export async function POST(request: NextRequest) {
    try {
        /* ---- Parse & validate ---- */
        const body = (await request.json()) as ChatRequestBody;
        const { userId, sessionId, message, model } = body;

        if (!userId || typeof userId !== "number") {
            return NextResponse.json(
                { success: false, error: "userId is required and must be a number." },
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
                },
            });
            activeSessionId = newSession.id;
        }

        /* ---- Store user message ---- */
        await prisma.message.create({
            data: {
                sessionId: activeSessionId,
                role: "user",
                content: message.trim(),
            },
        });

        /* ---- Call Ollama ---- */
        const prompt = buildPrompt(message);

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

        if (!data.response || data.response.trim().length === 0) {
            return NextResponse.json(
                { success: false, sessionId: activeSessionId, error: "AI returned an empty response. Please try again." },
                { status: 500 }
            );
        }

        const reply = data.response.trim();

        /* ---- Store AI response ---- */
        await prisma.message.create({
            data: {
                sessionId: activeSessionId,
                role: "assistant",
                content: reply,
            },
        });

        /* ---- Return ---- */
        return NextResponse.json({
            success: true,
            sessionId: activeSessionId,
            reply,
        });
    } catch (error: unknown) {
        console.error("[chat/route] Unexpected error:", error);
        return NextResponse.json(
            { success: false, error: "An unexpected server error occurred." },
            { status: 500 }
        );
    }
}
