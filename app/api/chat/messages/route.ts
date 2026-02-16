export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/chat/messages?sessionId=<cuid>&userId=<int>
 * Returns all messages in a session, ordered chronologically.
 */
export async function GET(request: NextRequest) {
    try {
        const sessionId = request.nextUrl.searchParams.get("sessionId");
        const userIdParam = request.nextUrl.searchParams.get("userId");

        if (!sessionId || !userIdParam) {
            return NextResponse.json(
                { success: false, error: "sessionId and userId query parameters are required." },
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

        const session = await prisma.chatSession.findUnique({
            where: { id: sessionId },
        });

        if (!session || session.userId !== userId) {
            return NextResponse.json(
                { success: false, error: "Session not found or does not belong to this user." },
                { status: 404 }
            );
        }

        const messages = await prisma.message.findMany({
            where: { sessionId },
            orderBy: { createdAt: "asc" },
            select: {
                id: true,
                role: true,
                content: true,
                createdAt: true,
            },
        });

        return NextResponse.json({ success: true, messages });
    } catch (error: unknown) {
        console.error("[chat/messages] GET error:", error);
        return NextResponse.json(
            { success: false, error: "Failed to fetch messages." },
            { status: 500 }
        );
    }
}
