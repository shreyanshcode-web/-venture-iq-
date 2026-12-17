import { NextResponse } from "next/server";
import { getServerBackendUrl } from "@/lib/backend-url";

export async function POST(req: Request) {
    try {
        const body = await req.json();

        // Forward request to Python backend
        const backendUrl = getServerBackendUrl();
        const res = await fetch(`${backendUrl}/ideas`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
        });

        if (!res.ok) {
            const errorText = await res.text();
            return NextResponse.json(
                { error: `Backend error: ${res.status} ${errorText}` },
                { status: res.status }
            );
        }

        const data = await res.json();
        return NextResponse.json(data);
    } catch (error) {
        console.error("Proxy error:", error);
        return NextResponse.json(
            { error: "Failed to connect to AI service" },
            { status: 500 }
        );
    }
}
