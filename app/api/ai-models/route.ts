export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

// GET /api/ai-models — list registered AI models with versions
export async function GET(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const models = await prisma.aiModelRegistry.findMany({
        include: {
            versions: { orderBy: { createdAt: "desc" }, take: 5 },
            _count: { select: { performanceLogs: true, usageAnalytics: true } },
        },
        orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, models });
}
