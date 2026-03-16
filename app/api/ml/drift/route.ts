import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

// GET: List drift metrics (filtered by model or feature)
export async function GET(req: NextRequest) {
    try {
        const user = await requireAuth(req);
        if (user instanceof Response) return user;

        const { searchParams } = new URL(req.url);
        const modelId = searchParams.get("modelId");
        const featureName = searchParams.get("featureName");
        const limit = parseInt(searchParams.get("limit") || "50");

        const where: any = {};
        if (modelId) where.modelId = modelId;
        if (featureName) where.featureName = featureName;

        const metrics = await prisma.driftMetric.findMany({
            where,
            orderBy: { detectedAt: "desc" },
            take: limit,
            include: { trainedModel: { select: { name: true, version: true } } }
        });

        return NextResponse.json({ data: metrics });

    } catch (error) {
        console.error("Drift API error:", error);
        return NextResponse.json({ error: "Internal Error" }, { status: 500 });
    }
}

// POST: Submit a drift metric (e.g. from Python job)
export async function POST(req: NextRequest) {
    try {
        const user = await requireAuth(req);
        if (user instanceof Response) return user;

        // Ideally restrict to ADMIN or SYSTEM role, or API Key (if implemented)
        // For now session auth is fine

        const body = await req.json();
        const { modelId, featureName, driftScore, metricType } = body;

        if (!featureName || driftScore === undefined || !metricType) {
            return NextResponse.json({ error: "Invalid fields" }, { status: 400 });
        }

        const metric = await prisma.driftMetric.create({
            data: {
                modelId, // optional
                featureName,
                driftScore,
                metricType
            }
        });

        return NextResponse.json({ success: true, id: metric.id });

    } catch (error) {
        console.error("Drift submission error:", error);
        return NextResponse.json({ error: "Internal Error" }, { status: 500 });
    }
}
