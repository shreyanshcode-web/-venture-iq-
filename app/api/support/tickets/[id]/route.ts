export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

// GET /api/support/tickets/[id] — ticket detail + responses
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const { id } = await params;

    const ticket = await prisma.supportTicket.findUnique({
        where: { id },
        include: {
            responses: { orderBy: { createdAt: "asc" } },
        },
    });

    if (!ticket || ticket.userId !== result.user.id) {
        return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, ticket });
}

// POST /api/support/tickets/[id] — add response to ticket
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const { id } = await params;

    const ticket = await prisma.supportTicket.findUnique({ where: { id } });
    if (!ticket || ticket.userId !== result.user.id) {
        return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    try {
        const body = await request.json();
        const { message } = body;

        if (!message) {
            return NextResponse.json(
                { error: "message is required" },
                { status: 400 }
            );
        }

        const response = await prisma.ticketResponse.create({
            data: {
                ticketId: id,
                responderId: result.user.id,
                message,
                isStaff: result.user.role === "ADMIN",
            },
        });

        return NextResponse.json({ success: true, response }, { status: 201 });
    } catch (error) {
        console.error("Ticket response error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
