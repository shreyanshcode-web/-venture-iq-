export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

// GET /api/ml/experiments — list experiments
export async function GET(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const experiments = await prisma.mlExperimentLog.findMany({
        where: { userId: result.user.id },
        include: { dataset: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 50,
    });

    return NextResponse.json({ success: true, experiments });
}

// POST /api/ml/experiments — create experiment log
export async function POST(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    try {
        const body = await request.json();
        const { datasetId, experimentName, description, parameters, status } = body;

        if (!experimentName) {
            return NextResponse.json(
                { error: "experimentName is required" },
                { status: 400 }
            );
        }

        const experiment = await prisma.mlExperimentLog.create({
            data: {
                userId: result.user.id,
                datasetId: datasetId || null,
                experimentName,
                description,
                parameters: parameters ? JSON.stringify(parameters) : undefined,
                status: status || "RUNNING",
            },
        });

        return NextResponse.json({ success: true, experiment }, { status: 201 });
    } catch (error) {
        console.error("Experiment create error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
