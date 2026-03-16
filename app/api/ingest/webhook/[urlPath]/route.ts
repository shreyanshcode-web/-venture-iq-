import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

// Helper to verify HMAC signature (if secret exists)
function verifySignature(payload: string, secret: string, signature: string | null) {
    if (!signature) return false;
    // Assumes header format like "sha256=<hash>" or just "<hash>"
    // Using generic sha256 for now
    const hmac = crypto.createHmac("sha256", secret);
    const digest = hmac.update(payload).digest("hex");
    return signature.includes(digest); // lenient check
}

export async function POST(
    req: NextRequest,
    { params }: { params: { urlPath: string } }
) {
    try {
        const { urlPath } = params;
        const bodyText = await req.text(); // Read raw body for signature verification

        // 1. Lookup Endpoint
        const endpoint = await prisma.webhookEndpoint.findUnique({
            where: { urlPath },
        });

        if (!endpoint || !endpoint.isActive) {
            return NextResponse.json({ error: "Endpoint not found or inactive" }, { status: 404 });
        }

        // 2. Verify Signature (if secret is configured)
        if (endpoint.secret) {
            const signature = req.headers.get("x-signature") || req.headers.get("x-hub-signature-256");
            if (!signature || !verifySignature(bodyText, endpoint.secret, signature)) {
                console.warn(`Invalid signature for webhook ${urlPath}`);
                return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
            }
        }

        // 3. Parse Body
        let payload: any;
        try {
            payload = JSON.parse(bodyText);
        } catch {
            payload = { raw: bodyText };
        }

        // 4. Log Event ("Kafka-style" append)
        const event = await prisma.ingestionEvent.create({
            data: {
                webhookEndpointId: endpoint.id,
                eventType: payload.type || payload.event || "webhook.received",
                payload: payload,
                sourceIp: req.headers.get("x-forwarded-for") || "unknown",
                processed: false,
            },
        });

        return NextResponse.json({ success: true, eventId: event.id }, { status: 202 });

    } catch (error) {
        console.error("Webhook ingestion error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
