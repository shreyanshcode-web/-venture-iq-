import { prisma } from "@/lib/prisma";
import { signToken } from "@/lib/auth";
import bcrypt from "bcrypt";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/api-auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
    const ip = getClientIp(request);
    const userAgent = request.headers.get("user-agent") || undefined;

    try {
        const body = await request.json();
        const { email, password } = body;

        if (!email || !password) {
            return NextResponse.json(
                { error: "Missing email or password" },
                { status: 400 }
            );
        }

        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            // Log failed attempt — user not found
            await prisma.loginAttempt.create({
                data: {
                    email,
                    status: "FAILED",
                    ipAddress: ip,
                    userAgent,
                    failureReason: "user_not_found",
                },
            });
            return NextResponse.json(
                { error: "Invalid credentials" },
                { status: 401 }
            );
        }

        const passwordMatch = await bcrypt.compare(password, user.password);

        if (!passwordMatch) {
            // Log failed attempt — wrong password
            await prisma.loginAttempt.create({
                data: {
                    userId: user.id,
                    email,
                    status: "FAILED",
                    ipAddress: ip,
                    userAgent,
                    failureReason: "invalid_password",
                },
            });
            return NextResponse.json(
                { error: "Invalid credentials" },
                { status: 401 }
            );
        }

        // Create JWT token
        const token = await signToken({
            id: user.id,
            email: user.email,
            name: user.name,
        });

        // Create DB session record
        await prisma.session.create({
            data: {
                userId: user.id,
                token,
                ipAddress: ip,
                userAgent,
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
            },
        });

        // Log successful login
        await prisma.loginAttempt.create({
            data: {
                userId: user.id,
                email,
                status: "SUCCESS",
                ipAddress: ip,
                userAgent,
            },
        });

        // Audit log
        await prisma.auditLog.create({
            data: {
                userId: user.id,
                action: "LOGIN",
                entityType: "User",
                entityId: user.id,
                description: "User logged in",
                ipAddress: ip,
                userAgent,
            },
        });

        // Build response and set cookie
        const response = NextResponse.json({ success: true }, { status: 200 });
        response.cookies.set("session", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 60 * 60 * 24, // 24 hours
        });

        return response;
    } catch (error) {
        console.error("Login error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
