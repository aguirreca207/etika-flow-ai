import { requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const notificationPatchSchema = z.object({
  id: z.string().optional(),
  read: z.boolean().default(true),
  all: z.boolean().default(false),
});

export async function GET() {
  const session = await requireSession();
  if (!session.ok) return session.response;

  const notifications = await prisma.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    include: {
      user: {
        select: {
          name: true,
          role: true,
        },
      },
    },
  });

  return Response.json({
    source: "database",
    notifications: notifications.map((notification) => ({
      id: notification.id,
      title: notification.title,
      body: notification.body,
      user: notification.user.name,
      role: notification.user.role,
      read: Boolean(notification.readAt),
      at: notification.createdAt,
    })),
  });
}

export async function PATCH(request: Request) {
  const session = await requireSession();
  if (!session.ok) return session.response;

  const payload = notificationPatchSchema.parse(await request.json());
  const readAt = payload.read ? new Date() : null;

  if (payload.all) {
    const result = await prisma.notification.updateMany({
      data: { readAt },
    });

    return Response.json({ source: "database", updated: result.count });
  }

  if (!payload.id) {
    return Response.json({ error: "Notification id is required unless all=true." }, { status: 400 });
  }

  const notification = await prisma.notification.update({
    where: { id: payload.id },
    data: { readAt },
  });

  return Response.json({ source: "database", notification });
}
