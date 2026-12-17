export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getServerBackendUrl } from "@/lib/backend-url";

const BACKEND_URL = getServerBackendUrl();

export async function GET() {
    try {
        const res = await fetch(`${BACKEND_URL}/engine/status`, {
            cache: "no-store",
        });

        if (!res.ok) {
            return NextResponse.json(
                { error: "Backend unreachable", running: false },
                { status: 502 }
            );
        }

        const data = await res.json();
        return NextResponse.json(data);
    } catch {
        return NextResponse.json(
            {
                running: false,
                last_run_at: null,
                next_run_at: null,
                total_runs: 0,
                total_errors: 0,
                default_interval_seconds: 60,
                error: "Backend not available",
            },
            { status: 200 }
        );
    }
}
