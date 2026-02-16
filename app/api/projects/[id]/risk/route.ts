export const runtime = "nodejs";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { riskAssessments, projects } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

const riskSchema = z.object({
    marketRisk: z.number().min(0).max(100),
    fundingRisk: z.number().min(0).max(100),
    teamRisk: z.number().min(0).max(100),
    productRisk: z.number().min(0).max(100),
    regulatoryRisk: z.number().min(0).max(100),
    competitionRisk: z.number().min(0).max(100),
});

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;

    // Verify ownership
    const project = await db.query.projects.findFirst({
        where: eq(projects.id, projectId),
    });

    if (!project || project.userId !== session.user.id) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const risk = await db.query.riskAssessments.findFirst({
        where: eq(riskAssessments.projectId, projectId),
    });

    return NextResponse.json(risk ?? null);
}

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;

    try {
        const json = await request.json();
        const body = riskSchema.parse(json);

        // Verify ownership
        const project = await db.query.projects.findFirst({
            where: eq(projects.id, projectId),
        });

        if (!project || project.userId !== session.user.id) {
            return NextResponse.json({ error: "Not found" }, { status: 404 });
        }

        // Check if one already exists for this project
        const existing = await db.query.riskAssessments.findFirst({
            where: eq(riskAssessments.projectId, projectId),
        });

        if (existing) {
            await db
                .update(riskAssessments)
                .set(body)
                .where(eq(riskAssessments.id, existing.id));
            const updated = await db.query.riskAssessments.findFirst({
                where: eq(riskAssessments.id, existing.id),
            });
            return NextResponse.json(updated);
        }

        const [insertId] = await db
            .insert(riskAssessments)
            .values({ ...body, projectId })
            .$returningId();
        const created = await db.query.riskAssessments.findFirst({
            where: eq(riskAssessments.id, insertId.id),
        });
        return NextResponse.json(created);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: "Invalid request body", details: error.errors },
                { status: 422 }
            );
        }
        console.error("POST /api/projects/[id]/risk error:", error);
        return NextResponse.json({ error: "Internal Error" }, { status: 500 });
    }
}
