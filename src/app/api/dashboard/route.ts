import { requireSession } from "@/lib/api-auth";
import { pipelineStages } from "@/data/enterprise";
import { prisma } from "@/lib/prisma";
import { toDbStage } from "@/lib/mappers";
import type { PipelineStage } from "@/types";

function currency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export async function GET() {
  const session = await requireSession();
  if (!session.ok) return session.response;

  const [clients, documents, tasks, activities, users, automations, notifications] = await Promise.all([
    prisma.client.findMany({
      include: {
        owner: true,
        documents: true,
        tasks: true,
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.document.findMany(),
    prisma.task.findMany(),
    prisma.activity.findMany({
      orderBy: { createdAt: "desc" },
      take: 12,
      include: {
        client: { select: { name: true } },
        user: { select: { name: true } },
      },
    }),
    prisma.user.findMany({
      include: {
        clients: true,
        activities: true,
      },
    }),
    prisma.automation.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.notification.findMany({
      where: { readAt: null },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        user: { select: { name: true, role: true } },
      },
    }),
  ]);

  const revenue = clients.reduce((sum, client) => sum + Number(client.revenue), 0);
  const activeClients = clients.filter((client) => client.stage === "ACTIVE").length;
  const highRisk = clients.filter(
    (client) =>
      client.priority === "HIGH" || client.documents.some((document) => document.status === "Missing" || document.status === "Expired"),
  ).length;
  const pendingDocs = documents.filter((document) => document.status !== "Verified").length;
  const openTasks = tasks.filter((task) => task.status !== "Done").length;
  const conversionBase = clients.length || 1;
  const conversionRate = Math.round((clients.filter((client) => client.stage === "ACTIVE" || client.stage === "CLOSED").length / conversionBase) * 100);

  const pipeline = pipelineStages.map((stage) => {
    const stageClients = clients.filter((client) => client.stage === toDbStage(stage as PipelineStage));

    return {
      stage,
      count: stageClients.length,
      revenue: stageClients.reduce((sum, client) => sum + Number(client.revenue), 0),
    };
  });

  return Response.json({
    source: "database",
    kpis: [
      { label: "Managed pipeline", value: currency(revenue), delta: `${clients.length} clients`, tone: "teal" },
      { label: "Active clients", value: String(activeClients), delta: `${conversionRate}% conversion`, tone: "blue" },
      { label: "Risk queue", value: String(highRisk), delta: "Needs action", tone: "amber" },
      { label: "Pending docs", value: String(pendingDocs), delta: `${openTasks} open tasks`, tone: "rose" },
    ],
    pipeline,
    risks: clients
      .filter((client) => client.priority === "HIGH")
      .map((client) => ({
      id: client.id,
      name: client.name,
      risk: client.risk,
      nextAction: client.nextAction,
    })),
    activity: activities.map((activity) => ({
      id: activity.id,
      client: activity.client?.name ?? "System",
      actor: activity.user?.name ?? "Automation",
      action: activity.action,
      at: activity.createdAt,
    })),
    productivity: users.map((user) => ({
      name: user.name,
      role: user.role,
      clients: user.clients.length,
      activities: user.activities.length,
    })),
    automations: automations.map((automation) => ({
      id: automation.id,
      name: automation.name,
      action: automation.action,
      enabled: automation.enabled,
      at: automation.createdAt,
    })),
    notifications: notifications.map((notification) => ({
      id: notification.id,
      title: notification.title,
      body: notification.body,
      user: notification.user.name,
      role: notification.user.role,
      at: notification.createdAt,
    })),
  });
}
