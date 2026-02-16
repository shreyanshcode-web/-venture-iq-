export const runtime = "nodejs";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { simulations, projects } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

const simulationSchema = z.object({
    scenarioType: z.enum(["conservative", "expected", "aggressive"]),
    simulationData: z.array(
        z.object({
            year: z.string(),
            p10: z.number(),
            median: z.number(),
            p90: z.number(),
        })
    ),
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

    const sims = await db
        .select()
        .from(simulations)
        .where(eq(simulations.projectId, projectId));

    return NextResponse.json(sims);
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
        const body = simulationSchema.parse(json);

        // Verify ownership
        const project = await db.query.projects.findFirst({
            where: eq(projects.id, projectId),
        });

        if (!project || project.userId !== session.user.id) {
            return NextResponse.json({ error: "Not found" }, { status: 404 });
        }

        const [insertId] = await db
            .insert(simulations)
            .values({
                projectId,
                scenarioType: body.scenarioType,
                simulationData: body.simulationData,
            })
            .$returningId();

        const sim = await db.query.simulations.findFirst({
            where: eq(simulations.id, insertId.id),
        });

        return NextResponse.json(sim);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: "Invalid request body", details: error.errors },
                { status: 422 }
            );
        }
        console.error("POST /api/projects/[id]/simulation error:", error);
        return NextResponse.json({ error: "Internal Error" }, { status: 500 });
    }
}
