export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/api-auth";

// POST /api/contact — submit contact message (no auth required)
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { name, email, subject, message } = body;

        if (!email || !message) {
            return NextResponse.json(
                { error: "email and message are required" },
                { status: 400 }
            );
        }

        const contactMessage = await prisma.contactMessage.create({
            data: {
                name: name || null,
                email,
                subject: subject || null,
                message,
                ipAddress: getClientIp(request),
            },
        });

        return NextResponse.json(
            { success: true, id: contactMessage.id },
            { status: 201 }
        );
    } catch (error) {
        console.error("Contact error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
