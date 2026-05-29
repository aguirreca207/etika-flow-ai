import { requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const roleSchema = z.enum(["ADMIN", "MANAGER", "AGENT", "VIEWER"]);

const updateRoleSchema = z.object({
  userId: z.string(),
  role: roleSchema,
});

export async function GET() {
  const session = await requireSession(["ADMIN", "MANAGER"]);
  if (!session.ok) return session.response;

  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
    include: {
      clients: { select: { id: true } },
      activities: { select: { id: true } },
      notifications: { select: { id: true } },
    },
  });

  return Response.json({
    source: "database",
    team: users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      clients: user.clients.length,
      activities: user.activities.length,
      notifications: user.notifications.length,
      createdAt: user.createdAt,
    })),
  });
}

export async function PATCH(request: Request) {
  const session = await requireSession(["ADMIN"]);
  if (!session.ok) return session.response;

  const payload = updateRoleSchema.parse(await request.json());

  if (payload.userId === session.session.user.id && payload.role !== "ADMIN") {
    return Response.json({ error: "Admins cannot demote their own active session." }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: payload.userId },
    data: { role: payload.role },
    include: {
      clients: { select: { id: true } },
      activities: { select: { id: true } },
      notifications: { select: { id: true } },
    },
  });

  await prisma.activity.create({
    data: {
      userId: session.session.user.id,
      action: `Updated ${user.email} role to ${payload.role}.`,
    },
  });

  return Response.json({
    source: "database",
    member: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      clients: user.clients.length,
      activities: user.activities.length,
      notifications: user.notifications.length,
      createdAt: user.createdAt,
    },
  });
}
