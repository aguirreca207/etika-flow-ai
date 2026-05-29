import type { Client, DocumentItem, PipelineStage, Priority, TaskItem } from "@/types";
import type { LeadStage, Priority as DbPriority } from "@prisma/client";

type DbClient = {
  id: string;
  name: string;
  email: string;
  phone: string;
  owner?: { name: string } | null;
  stage: string;
  priority: string;
  product: string;
  immigrationStatus: string | null;
  policyStatus: string;
  revenue: unknown;
  probability: number;
  lastTouch: string;
  nextAction: string;
  tags: string[];
  risk: string;
  documents: Array<{ id: string; name: string; category: string; status: string; url: string | null }>;
  tasks: Array<{ id: string; title: string; dueAt: Date | null; priority: string; status: string }>;
  notes: Array<{ id: string; body: string; tags: string[]; createdAt: Date }>;
  activities: Array<{ createdAt: Date; user?: { name: string } | null; action: string }>;
};

const stageToDb: Record<PipelineStage, LeadStage> = {
  "Nuevo lead": "NEW_LEAD",
  Contactado: "CONTACTED",
  "Cotizacion enviada": "QUOTE_SENT",
  "Pendiente documentos": "PENDING_DOCUMENTS",
  Seguimiento: "FOLLOW_UP",
  "En proceso": "IN_PROCESS",
  Activo: "ACTIVE",
  Cerrado: "CLOSED",
};

const stageFromDb: Record<string, PipelineStage> = {
  NEW_LEAD: "Nuevo lead",
  CONTACTED: "Contactado",
  QUOTE_SENT: "Cotizacion enviada",
  PENDING_DOCUMENTS: "Pendiente documentos",
  FOLLOW_UP: "Seguimiento",
  IN_PROCESS: "En proceso",
  ACTIVE: "Activo",
  CLOSED: "Cerrado",
};

const priorityToDb: Record<Priority, DbPriority> = {
  Alta: "HIGH",
  Media: "MEDIUM",
  Baja: "LOW",
};

const priorityFromDb: Record<string, Priority> = {
  HIGH: "Alta",
  MEDIUM: "Media",
  LOW: "Baja",
};

export function toDbStage(stage: PipelineStage) {
  return stageToDb[stage] ?? "NEW_LEAD";
}

export function toDbPriority(priority: Priority) {
  return priorityToDb[priority] ?? "MEDIUM";
}

function formatDue(date: Date | null) {
  if (!date) {
    return "Today";
  }

  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

export function mapDbClient(client: DbClient): Client {
  return {
    id: client.id,
    name: client.name,
    email: client.email,
    phone: client.phone,
    owner: client.owner?.name ?? "Unassigned",
    stage: stageFromDb[client.stage] ?? "Nuevo lead",
    priority: priorityFromDb[client.priority] ?? "Media",
    product: client.product as Client["product"],
    immigrationStatus: client.immigrationStatus ?? "Unknown",
    policyStatus: client.policyStatus,
    revenue: Number(client.revenue),
    probability: client.probability,
    lastTouch: client.lastTouch,
    nextAction: client.nextAction,
    tags: client.tags,
    risk: client.risk,
    documents: client.documents.map((document) => ({
      id: document.id,
      name: document.name,
      category: document.category as DocumentItem["category"],
      status: document.status as DocumentItem["status"],
      url: document.url,
    })),
    tasks: client.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      due: formatDue(task.dueAt),
      priority: priorityFromDb[task.priority] ?? "Media",
      status: task.status as TaskItem["status"],
    })),
    notes: client.notes.map((note) => ({
      id: note.id,
      body: note.body,
      tags: note.tags,
      at: formatDue(note.createdAt),
    })),
    timeline: client.activities.map((activity) => ({
      at: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(activity.createdAt),
      actor: activity.user?.name ?? "System",
      action: activity.action,
    })),
  };
}
