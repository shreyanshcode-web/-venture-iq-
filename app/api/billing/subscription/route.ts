export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

// GET /api/billing/subscription — current user's subscription
export async function GET(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const subscription = await prisma.userSubscription.findUnique({
        where: { userId: result.user.id },
        include: {
            plan: true,
            paymentHistory: { orderBy: { paidAt: "desc" }, take: 10 },
        },
    });

    return NextResponse.json({ success: true, subscription });
}

// POST /api/billing/subscription — subscribe to a plan
export async function POST(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    try {
        const body = await request.json();
        const { planId } = body;

        if (!planId) {
            return NextResponse.json(
                { error: "planId is required" },
                { status: 400 }
            );
        }

        const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });
        if (!plan || !plan.isActive) {
            return NextResponse.json(
                { error: "Plan not found or inactive" },
                { status: 404 }
            );
        }

        // Upsert subscription (one per user)
        const subscription = await prisma.userSubscription.upsert({
            where: { userId: result.user.id },
            update: {
                planId,
                status: "ACTIVE",
                startDate: new Date(),
                endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
            },
            create: {
                userId: result.user.id,
                planId,
                status: "ACTIVE",
                startDate: new Date(),
                endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
            include: { plan: true },
        });

        await prisma.auditLog.create({
            data: {
                userId: result.user.id,
                action: "CREATE",
                entityType: "UserSubscription",
                entityId: subscription.id,
                description: `Subscribed to ${plan.name}`,
            },
        });

        return NextResponse.json({ success: true, subscription }, { status: 201 });
    } catch (error) {
        console.error("Subscription error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
