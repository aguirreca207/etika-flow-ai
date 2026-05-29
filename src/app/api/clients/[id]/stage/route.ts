import { requireSession } from "@/lib/api-auth";
import { mapDbClient, toDbStage } from "@/lib/mappers";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const stageSchema = z.object({
  stage: z.enum([
    "Nuevo lead",
    "Contactado",
    "Cotizacion enviada",
    "Pendiente documentos",
    "Seguimiento",
    "En proceso",
    "Activo",
    "Cerrado",
  ]),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await requireSession(["ADMIN", "MANAGER", "AGENT"]);
  if (!session.ok) return session.response;

  const { id } = await context.params;
  const { stage } = stageSchema.parse(await request.json());

  try {
    const client = await prisma.client.update({
      where: { id },
      data: {
        stage: toDbStage(stage),
        lastTouch: "Just now",
        activities: {
          create: { action: `Moved client to ${stage}.` },
        },
      },
      include: {
        owner: true,
        documents: true,
        tasks: true,
        notes: {
          orderBy: { createdAt: "desc" },
          take: 8,
        },
        activities: {
          orderBy: { createdAt: "desc" },
          take: 8,
          include: { user: true },
        },
      },
    });

    return Response.json({ source: "database", client: mapDbClient(client) });
  } catch (error) {
    console.error("[clients.stage.PATCH]", error);
    return Response.json({ source: "local-fallback", id, stage });
  }
}
