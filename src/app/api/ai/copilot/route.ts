import { clients as seedClients } from "@/data/enterprise";
import { requireSession } from "@/lib/api-auth";
import { mapDbClient } from "@/lib/mappers";
import { prisma } from "@/lib/prisma";
import type { AiCopilotResult, Client, Priority } from "@/types";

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

async function findClient(clientId: string): Promise<Client> {
  try {
    const client = await prisma.client.findUnique({
      where: { id: clientId },
      include: includeClientGraph,
    });

    if (client) {
      return mapDbClient(client);
    }
  } catch (error) {
    console.error("[ai.findClient]", error);
  }

  return seedClients.find((item) => item.id === clientId) ?? seedClients[0];
}

function inferRisk(client: Client): Priority {
  if (client.priority === "Alta" || client.documents.some((document) => document.status === "Missing" || document.status === "Expired")) {
    return "Alta";
  }

  if (client.tasks.some((task) => task.status !== "Done")) {
    return "Media";
  }

  return "Baja";
}

function buildStructuredResult(client: Client, intent: string, aiText?: string): AiCopilotResult {
  const riskLevel = inferRisk(client);
  const missingDocs = client.documents.filter((document) => document.status !== "Verified").map((document) => document.name);
  const blocker = missingDocs.length ? `Pending documents: ${missingDocs.join(", ")}.` : "No document blocker detected.";
  const suggestedTaskTitle =
    riskLevel === "Alta"
      ? `Resolve ${client.name} document blocker`
      : intent.toLowerCase().includes("renewal")
        ? `Run renewal follow-up for ${client.name}`
        : `Follow up with ${client.name}`;

  const result =
    aiText ??
    `${client.name} is a ${riskLevel.toLowerCase()} priority ${client.product} client. ${client.risk} ${blocker} Next action: ${client.nextAction}`;

  return {
    mode: aiText ? "openai" : "local-fallback",
    intent,
    clientId: client.id,
    clientName: client.name,
    generatedAt: new Date().toISOString(),
    result,
    riskLevel,
    suggestedNote: `${result} Agent note: confirm preferred channel, document status, and next commitment.`,
    suggestedTask: {
      title: suggestedTaskTitle,
      priority: riskLevel,
    },
    whatsapp: `Hola ${client.name.split(" ")[0]}, soy de ETIKA. Te escribo para dar seguimiento a tu caso. ${client.nextAction}. Puedes enviarme los documentos pendientes por este chat?`,
    email: {
      subject: `Next steps for your ${client.product} case`,
      body: `Hi ${client.name},\n\nWe reviewed your file and the next step is: ${client.nextAction}.\n\n${blocker}\n\nReply to this email with any questions or send the pending information so we can keep your case moving.\n\nETIKA Flow AI Team`,
    },
  };
}

export async function POST(request: Request) {
  const session = await requireSession(["ADMIN", "MANAGER", "AGENT"]);
  if (!session.ok) return session.response;

  const { clientId, intent } = await request.json();
  const client = await findClient(clientId);

  if (!process.env.OPENAI_API_KEY) {
    return Response.json(buildStructuredResult(client, intent));
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content:
            "You are an internal CRM copilot for insurance, ACA Marketplace, supplemental policies, and immigration operations. Be concise, compliant, action-oriented, and avoid legal/medical guarantees.",
        },
        {
          role: "user",
          content: JSON.stringify({ intent, client }),
        },
      ],
    }),
  });

  if (!response.ok) {
    return Response.json({ error: "AI provider error" }, { status: 502 });
  }

  const data = await response.json();
  return Response.json(buildStructuredResult(client, intent, data.output_text ?? String(data)));
}
