export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

// GET /api/ml/models — list all trained models with metrics
export async function GET(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const models = await prisma.trainedModel.findMany({
        include: {
            metrics: true,
            featureImportances: {
                orderBy: { importance: "desc" },
                take: 10,
            },
        },
        orderBy: { trainedAt: "desc" },
        take: 50,
    });

    return NextResponse.json({ success: true, models });
}
