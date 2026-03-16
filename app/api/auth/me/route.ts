export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";

// GET /api/auth/me — returns the current authenticated user
export async function GET(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    return NextResponse.json({ success: true, user: result.user });
}
