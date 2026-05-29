import { getWhatsAppProviderStatus, queueWhatsAppMessage } from "@/services/whatsapp";
import { requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const whatsappSchema = z.object({
  clientId: z.string(),
  to: z.string().min(6),
  message: z.string().min(2),
  template: z.string().default("ai_follow_up"),
});

export async function GET() {
  const session = await requireSession();
  if (!session.ok) return session.response;

  const activities = await prisma.activity.findMany({
    where: {
      action: { contains: "WhatsApp" },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: {
      client: { select: { id: true, name: true, phone: true } },
    },
  });

  return Response.json({
    source: "database",
    provider: getWhatsAppProviderStatus(),
    templates: [
      { id: "ai_follow_up", label: "AI follow-up", channel: "whatsapp" },
      { id: "missing_documents", label: "Missing documents", channel: "whatsapp" },
      { id: "renewal_recovery", label: "Renewal recovery", channel: "whatsapp" },
      { id: "payment_reminder", label: "Payment reminder", channel: "whatsapp" },
    ],
    history: activities.map((activity) => ({
      id: activity.id,
      clientId: activity.client?.id,
      client: activity.client?.name ?? "Unknown client",
      phone: activity.client?.phone,
      action: activity.action,
      metadata: activity.metadata,
      at: activity.createdAt,
    })),
  });
}

export async function POST(request: Request) {
  const session = await requireSession(["ADMIN", "MANAGER", "AGENT"]);
  if (!session.ok) return session.response;

  const payload = whatsappSchema.parse(await request.json());

  try {
    const queued = await queueWhatsAppMessage({
      to: payload.to,
      template: payload.template,
      variables: {
        message: payload.message,
      },
    });

    await prisma.activity.create({
      data: {
        clientId: payload.clientId,
        action: "Queued AI WhatsApp follow-up.",
        metadata: queued,
      },
    });

    return Response.json({ source: "database", queued }, { status: 201 });
  } catch (error) {
    console.error("[whatsapp.POST]", error);
    return Response.json({ error: "Could not queue WhatsApp message" }, { status: 500 });
  }
}
