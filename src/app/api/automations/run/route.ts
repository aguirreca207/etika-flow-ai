import { requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const automationSchema = z.object({
  type: z.enum([
    "whatsapp-follow-up",
    "aca-validation",
    "renewal-recovery",
    "risk-scan",
    "payment-reminder",
    "immigration-deadline",
    "dormant-lead-recovery",
    "policy-activation-checklist",
  ]),
});

type AutomationAction = {
  clientId: string;
  clientName: string;
  action: string;
  detail: string;
};

async function ensureTask(clientId: string, title: string, priority: "HIGH" | "MEDIUM" | "LOW") {
  const existing = await prisma.task.findFirst({
    where: {
      clientId,
      title,
      status: { not: "Done" },
    },
  });

  if (existing) {
    return { task: existing, created: false };
  }

  const task = await prisma.task.create({
    data: {
      clientId,
      title,
      priority,
      status: "Open",
    },
  });

  return { task, created: true };
}

export async function POST(request: Request) {
  const session = await requireSession(["ADMIN", "MANAGER"]);
  if (!session.ok) return session.response;

  const { type } = automationSchema.parse(await request.json());
  const clients = await prisma.client.findMany({
    include: {
      owner: true,
      documents: true,
      tasks: true,
      policies: true,
      immigrationCases: true,
    },
    orderBy: { updatedAt: "desc" },
  });

  const actions: AutomationAction[] = [];

  for (const client of clients) {
    const pendingDocuments = client.documents.filter((document) => document.status !== "Verified");
    const isHighRisk = client.priority === "HIGH" || pendingDocuments.some((document) => document.status === "Missing");
    const isAcaClient = client.product === "ACA" || client.product === "Bundle" || client.tags.includes("ACA");
    const isRenewalCandidate =
      client.stage === "ACTIVE" || client.tags.includes("Renewal") || client.risk.toLowerCase().includes("renewal");
    const isDormantLead =
      (client.stage === "NEW_LEAD" || client.stage === "CONTACTED" || client.stage === "FOLLOW_UP") &&
      (client.risk.toLowerCase().includes("stalled") || client.nextAction.toLowerCase().includes("follow"));
    const hasPaymentSignal =
      client.risk.toLowerCase().includes("payment") ||
      client.nextAction.toLowerCase().includes("payment") ||
      client.tags.some((tag) => tag.toLowerCase().includes("payment"));
    const immigrationStatus = client.immigrationStatus?.toLowerCase() ?? "";
    const hasImmigrationDeadline =
      client.product === "Immigration" ||
      client.product === "Bundle" ||
      immigrationStatus.includes("asylum") ||
      immigrationStatus.includes("permit");
    const needsActivationChecklist = client.stage === "ACTIVE" && client.tasks.every((task) => !task.title.includes("Policy activation checklist"));

    if ((type === "risk-scan" || type === "aca-validation") && isAcaClient && pendingDocuments.length > 0) {
      const title = `Automation: Validate ACA blockers for ${client.name}`;
      const { created } = await ensureTask(client.id, title, isHighRisk ? "HIGH" : "MEDIUM");

      await prisma.activity.create({
        data: {
          clientId: client.id,
          action: `Automation checked ACA blockers: ${pendingDocuments.map((document) => document.name).join(", ")}.`,
        },
      });

      if (created) {
        await prisma.notification.create({
          data: {
            userId: client.ownerId,
            title: "ACA validation needed",
            body: `${client.name} has pending ACA documentation: ${pendingDocuments.map((document) => document.name).join(", ")}.`,
          },
        });
      }

      actions.push({
        clientId: client.id,
        clientName: client.name,
        action: created ? "Created validation task" : "Validation task already open",
        detail: pendingDocuments.map((document) => document.name).join(", "),
      });
    }

    if ((type === "risk-scan" || type === "whatsapp-follow-up") && isHighRisk) {
      const title = `Automation: WhatsApp follow-up for ${client.name}`;
      const { created } = await ensureTask(client.id, title, "HIGH");

      await prisma.reminder.create({
        data: {
          clientId: client.id,
          channel: "whatsapp",
          message: `Follow up with ${client.name}: ${client.nextAction}`,
          sendAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
        },
      });

      await prisma.activity.create({
        data: {
          clientId: client.id,
          action: "Automation queued high-risk WhatsApp follow-up reminder.",
        },
      });

      actions.push({
        clientId: client.id,
        clientName: client.name,
        action: created ? "Created WhatsApp follow-up task" : "WhatsApp follow-up task already open",
        detail: client.nextAction,
      });
    }

    if ((type === "risk-scan" || type === "renewal-recovery") && isRenewalCandidate) {
      const title = `Automation: Renewal recovery for ${client.name}`;
      const { created } = await ensureTask(client.id, title, "MEDIUM");

      await prisma.notification.create({
        data: {
          userId: client.ownerId,
          title: "Renewal workflow ready",
          body: `${client.name} should enter renewal recovery with payment and plan-fit checks.`,
        },
      });

      await prisma.activity.create({
        data: {
          clientId: client.id,
          action: "Automation evaluated renewal recovery workflow.",
        },
      });

      actions.push({
        clientId: client.id,
        clientName: client.name,
        action: created ? "Created renewal recovery task" : "Renewal recovery task already open",
        detail: "Payment status, plan fit, and 90/60/30 reminders.",
      });
    }

    if ((type === "risk-scan" || type === "payment-reminder") && hasPaymentSignal) {
      const title = `Automation: Payment reminder for ${client.name}`;
      const { created } = await ensureTask(client.id, title, isHighRisk ? "HIGH" : "MEDIUM");

      await prisma.reminder.create({
        data: {
          clientId: client.id,
          channel: "whatsapp",
          message: `Payment follow-up for ${client.name}: confirm payment status and recovery path.`,
          sendAt: new Date(Date.now() + 1000 * 60 * 60 * 8),
        },
      });

      if (created) {
        await prisma.notification.create({
          data: {
            userId: client.ownerId,
            title: "Payment reminder queued",
            body: `${client.name} needs payment status follow-up before the case stalls.`,
          },
        });
      }

      actions.push({
        clientId: client.id,
        clientName: client.name,
        action: created ? "Created payment reminder task" : "Payment reminder already open",
        detail: "Queued payment follow-up reminder and owner alert.",
      });
    }

    if ((type === "risk-scan" || type === "immigration-deadline") && hasImmigrationDeadline) {
      const title = `Automation: Immigration deadline review for ${client.name}`;
      const { created } = await ensureTask(client.id, title, isHighRisk ? "HIGH" : "MEDIUM");

      await prisma.activity.create({
        data: {
          clientId: client.id,
          action: "Automation reviewed immigration deadline exposure.",
        },
      });

      if (created) {
        await prisma.notification.create({
          data: {
            userId: client.ownerId,
            title: "Immigration deadline review",
            body: `${client.name} needs deadline, document, and receipt review.`,
          },
        });
      }

      actions.push({
        clientId: client.id,
        clientName: client.name,
        action: created ? "Created immigration deadline task" : "Immigration deadline task already open",
        detail: client.immigrationStatus ?? "Immigration status not recorded",
      });
    }

    if ((type === "risk-scan" || type === "dormant-lead-recovery") && isDormantLead) {
      const title = `Automation: Dormant lead recovery for ${client.name}`;
      const { created } = await ensureTask(client.id, title, "MEDIUM");

      await prisma.activity.create({
        data: {
          clientId: client.id,
          action: "Automation evaluated dormant lead recovery.",
        },
      });

      actions.push({
        clientId: client.id,
        clientName: client.name,
        action: created ? "Created dormant lead recovery task" : "Dormant lead recovery already open",
        detail: "Re-engage with urgency, value recap, and next-step CTA.",
      });
    }

    if ((type === "risk-scan" || type === "policy-activation-checklist") && needsActivationChecklist) {
      const title = `Automation: Policy activation checklist for ${client.name}`;
      const { created } = await ensureTask(client.id, title, "MEDIUM");

      await prisma.notification.create({
        data: {
          userId: client.ownerId,
          title: "Policy activation checklist",
          body: `${client.name} is active and needs activation checklist confirmation.`,
        },
      });

      actions.push({
        clientId: client.id,
        clientName: client.name,
        action: created ? "Created policy activation checklist" : "Policy activation checklist already open",
        detail: "Confirm cards, payment, effective date, provider access, and renewal reminder.",
      });
    }
  }

  await prisma.automation.create({
    data: {
      name: `Run ${type}`,
      trigger: "manual",
      action: `${actions.length} actions evaluated`,
    },
  });

  return Response.json({
    source: "database",
    type,
    evaluatedClients: clients.length,
    actions,
    createdAt: new Date().toISOString(),
  });
}
