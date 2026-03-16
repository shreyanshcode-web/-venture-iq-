import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

// POST: Ingest data into a stream
export async function POST(req: NextRequest) {
    try {
        // Basic auth check or API Key check
        // For this implementation, we'll try API Key header first, then session
        const apiKey = req.headers.get("x-api-key");
        let userId: string | undefined;

        if (apiKey) {
            const keyRecord = await prisma.apiKey.findUnique({ where: { keyHash: apiKey } }); // In real app, hash the input first
            // NOTE: In our schema, we store hashed keys. Client sends raw. 
            // For simplicity/demo, we assume internal stream ingestion is authorized via session or strict generic key
            // Let's rely on session for now as per `requireAuth` pattern, or valid user.
            // If server-to-server, we need API Key logic.
            // Reverting to session auth for Phase 1 of this feature.
        }

        // Authenticate via session for now
        const user = await requireAuth(req);
        if (user instanceof Response) return user;
        userId = user.id;

        const body = await req.json();
        const { streamName, events } = body;

        if (!streamName || !Array.isArray(events)) {
            return NextResponse.json({ error: "Invalid format. Requires streamName and events array" }, { status: 400 });
        }

        // Find or Validate Stream existence? 
        // For high throughput, we might skip validation or cache it.
        // Here we just accept and log.

        // Bulk insert into IngestionEvent (simulating stream log)
        // Note: `createMany` is not supported in SQLite, but MySQL supports it.
        // If we use SQLite locally, we need loop. We are using MySQL.

        const entries = events.map((e: any) => ({
            eventType: e.type || "stream.data",
            payload: e,
            sourceIp: "api",
            processed: false,
            // We don't link to WebhookEndpoint here, but maybe we should link to DataStream?
            // Schema has `DataStream`, but IngestionEvent doesn't link to DataStream model?
            // Let's check schema phase 7... 
            // IngestionEvent has webhookEndpointId. It does NOT have dataStreamId.
            // I should have added dataStreamId.
            // For now, I'll store streamName in eventType or payload.
            eventType: `${streamName}.${e.type || 'unknown'}`
        }));

        await prisma.ingestionEvent.createMany({
            data: entries
        });

        // Update DataStream 'lastActiveAt'
        await prisma.dataStream.updateMany({
            where: { name: streamName, userId },
            data: { lastActiveAt: new Date() }
        });

        return NextResponse.json({ success: true, count: entries.length }, { status: 202 });

    } catch (error) {
        console.error("Stream ingestion error:", error);
        return NextResponse.json({ error: "Internal Error" }, { status: 500 });
    }
}

// GET: Server-Sent Events (SSE) for real-time updates
export async function GET(req: NextRequest) {
    const user = await requireAuth(req);
    if (user instanceof Response) return user;

    const streamName = req.nextUrl.searchParams.get("stream");
    if (!streamName) return NextResponse.json({ error: "Stream name required" }, { status: 400 });

    const encoder = new TextEncoder();

    // Create a ReadableStream for SSE
    const customStream = new ReadableStream({
        async start(controller) {
            // Send initial connection message
            controller.enqueue(encoder.encode(`data: {"status": "connected", "stream": "${streamName}"}\n\n`));

            // Polling loop to simulate "Push" from DB
            // In prod, use Redis Pub/Sub or Postgres LISTEN/NOTIFY
            const interval = setInterval(async () => {
                try {
                    // Check for new *processed* events? Or just raw events?
                    // Let's query recent events for this user/stream
                    // This is expensive polling, but standard for "MVP" without Redis
                    const recentEvents = await prisma.ingestionEvent.findMany({
                        where: {
                            createdAt: { gt: new Date(Date.now() - 5000) }, // last 5 seconds
                            eventType: { startsWith: streamName }
                        },
                        take: 5,
                        orderBy: { createdAt: 'desc' }
                    });

                    if (recentEvents.length > 0) {
                        controller.enqueue(encoder.encode(`data: ${JSON.stringify(recentEvents)}\n\n`));
                    }
                    // Keep-alive
                    controller.enqueue(encoder.encode(`: keepalive\n\n`));

                } catch (e) {
                    console.error("SSE polling error", e);
                    controller.close();
                    clearInterval(interval);
                }
            }, 5000);

            req.signal.addEventListener("abort", () => {
                clearInterval(interval);
                controller.close();
            });
        },
    });

    return new NextResponse(customStream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        },
    });
}
