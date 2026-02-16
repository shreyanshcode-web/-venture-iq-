export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";

const FASTAPI_URL = process.env.FASTAPI_URL || "http://100.65.197.105:8000";
const OLLAMA_URL = process.env.OLLAMA_URL || "http://100.65.197.105:11434";
const DEFAULT_LLM = "gemma:2";
const TIMEOUT_MS = 45_000;

/* ------------------------------------------------------------------ */
/*  Request body                                                       */
/* ------------------------------------------------------------------ */

interface PredictRequestBody {
    industry_growth_rate: number;
    competition_density: number;
    initial_capital: number;
    monthly_burn: number;
    founder_experience_years: number;
    team_size: number;
    customer_acquisition_cost: number;
    lifetime_value: number;
    time_to_market: number;
    market_size: number;
    llm_model?: string;
}

/* ------------------------------------------------------------------ */
/*  POST handler — ML prediction + LLM explanation                     */
/* ------------------------------------------------------------------ */

export async function POST(request: NextRequest) {
    try {
        const body = (await request.json()) as PredictRequestBody;
        const { llm_model, ...features } = body;

        /* ---- Step 1: ML prediction via FastAPI ---- */
        let mlResult: { survival_probability: number; model_used: string; model_roc_auc: number };

        try {
            const mlResponse = await fetch(`${FASTAPI_URL}/predict`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(features),
            });

            if (!mlResponse.ok) {
                const err = await mlResponse.json().catch(() => ({ detail: "ML server error" }));
                return NextResponse.json(
                    { success: false, error: err.detail || "ML prediction failed." },
                    { status: 502 }
                );
            }

            mlResult = await mlResponse.json();
        } catch {
            return NextResponse.json(
                { success: false, error: "Could not connect to ML server." },
                { status: 502 }
            );
        }

        /* ---- Step 2: LLM explanation via Ollama ---- */
        const llmPrompt = `You are VentureIQ, a strict venture analyst.

An ML model (${mlResult.model_used}, ROC-AUC: ${mlResult.model_roc_auc}) predicts this startup has a ${mlResult.survival_probability}% survival probability.

Here are the startup's features:
- Industry Growth Rate: ${features.industry_growth_rate}
- Competition Density: ${features.competition_density}
- Initial Capital: $${features.initial_capital.toLocaleString()}
- Monthly Burn: $${features.monthly_burn.toLocaleString()}
- Founder Experience: ${features.founder_experience_years} years
- Team Size: ${features.team_size}
- Customer Acquisition Cost: $${features.customer_acquisition_cost}
- Lifetime Value: $${features.lifetime_value}
- Time to Market: ${features.time_to_market} months
- Market Size: $${features.market_size.toLocaleString()}

Explain in 3-5 concise paragraphs WHY most startups with these metrics succeed or fail. Be analytical, not motivational. Reference specific numbers from the features.`;

        let explanation = "LLM explanation unavailable.";

        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

            const llmResponse = await fetch(`${OLLAMA_URL}/api/generate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    model: llm_model || DEFAULT_LLM,
                    prompt: llmPrompt,
                    stream: false,
                }),
                signal: controller.signal,
            });

            clearTimeout(timeout);

            if (llmResponse.ok) {
                const llmData = await llmResponse.json();
                if (llmData.response && llmData.response.trim().length > 0) {
                    explanation = llmData.response.trim();
                }
            }
        } catch {
            // LLM failure is non-fatal — we still return the ML prediction
        }

        /* ---- Return combined result ---- */
        return NextResponse.json({
            success: true,
            survival_probability: mlResult.survival_probability,
            model_used: mlResult.model_used,
            model_roc_auc: mlResult.model_roc_auc,
            explanation,
        });
    } catch (error: unknown) {
        console.error("[ml/predict] Unexpected error:", error);
        return NextResponse.json(
            { success: false, error: "An unexpected server error occurred." },
            { status: 500 }
        );
    }
}
