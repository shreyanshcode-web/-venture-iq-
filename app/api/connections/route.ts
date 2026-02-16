export const runtime = "nodejs";

import { NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8000";

export async function GET() {
    try {
        const res = await fetch(`${BACKEND_URL}/connections`, {
            cache: "no-store",
        });

        if (!res.ok) {
            return NextResponse.json([], { status: 200 });
        }

        const data = await res.json();
        return NextResponse.json(data);
    } catch {
        return NextResponse.json([], { status: 200 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const res = await fetch(`${BACKEND_URL}/connections`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });

        const data = await res.json();
        return NextResponse.json(data, { status: res.status });
    } catch {
        return NextResponse.json(
            { error: "Backend not available" },
            { status: 502 }
        );
    }
}
