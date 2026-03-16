export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

// GET /api/datasets/[id] — dataset detail
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const { id } = await params;

    const dataset = await prisma.uploadedDataset.findUnique({
        where: { id },
        include: { metadata: true, experiments: true },
    });

    if (!dataset || dataset.userId !== result.user.id) {
        return NextResponse.json({ error: "Dataset not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, dataset });
}

// DELETE /api/datasets/[id] — delete dataset
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const { id } = await params;

    const dataset = await prisma.uploadedDataset.findUnique({ where: { id } });

    if (!dataset || dataset.userId !== result.user.id) {
        return NextResponse.json({ error: "Dataset not found" }, { status: 404 });
    }

    await prisma.uploadedDataset.delete({ where: { id } });

    return NextResponse.json({ success: true });
}
