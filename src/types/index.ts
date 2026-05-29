export type Role = "ADMIN" | "MANAGER" | "AGENT" | "VIEWER";

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: Role;
  clients: number;
  activities: number;
  notifications: number;
  createdAt: string;
};

export type PipelineStage =
  | "Nuevo lead"
  | "Contactado"
  | "Cotizacion enviada"
  | "Pendiente documentos"
  | "Seguimiento"
  | "En proceso"
  | "Activo"
  | "Cerrado";

export type Priority = "Alta" | "Media" | "Baja";

export type Client = {
  id: string;
  name: string;
  email: string;
  phone: string;
  owner: string;
  stage: PipelineStage;
  priority: Priority;
  product: "ACA" | "Supplemental" | "Immigration" | "Bundle";
  immigrationStatus: string;
  policyStatus: string;
  revenue: number;
  probability: number;
  lastTouch: string;
  nextAction: string;
  tags: string[];
  documents: DocumentItem[];
  tasks: TaskItem[];
  notes: NoteItem[];
  timeline: ActivityItem[];
  risk: string;
};

export type DocumentItem = {
  id?: string;
  name: string;
  category: "Policy" | "Immigration" | "Identity" | "Income" | "Contract" | "ACA" | "Other";
  status: "Verified" | "Pending" | "Missing" | "Expired" | "Uploaded" | "Rejected";
  url?: string | null;
  size?: number;
  mimeType?: string;
};

export type TaskItem = {
  id?: string;
  title: string;
  due: string;
  priority: Priority;
  status: "Open" | "In progress" | "Done" | "Overdue";
};

export type ActivityItem = {
  at: string;
  actor: string;
  action: string;
};

export type NoteItem = {
  id?: string;
  body: string;
  tags: string[];
  at: string;
};

export type KPI = {
  label: string;
  value: string;
  delta: string;
  tone: "teal" | "amber" | "blue" | "rose";
};

export type AiCopilotResult = {
  mode: "local-fallback" | "openai";
  intent?: string;
  clientId?: string;
  clientName?: string;
  generatedAt?: string;
  result: string;
  riskLevel: Priority;
  suggestedNote: string;
  suggestedTask: {
    title: string;
    priority: Priority;
  };
  whatsapp: string;
  email: {
    subject: string;
    body: string;
  };
};
