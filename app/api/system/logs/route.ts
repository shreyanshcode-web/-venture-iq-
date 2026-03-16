export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRole } from "@/lib/api-auth";

// GET /api/system/logs — query system resource logs with time range
export async function GET(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const roleError = requireRole(result.user, "ADMIN", "ANALYST");
    if (roleError) return roleError;

    const { searchParams } = new URL(request.url);
    const hours = parseInt(searchParams.get("hours") || "24", 10);
    const type = searchParams.get("type") || "system"; // "system" | "ollama"
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    if (type === "ollama") {
        const logs = await prisma.ollamaStatusLog.findMany({
            where: { checkedAt: { gte: since } },
            orderBy: { checkedAt: "desc" },
            take: 200,
        });
        return NextResponse.json({ success: true, logs });
    }

    const logs = await prisma.systemResourceLog.findMany({
        where: { recordedAt: { gte: since } },
        orderBy: { recordedAt: "desc" },
        take: 200,
    });

    return NextResponse.json({ success: true, logs });
}
