export const runtime = "nodejs";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

const projectSchema = z.object({
    name: z.string().min(1),
    description: z.string().optional(),
});

export async function POST(request: Request) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const json = await request.json();
        const body = projectSchema.parse(json);

        const [insertId] = await db
            .insert(projects)
            .values({
                name: body.name,
                description: body.description ?? null,
                userId: session.user.id,
            })
            .$returningId();

        const project = await db.query.projects.findFirst({
            where: eq(projects.id, insertId.id),
        });

        return NextResponse.json(project);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: "Invalid request body", details: error.errors },
                { status: 422 }
            );
        }
        console.error("POST /api/projects error:", error);
        return NextResponse.json({ error: "Internal Error" }, { status: 500 });
    }
}

export async function GET() {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userProjects = await db
        .select()
        .from(projects)
        .where(eq(projects.userId, session.user.id));

    return NextResponse.json(userProjects);
}
