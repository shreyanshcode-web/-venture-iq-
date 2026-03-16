export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

// POST /api/auth/logout — clear session cookie and delete session record
export async function POST(request: NextRequest) {
    try {
        const token = request.cookies.get("session")?.value;

        if (token) {
            const payload = await verifyToken(token);
            if (payload?.id) {
                // Delete all sessions for this user (logout everywhere)
                await prisma.session.deleteMany({
                    where: { userId: payload.id as string },
                });

                // Audit log
                await prisma.auditLog.create({
                    data: {
                        userId: payload.id as string,
                        action: "LOGOUT",
                        entityType: "Session",
                        description: "User logged out",
                        ipAddress:
                            request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
                            "unknown",
                    },
                });
            }
        }

        const response = NextResponse.json({ success: true });
        response.cookies.set("session", "", { expires: new Date(0), path: "/" });
        return response;
    } catch (error) {
        console.error("Logout error:", error);
        const response = NextResponse.json({ success: true });
        response.cookies.set("session", "", { expires: new Date(0), path: "/" });
        return response;
    }
}
