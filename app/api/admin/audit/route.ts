export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRole } from "@/lib/api-auth";

// GET /api/admin/audit — query audit logs with filters
export async function GET(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const roleError = requireRole(result.user, "ADMIN");
    if (roleError) return roleError;

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const action = searchParams.get("action");
    const entityType = searchParams.get("entityType");
    const hours = parseInt(searchParams.get("hours") || "168", 10); // 7 days default
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = Math.min(parseInt(searchParams.get("limit") || "50", 10), 200);

    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    const where: Record<string, unknown> = { createdAt: { gte: since } };
    if (userId) where.userId = userId;
    if (action) where.action = action;
    if (entityType) where.entityType = entityType;

    const [logs, total] = await Promise.all([
        prisma.auditLog.findMany({
            where,
            include: { user: { select: { name: true, email: true } } },
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma.auditLog.count({ where }),
    ]);

    return NextResponse.json({ success: true, logs, total, page, limit });
}
