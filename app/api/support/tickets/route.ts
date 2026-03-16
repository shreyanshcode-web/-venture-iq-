export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

// GET /api/support/tickets — list user's tickets
export async function GET(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const tickets = await prisma.supportTicket.findMany({
        where: { userId: result.user.id },
        include: {
            _count: { select: { responses: true } },
        },
        orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, tickets });
}

// POST /api/support/tickets — create ticket
export async function POST(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    try {
        const body = await request.json();
        const { subject, message, category } = body;

        if (!subject || !message) {
            return NextResponse.json(
                { error: "subject and message are required" },
                { status: 400 }
            );
        }

        const ticket = await prisma.supportTicket.create({
            data: {
                userId: result.user.id,
                subject,
                message,
                category: category || "general",
                status: "OPEN",
            },
        });

        return NextResponse.json({ success: true, ticket }, { status: 201 });
    } catch (error) {
        console.error("Ticket create error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
