export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

// GET /api/user/profile — get user profile
export async function GET(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const profile = await prisma.userProfile.findUnique({
        where: { userId: result.user.id },
    });

    return NextResponse.json({ success: true, profile });
}

// PUT /api/user/profile — update user profile
export async function PUT(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    try {
        const body = await request.json();
        const { bio, company, jobTitle, location, phone, website, linkedinUrl, twitterHandle } = body;

        const profile = await prisma.userProfile.upsert({
            where: { userId: result.user.id },
            update: { bio, company, jobTitle, location, phone, website, linkedinUrl, twitterHandle },
            create: {
                userId: result.user.id,
                bio, company, jobTitle, location, phone, website, linkedinUrl, twitterHandle,
            },
        });

        return NextResponse.json({ success: true, profile });
    } catch (error) {
        console.error("Profile update error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
