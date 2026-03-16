export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRole } from "@/lib/api-auth";

// GET /api/admin/analytics — dashboard analytics
export async function GET(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const roleError = requireRole(result.user, "ADMIN", "ANALYST");
    if (roleError) return roleError;

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
        totalUsers,
        newUsersLast30d,
        totalChatSessions,
        totalMessages,
        totalPredictions,
        totalDatasets,
        activeSubscriptions,
        openTickets,
        recentLoginAttempts,
    ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
        prisma.chatSession.count(),
        prisma.message.count(),
        prisma.predictionHistory.count(),
        prisma.uploadedDataset.count(),
        prisma.userSubscription.count({ where: { status: "ACTIVE" } }),
        prisma.supportTicket.count({ where: { status: "OPEN" } }),
        prisma.loginAttempt.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
    ]);

    return NextResponse.json({
        success: true,
        analytics: {
            users: { total: totalUsers, newLast30d: newUsersLast30d },
            chat: { totalSessions: totalChatSessions, totalMessages },
            ml: { totalPredictions, totalDatasets },
            billing: { activeSubscriptions },
            support: { openTickets },
            security: { loginAttemptsLast7d: recentLoginAttempts },
        },
    });
}
