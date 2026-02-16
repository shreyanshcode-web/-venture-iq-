import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";

// Middleware checks the custom JWT session cookie set by /api/login.
// Protected routes: /dashboard, /chat, /connections, /engine,
// /reports, /risk-analysis, /simulations.

const protectedPaths = [
    "/dashboard",
    "/chat",
    "/connections",
    "/engine",
    "/reports",
    "/risk-analysis",
    "/simulations",
];

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Check if the path is protected
    const isProtected = protectedPaths.some((p) => pathname.startsWith(p));
    if (!isProtected) return NextResponse.next();

    // Verify session cookie
    const sessionCookie = request.cookies.get("session")?.value;
    if (!sessionCookie) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    const payload = await verifyToken(sessionCookie);
    if (!payload) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
