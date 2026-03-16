export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

// GET /api/user/preferences — get user preferences
export async function GET(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const preferences = await prisma.userPreference.findUnique({
        where: { userId: result.user.id },
    });

    return NextResponse.json({ success: true, preferences });
}

// PUT /api/user/preferences — update user preferences
export async function PUT(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    try {
        const body = await request.json();
        const { theme, language, emailNotifications, dashboardLayout } = body;

        const preferences = await prisma.userPreference.upsert({
            where: { userId: result.user.id },
            update: { theme, language, emailNotifications, dashboardLayout },
            create: {
                userId: result.user.id,
                theme: theme || "system",
                language: language || "en",
                emailNotifications: emailNotifications ?? true,
                dashboardLayout,
            },
        });

        return NextResponse.json({ success: true, preferences });
    } catch (error) {
        console.error("Preferences update error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
