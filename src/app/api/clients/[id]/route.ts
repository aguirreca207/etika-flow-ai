import { requireSession } from "@/lib/api-auth";
import { mapDbClient, toDbPriority } from "@/lib/mappers";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const updateClientSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6),
  product: z.enum(["ACA", "Supplemental", "Immigration", "Bundle"]),
  immigrationStatus: z.string(),
  policyStatus: z.string(),
  priority: z.enum(["Alta", "Media", "Baja"]),
  revenue: z.number().min(0),
  probability: z.number().min(0).max(100),
  nextAction: z.string(),
  risk: z.string(),
  tags: z.array(z.string()),
});

const includeClientGraph = {
  owner: true,
  documents: true,
  tasks: true,
  notes: {
    orderBy: { createdAt: "desc" as const },
    take: 8,
  },
  activities: {
    orderBy: { createdAt: "desc" as const },
    take: 8,
    include: { user: true },
  },
};

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await requireSession(["ADMIN", "MANAGER", "AGENT"]);
  if (!session.ok) return session.response;

  const { id } = await context.params;
  const payload = updateClientSchema.parse(await request.json());

  try {
    const client = await prisma.client.update({
      where: { id },
      data: {
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        product: payload.product,
        immigrationStatus: payload.immigrationStatus,
        policyStatus: payload.policyStatus,
        priority: toDbPriority(payload.priority),
        revenue: payload.revenue,
        probability: payload.probability,
        nextAction: payload.nextAction,
        risk: payload.risk,
        tags: payload.tags,
        lastTouch: "Just now",
        activities: {
          create: { action: "Updated client profile." },
        },
      },
      include: includeClientGraph,
    });

    return Response.json({ source: "database", client: mapDbClient(client) });
  } catch (error) {
    console.error("[clients.PATCH]", error);
    return Response.json({ error: "Could not update client" }, { status: 500 });
  }
}
