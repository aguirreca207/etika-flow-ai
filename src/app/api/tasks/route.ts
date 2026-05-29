import { requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const taskSchema = z.object({
  clientId: z.string(),
  title: z.string(),
  status: z.enum(["Open", "In progress", "Done", "Overdue"]),
});

const createTaskSchema = z.object({
  clientId: z.string(),
  title: z.string().min(2),
  priority: z.enum(["Alta", "Media", "Baja"]).default("Media"),
  dueAt: z.string().optional(),
  status: z.enum(["Open", "In progress", "Done", "Overdue"]).default("Open"),
});

const priorityMap = {
  Alta: "HIGH",
  Media: "MEDIUM",
  Baja: "LOW",
} as const;

export async function POST(request: Request) {
  const session = await requireSession(["ADMIN", "MANAGER", "AGENT"]);
  if (!session.ok) return session.response;

  const payload = createTaskSchema.parse(await request.json());

  try {
    const task = await prisma.task.create({
      data: {
        clientId: payload.clientId,
        title: payload.title,
        priority: priorityMap[payload.priority],
        status: payload.status,
        dueAt: payload.dueAt ? new Date(payload.dueAt) : undefined,
      },
    });

    await prisma.activity.create({
      data: {
        clientId: payload.clientId,
        action: `Created task: ${payload.title}.`,
      },
    });

    return Response.json(
      {
        source: "database",
        task: {
          title: task.title,
          due: task.dueAt
            ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(task.dueAt)
            : "Today",
          priority: payload.priority,
          status: task.status,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[tasks.POST]", error);
    return Response.json({ error: "Could not create task" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await requireSession(["ADMIN", "MANAGER", "AGENT"]);
  if (!session.ok) return session.response;

  const payload = taskSchema.parse(await request.json());

  try {
    const task = await prisma.task.updateMany({
      where: {
        clientId: payload.clientId,
        title: payload.title,
      },
      data: {
        status: payload.status,
      },
    });

    await prisma.activity.create({
      data: {
        clientId: payload.clientId,
        action: `Updated task: ${payload.title}.`,
      },
    });

    return Response.json({ source: "database", task });
  } catch (error) {
    console.error("[tasks.PATCH]", error);
    return Response.json({ source: "local-fallback", task: payload });
  }
}
