import { clients as seedClients } from "@/data/enterprise";
import { requireSession } from "@/lib/api-auth";
import { mapDbClient, toDbPriority, toDbStage } from "@/lib/mappers";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createClientSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6),
  owner: z.string().min(2).default("Liz Martinez"),
  product: z.enum(["ACA", "Supplemental", "Immigration", "Bundle"]).default("ACA"),
  immigrationStatus: z.string().default("Unknown"),
  priority: z.enum(["Alta", "Media", "Baja"]).default("Media"),
  stage: z
    .enum([
      "Nuevo lead",
      "Contactado",
      "Cotizacion enviada",
      "Pendiente documentos",
      "Seguimiento",
      "En proceso",
      "Activo",
      "Cerrado",
    ])
    .default("Nuevo lead"),
  policyStatus: z.string().default("Needs quote"),
  revenue: z.number().default(0),
  probability: z.number().min(0).max(100).default(25),
  nextAction: z.string().default("Complete intake and verify eligibility"),
  risk: z.string().default("New client needs intake verification."),
  tags: z.array(z.string()).default([]),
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

export async function GET() {
  const session = await requireSession();
  if (!session.ok) return session.response;

  try {
    const clients = await prisma.client.findMany({
      orderBy: { updatedAt: "desc" },
      include: includeClientGraph,
    });

    return Response.json({ source: "database", clients: clients.map(mapDbClient) });
  } catch (error) {
    console.error("[clients.GET]", error);
    return Response.json({ source: "seed-fallback", clients: seedClients });
  }
}

export async function POST(request: Request) {
  const session = await requireSession(["ADMIN", "MANAGER", "AGENT"]);
  if (!session.ok) return session.response;

  const payload = createClientSchema.parse(await request.json());

  try {
    const owner = await prisma.user.upsert({
      where: { email: "liz@etika.local" },
      update: { name: payload.owner },
      create: {
        name: payload.owner,
        email: "liz@etika.local",
        role: "ADMIN",
      },
    });

    const client = await prisma.client.create({
      data: {
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        product: payload.product,
        immigrationStatus: payload.immigrationStatus,
        policyStatus: payload.policyStatus,
        priority: toDbPriority(payload.priority),
        stage: toDbStage(payload.stage),
        revenue: payload.revenue,
        probability: payload.probability,
        nextAction: payload.nextAction,
        risk: payload.risk,
        tags: payload.tags,
        ownerId: owner.id,
        documents: {
          create: [
            { name: "Government ID", category: "Identity", status: "Missing" },
            { name: "Consent form", category: "Contract", status: "Pending" },
          ],
        },
        tasks: {
          create: [{ title: "Complete intake call", status: "Open", priority: toDbPriority(payload.priority) }],
        },
        activities: {
          create: [{ action: "Created client record.", userId: owner.id }],
        },
      },
      include: includeClientGraph,
    });

    return Response.json({ source: "database", client: mapDbClient(client) }, { status: 201 });
  } catch (error) {
    console.error("[clients.POST]", error);
    return Response.json(
      {
        source: "local-fallback",
        client: {
          id: `CL-${Math.floor(Math.random() * 9000) + 1000}`,
          ...payload,
          policyStatus: payload.policyStatus,
          lastTouch: "Just now",
          documents: [
            { name: "Government ID", category: "Identity", status: "Missing" },
            { name: "Consent form", category: "Contract", status: "Pending" },
          ],
          tasks: [{ title: "Complete intake call", due: "Today", priority: payload.priority, status: "Open" }],
          notes: [],
          timeline: [{ at: "Just now", actor: payload.owner, action: "Created client record." }],
        },
      },
      { status: 201 },
    );
  }
}
