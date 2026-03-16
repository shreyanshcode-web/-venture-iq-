export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

// GET /api/datasets — list user's datasets
export async function GET(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    const datasets = await prisma.uploadedDataset.findMany({
        where: { userId: result.user.id },
        include: { metadata: true },
        orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, datasets });
}

// POST /api/datasets — create dataset record
export async function POST(request: NextRequest) {
    const result = await requireAuth(request);
    if (!result.user) return result.response;

    try {
        const body = await request.json();
        const { name, description, fileUrl, fileType, fileSizeBytes, rowCount, columnCount, columns } = body;

        if (!name || !fileUrl) {
            return NextResponse.json(
                { error: "name and fileUrl are required" },
                { status: 400 }
            );
        }

        const dataset = await prisma.uploadedDataset.create({
            data: {
                userId: result.user.id,
                name,
                description,
                fileUrl,
                fileType: fileType || "CSV",
                fileSizeBytes: fileSizeBytes || 0,
                rowCount,
                columnCount,
                status: "UPLOADED",
                metadata: columns ? {
                    create: {
                        columnNames: JSON.stringify(columns),
                    },
                } : undefined,
            },
            include: { metadata: true },
        });

        return NextResponse.json({ success: true, dataset }, { status: 201 });
    } catch (error) {
        console.error("Dataset create error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
