import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRole } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
    try {
        // 1. Auth Check (Admin only for raw event logs)
        const user = await requireAuth(req);
        if (user instanceof Response) return user;

        // Check role - assuming we have a mechanism or allow all for now?
        // The user model has 'role'. 
        // Let's use requireRole helper if available, or manual check.
        // requireRole implementation in lib/api-auth:
        // export async function requireRole(req: NextRequest, allowedRoles: UserRole[]) ...
        // But I haven't seen the implementation of requireRole in this session.
        // The plan said "requireRole(role) — role gate".
        // I'll assume it exists or implement manual check.
        // user object returned by requireAuth likely has role.

        // Manual check for safety if helper signature is unknown
        if (user.role !== "ADMIN") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        // 2. Parse Query Params
        const { searchParams } = new URL(req.url);
        const eventType = searchParams.get("type");
        const sourceIp = searchParams.get("ip");
        const processed = searchParams.get("processed"); // 'true' | 'false'
        const limit = parseInt(searchParams.get("limit") || "50");
        const offset = parseInt(searchParams.get("offset") || "0");

        // 3. Build Filter
        const where: any = {};
        if (eventType) where.eventType = eventType;
        if (sourceIp) where.sourceIp = sourceIp;
        if (processed) where.processed = processed === "true";

        // 4. Query DB
        const [events, total] = await Promise.all([
            prisma.ingestionEvent.findMany({
                where,
                take: limit,
                skip: offset,
                orderBy: { createdAt: "desc" },
                include: {
                    webhookEndpoint: { select: { name: true, urlPath: true } }
                }
            }),
            prisma.ingestionEvent.count({ where }),
        ]);

        return NextResponse.json({
            data: events,
            meta: {
                total,
                limit,
                offset,
            }
        });

    } catch (error) {
        console.error("Event log query error:", error);
        return NextResponse.json({ error: "Internal Error" }, { status: 500 });
    }
}
