export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import crypto from "crypto";

// GET /api/user/api-keys — list user's API keys (masked)
export async function GET(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const keys = await prisma.apiKey.findMany({
        where: { userId: result.user.id },
        select: {
            id: true,
            name: true,
            keyPrefix: true,
            permissions: true,
            lastUsedAt: true,
            expiresAt: true,
            isActive: true,
            createdAt: true,
        },
        orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, keys });
}

// POST /api/user/api-keys — create a new API key
export async function POST(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    try {
        const body = await request.json();
        const { name, permissions, expiresInDays } = body;

        if (!name) {
            return NextResponse.json(
                { error: "name is required" },
                { status: 400 }
            );
        }

        // Generate a random API key
        const rawKey = `viq_${crypto.randomBytes(32).toString("hex")}`;
        const keyPrefix = rawKey.slice(0, 12); // e.g. "viq_a1b2c3d4"
        const hashedKey = crypto.createHash("sha256").update(rawKey).digest("hex");

        const expiresAt = expiresInDays
            ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000)
            : null;

        const apiKey = await prisma.apiKey.create({
            data: {
                userId: result.user.id,
                name,
                keyHash: hashedKey,
                keyPrefix,
                permissions: permissions || "read",
                expiresAt,
            },
            select: {
                id: true,
                name: true,
                keyPrefix: true,
                permissions: true,
                expiresAt: true,
                createdAt: true,
            },
        });

        // Return the raw key ONCE — it cannot be recovered after this
        return NextResponse.json(
            { success: true, apiKey, rawKey },
            { status: 201 }
        );
    } catch (error) {
        console.error("API key create error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}

// DELETE /api/user/api-keys — revoke an API key
export async function DELETE(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    try {
        const body = await request.json();
        const { keyId } = body;

        if (!keyId) {
            return NextResponse.json(
                { error: "keyId is required" },
                { status: 400 }
            );
        }

        const key = await prisma.apiKey.findUnique({ where: { id: keyId } });
        if (!key || key.userId !== result.user.id) {
            return NextResponse.json({ error: "API key not found" }, { status: 404 });
        }

        await prisma.apiKey.update({
            where: { id: keyId },
            data: { isActive: false },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("API key delete error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
