export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/chat/sessions?userId=<int>
 * Lists all chat sessions for a user, ordered by most recent first.
 */
export async function GET(request: NextRequest) {
    try {
        const userIdParam = request.nextUrl.searchParams.get("userId");

        if (!userIdParam) {
            return NextResponse.json(
                { success: false, error: "userId query parameter is required." },
                { status: 400 }
            );
        }

        const userId = parseInt(userIdParam, 10);

        if (isNaN(userId)) {
            return NextResponse.json(
                { success: false, error: "userId must be a valid integer." },
                { status: 400 }
            );
        }

        const sessions = await prisma.chatSession.findMany({
            where: { userId },
            orderBy: { updatedAt: "desc" },
            select: {
                id: true,
                title: true,
                createdAt: true,
                updatedAt: true,
                _count: { select: { messages: true } },
            },
        });

        return NextResponse.json({ success: true, sessions });
    } catch (error: unknown) {
        console.error("[chat/sessions] GET error:", error);
        return NextResponse.json(
            { success: false, error: "Failed to fetch sessions." },
            { status: 500 }
        );
    }
}

/**
 * DELETE /api/chat/sessions
 * Body: { sessionId: string, userId: number }
 */
export async function DELETE(request: NextRequest) {
    try {
        const body = await request.json();
        const { sessionId, userId } = body as { sessionId?: string; userId?: number };

        if (!sessionId || !userId) {
            return NextResponse.json(
                { success: false, error: "sessionId and userId are required." },
                { status: 400 }
            );
        }

        const session = await prisma.chatSession.findUnique({
            where: { id: sessionId },
        });

        if (!session || session.userId !== userId) {
            return NextResponse.json(
                { success: false, error: "Session not found or does not belong to this user." },
                { status: 404 }
            );
        }

        await prisma.chatSession.delete({ where: { id: sessionId } });

        return NextResponse.json({ success: true });
    } catch (error: unknown) {
        console.error("[chat/sessions] DELETE error:", error);
        return NextResponse.json(
            { success: false, error: "Failed to delete session." },
            { status: 500 }
        );
    }
}
