import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// ── Types ──────────────────────────────────────────────────

export interface AuthUser {
    id: string;
    email: string;
    name: string;
    role: "ADMIN" | "USER" | "ANALYST";
}

// ── requireAuth ────────────────────────────────────────────
// Reads the JWT session cookie, verifies it, and returns the user.
// Returns null + a 401 response if authentication fails.

export async function requireAuth(
    request: NextRequest
): Promise<{ user: AuthUser } | { user: null; response: NextResponse }> {
    const token = request.cookies.get("session")?.value;

    if (!token) {
        return {
            user: null,
            response: NextResponse.json(
                { error: "Authentication required." },
                { status: 401 }
            ),
        };
    }

    const payload = await verifyToken(token);
    if (!payload || !payload.id) {
        return {
            user: null,
            response: NextResponse.json(
                { error: "Invalid or expired session." },
                { status: 401 }
            ),
        };
    }

    const user = await prisma.user.findUnique({
        where: { id: payload.id as string },
        select: { id: true, email: true, name: true, role: true, isActive: true },
    });

    if (!user || !user.isActive) {
        return {
            user: null,
            response: NextResponse.json(
                { error: "User not found or deactivated." },
                { status: 401 }
            ),
        };
    }

    return { user: user as AuthUser };
}

// ── requireRole ────────────────────────────────────────────
// Gate endpoint to specific roles. Returns 403 if unauthorized.

export function requireRole(
    user: AuthUser,
    ...allowedRoles: AuthUser["role"][]
): NextResponse | null {
    if (!allowedRoles.includes(user.role)) {
        return NextResponse.json(
            { error: "Insufficient permissions." },
            { status: 403 }
        );
    }
    return null;
}

// ── getClientIp ────────────────────────────────────────────

export function getClientIp(request: NextRequest): string {
    return (
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        request.headers.get("x-real-ip") ||
        "unknown"
    );
}
