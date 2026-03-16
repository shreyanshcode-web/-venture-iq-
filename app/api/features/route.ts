import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

// GET: Retrieve feature values for an entity
export async function GET(req: NextRequest) {
    try {
        const user = await requireAuth(req);
        if (user instanceof Response) return user;

        const { searchParams } = new URL(req.url);
        const entityId = searchParams.get("entityId");
        const featureSet = searchParams.get("featureSet");

        if (!entityId || !featureSet) {
            return NextResponse.json({ error: "entityId and featureSet required" }, { status: 400 });
        }

        // Find definition IDs for this set
        const set = await prisma.featureSet.findUnique({
            where: { name: featureSet },
            include: { features: true }
        });

        if (!set) {
            return NextResponse.json({ error: "Feature set not found" }, { status: 404 });
        }

        // Get values
        const values = await prisma.featureValue.findMany({
            where: {
                entityId,
                featureDefinition: { featureSetId: set.id }
            },
            include: {
                featureDefinition: true
            }
        });

        // Format as key-value map
        const result: Record<string, any> = {};
        values.forEach(v => {
            // Basic type coercion could happen here
            result[v.featureDefinition.name] = v.value;
        });

        return NextResponse.json({ entityId, featureSet, features: result });

    } catch (error) {
        console.error("Get features error:", error);
        return NextResponse.json({ error: "Internal Error" }, { status: 500 });
    }
}

// POST: Register definitions OR Set values
// Action distinguished by body content or query param?
// Let's use body structure:
// If { definitions: [...] } -> Register
// If { entityId, values: {...} } -> Set Values
export async function POST(req: NextRequest) {
    try {
        const user = await requireAuth(req);
        if (user instanceof Response) return user;

        const body = await req.json();

        // 1. Register Feature Definitions
        if (body.definitions && body.featureSet) {
            const { featureSet, description, definitions } = body;

            // Create/Update Set
            const set = await prisma.featureSet.upsert({
                where: { name: featureSet },
                update: { description },
                create: { name: featureSet, description }
            });

            // create definitions
            // Upsert each
            const results = [];
            for (const def of definitions) {
                const d = await prisma.featureDefinition.upsert({
                    where: { featureSetId_name: { featureSetId: set.id, name: def.name } },
                    update: { dataType: def.dataType, description: def.description },
                    create: {
                        featureSetId: set.id,
                        name: def.name,
                        dataType: def.dataType || "string",
                        description: def.description
                    }
                });
                results.push(d);
            }
            return NextResponse.json({ success: true, count: results.length });
        }

        // 2. Set Feature Values
        if (body.entityId && body.featureSet && body.values) {
            const { entityId, featureSet, values } = body;

            const set = await prisma.featureSet.findUnique({ where: { name: featureSet }, include: { features: true } });
            if (!set) return NextResponse.json({ error: "Feature set not found" }, { status: 404 });

            // Map of name -> id
            const featureMap = new Map(set.features.map(f => [f.name, f.id]));
            const written = [];

            for (const [key, val] of Object.entries(values)) {
                if (featureMap.has(key)) {
                    const defId = featureMap.get(key)!;
                    // In a real feature store, we might version values (create new rows)
                    // For simple implementation, we create new row with timestamp (history preserved)
                    const v = await prisma.featureValue.create({
                        data: {
                            featureDefinitionId: defId,
                            entityId,
                            value: String(val) // Serialize simple types
                        }
                    });
                    written.push(v);
                }
            }
            return NextResponse.json({ success: true, count: written.length });
        }

        return NextResponse.json({ error: "Invalid body format" }, { status: 400 });

    } catch (error) {
        console.error("Feature store error:", error);
        return NextResponse.json({ error: "Internal Error" }, { status: 500 });
    }
}
