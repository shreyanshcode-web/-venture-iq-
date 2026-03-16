import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/api-auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
    const ip = getClientIp(request);
    const userAgent = request.headers.get("user-agent") || undefined;

    try {
        const body = await request.json();
        const { name, email, password } = body;

        if (!email || !password || !name) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            );
        }

        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            return NextResponse.json(
                { error: "User already exists" },
                { status: 409 }
            );
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user with profile and preferences in a single transaction
        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                profile: {
                    create: {},  // Empty profile — user fills in later
                },
                preferences: {
                    create: {
                        theme: "system",
                        language: "en",
                        emailNotifications: true,
                    },
                },
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true,
            },
        });

        // Create email verification token
        const verificationToken = `evk_${user.id}_${Date.now()}`;
        await prisma.emailVerificationToken.create({
            data: {
                userId: user.id,
                token: verificationToken,
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
            },
        });

        // Audit log
        await prisma.auditLog.create({
            data: {
                userId: user.id,
                action: "CREATE",
                entityType: "User",
                entityId: user.id,
                description: "New user registered",
                ipAddress: ip,
                userAgent,
            },
        });

        return NextResponse.json(user, { status: 201 });
    } catch (error) {
        console.error("Signup error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
