"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Sparkline } from "@/components/charts/sparkline";
import { AppShell, type WorkspaceView } from "@/components/layout/app-shell";
import { StatusPill } from "@/components/ui/status-pill";
import { clients as seedClients, conversionSeries, pipelineStages, revenueSeries } from "@/data/enterprise";
import { currency } from "@/lib/utils";
import type { AiCopilotResult, Client, DocumentItem, PipelineStage, Priority, Role, TaskItem, TeamMember } from "@/types";

type UserRole = "ADMIN" | "MANAGER" | "AGENT" | "VIEWER";

type WorkspaceUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  role: UserRole;
};

type Toast = {
  id: string;
  message: string;
};

type CommandAction = {
  id: string;
  label: string;
  group: string;
  description: string;
  keywords: string;
  disabled?: boolean;
  run: () => void;
};

type AutomationType =
  | "whatsapp-follow-up"
  | "aca-validation"
  | "renewal-recovery"
  | "risk-scan"
  | "payment-reminder"
  | "immigration-deadline"
  | "dormant-lead-recovery"
  | "policy-activation-checklist";

type AutomationRunResult = {
  type: string;
  evaluatedClients: number;
  actions: Array<{
    clientId: string;
    clientName: string;
    action: string;
    detail: string;
  }>;
  createdAt: string;
};

type DashboardData = {
  source: string;
  kpis: Array<{
    label: string;
    value: string;
    delta: string;
    tone: "teal" | "amber" | "blue" | "rose";
  }>;
  pipeline: Array<{
    stage: string;
    count: number;
    revenue: number;
  }>;
  activity: Array<{
    id: string;
    client: string;
    actor: string;
    action: string;
    at: string;
  }>;
  productivity: Array<{
    name: string;
    role: string;
    clients: number;
    activities: number;
  }>;
  automations: Array<{
    id: string;
    name: string;
    action: string;
    enabled: boolean;
    at: string;
  }>;
  notifications: Array<{
    id: string;
    title: string;
    body: string;
    user: string;
    role: string;
    read?: boolean;
    at: string;
  }>;
};

type WorkspaceNotification = DashboardData["notifications"][number];

type WhatsAppCenterData = {
  provider: {
    provider: string;
    configured: boolean;
    status: string;
    from: string;
  };
  templates: Array<{ id: string; label: string; channel: string }>;
  history: Array<{
    id: string;
    client?: string;
    phone?: string;
    action: string;
    at: string;
  }>;
};

type ClientDraft = {
  name: string;
  email: string;
  phone: string;
  owner: string;
  product: Client["product"];
  immigrationStatus: string;
  priority: Priority;
};

type ClientEditDraft = {
  name: string;
  email: string;
  phone: string;
  product: Client["product"];
  immigrationStatus: string;
  policyStatus: string;
  priority: Priority;
  revenue: number;
  probability: number;
  nextAction: string;
  risk: string;
  tags: string;
};

type TaskDraft = {
  clientId: string;
  title: string;
  dueAt: string;
  priority: Priority;
};

const emptyDraft: ClientDraft = {
  name: "",
  email: "",
  phone: "",
  owner: "Liz Martinez",
  product: "ACA",
  immigrationStatus: "Work permit",
  priority: "Media",
};

const documentCategories: Array<DocumentItem["category"] | "All"> = ["All", "Identity", "ACA", "Income", "Immigration", "Policy", "Contract", "Other"];
const documentStatuses: Array<DocumentItem["status"] | "All"> = ["All", "Missing", "Pending", "Uploaded", "Verified", "Rejected", "Expired"];
const taskStatuses: Array<TaskItem["status"] | "All"> = ["All", "Open", "In progress", "Overdue", "Done"];
const priorityFilters: Array<Priority | "All"> = ["All", "Alta", "Media", "Baja"];

const STORAGE_KEY = "etika-flow-ai-workspace";

export function EtikaWorkspace() {
  const [clients, setClients] = useState<Client[]>(seedClients);
  const [activeView, setActiveView] = useState<WorkspaceView>("dashboard");
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<PipelineStage | "All">("All");
  const [selectedId, setSelectedId] = useState(seedClients[0]?.id ?? "");
  const [draft, setDraft] = useState<ClientDraft>(emptyDraft);
  const [editDraft, setEditDraft] = useState<ClientEditDraft | null>(null);
  const [taskDraft, setTaskDraft] = useState<TaskDraft>({ clientId: seedClients[0]?.id ?? "", title: "", dueAt: "", priority: "Media" });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showTaskCreate, setShowTaskCreate] = useState(false);
  const [showCommand, setShowCommand] = useState(false);
  const [documentCategoryFilter, setDocumentCategoryFilter] = useState<DocumentItem["category"] | "All">("All");
  const [documentStatusFilter, setDocumentStatusFilter] = useState<DocumentItem["status"] | "All">("All");
  const [taskStatusFilter, setTaskStatusFilter] = useState<TaskItem["status"] | "All">("All");
  const [taskPriorityFilter, setTaskPriorityFilter] = useState<Priority | "All">("All");
  const [noteDraft, setNoteDraft] = useState("");
  const [automationResult, setAutomationResult] = useState<AutomationRunResult | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [runningAutomation, setRunningAutomation] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AiCopilotResult | null>(null);
  const [aiHistory, setAiHistory] = useState<AiCopilotResult[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [notificationFilter, setNotificationFilter] = useState<"Unread" | "All">("Unread");
  const [notifications, setNotifications] = useState<WorkspaceNotification[]>([]);
  const [dashboardOwnerFilter, setDashboardOwnerFilter] = useState("All");
  const [dashboardProductFilter, setDashboardProductFilter] = useState<Client["product"] | "All">("All");
  const [whatsAppCenter, setWhatsAppCenter] = useState<WhatsAppCenterData | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [teamFilter, setTeamFilter] = useState<Role | "All">("All");
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [user, setUser] = useState<WorkspaceUser | null>(null);

  const refreshDashboard = useCallback(async () => {
    try {
      const response = await fetch("/api/dashboard");
      const payload = (await response.json()) as DashboardData;
      setDashboard(payload);
      setNotifications(payload.notifications ?? []);
    } catch (error) {
      console.error("[dashboard.refresh]", error);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications");
      if (!response.ok) return;
      const payload = (await response.json()) as { notifications?: WorkspaceNotification[] };
      setNotifications(payload.notifications ?? []);
    } catch (error) {
      console.error("[notifications.refresh]", error);
    }
  }, []);

  const refreshWhatsAppCenter = useCallback(async () => {
    try {
      const response = await fetch("/api/whatsapp");
      if (!response.ok) return;
      const payload = (await response.json()) as WhatsAppCenterData;
      setWhatsAppCenter(payload);
    } catch (error) {
      console.error("[whatsapp.refresh]", error);
    }
  }, []);

  const refreshTeam = useCallback(async () => {
    try {
      const response = await fetch("/api/team");
      if (!response.ok) return;
      const payload = (await response.json()) as { team?: TeamMember[] };
      setTeam(payload.team ?? []);
    } catch (error) {
      console.error("[team.refresh]", error);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function hydrateFromApi() {
      try {
        const [clientsResponse, dashboardResponse, meResponse, whatsAppResponse, teamResponse] = await Promise.all([
          fetch("/api/clients"),
          fetch("/api/dashboard"),
          fetch("/api/me"),
          fetch("/api/whatsapp"),
          fetch("/api/team"),
        ]);
        const payload = (await clientsResponse.json()) as { clients?: Client[] };
        const dashboardPayload = (await dashboardResponse.json()) as DashboardData;
        const mePayload = (await meResponse.json()) as { user?: WorkspaceUser };
        const whatsAppPayload = whatsAppResponse.ok ? ((await whatsAppResponse.json()) as WhatsAppCenterData) : null;
        const teamPayload = teamResponse.ok ? ((await teamResponse.json()) as { team?: TeamMember[] }) : null;

        if (isMounted && payload.clients?.length) {
          setClients(payload.clients);
          setSelectedId(payload.clients[0].id);
          setTaskDraft((current) => ({ ...current, clientId: payload.clients?.[0]?.id ?? current.clientId }));
        }
        if (isMounted) {
          setDashboard(dashboardPayload);
          setNotifications(dashboardPayload.notifications ?? []);
          setUser(mePayload.user ?? null);
          setWhatsAppCenter(whatsAppPayload);
          setTeam(teamPayload?.team ?? []);
        }
      } catch {
        if (isMounted) {
          notify("Using local workspace data until PostgreSQL is connected");
        }
      }
    }

    hydrateFromApi();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
    }
  }, [clients]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setShowCommand(true);
      }
      if (event.key === "Escape") {
        setShowCommand(false);
        setShowCreate(false);
        setShowTaskCreate(false);
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const selectedClient = clients.find((client) => client.id === selectedId) ?? clients[0];
  const role = user?.role ?? "VIEWER";
  const canWrite = role === "ADMIN" || role === "MANAGER" || role === "AGENT";
  const canRunAutomations = role === "ADMIN" || role === "MANAGER";
  const canUseAi = canWrite;
  const canManageTeam = role === "ADMIN";
  const canViewTeam = role === "ADMIN" || role === "MANAGER";

  function navigateTo(view: WorkspaceView) {
    setActiveView(view);
    setShowCommand(false);
  }

  function openClient(clientId: string) {
    const client = clients.find((item) => item.id === clientId);
    if (!client) return;
    setSelectedId(client.id);
    setTaskDraft((current) => ({ ...current, clientId: client.id }));
    setActiveView("clients");
    setShowCommand(false);
    notify(`Opened ${client.name}`);
  }

  async function updateTeamRole(memberId: string, nextRole: Role) {
    if (!canManageTeam) {
      notify("Only admins can update team roles");
      return;
    }

    setSavingRoleId(memberId);
    const previous = team;
    setTeam((current) => current.map((member) => (member.id === memberId ? { ...member, role: nextRole } : member)));

    const response = await fetch("/api/team", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: memberId, role: nextRole }),
    });

    if (response.ok) {
      const payload = (await response.json()) as { member?: TeamMember };
      if (payload.member) {
        setTeam((current) => current.map((member) => (member.id === payload.member?.id ? payload.member : member)));
      }
      notify("Team role updated");
    } else {
      const payload = (await response.json().catch(() => ({ error: "Role update failed" }))) as { error?: string };
      setTeam(previous);
      notify(payload.error ?? "Role update failed");
    }

    setSavingRoleId(null);
  }

  async function refreshClients() {
    const response = await fetch("/api/clients");
    const payload = (await response.json()) as { clients?: Client[] };
    if (payload.clients?.length) {
      setClients(payload.clients);
      if (!payload.clients.some((client) => client.id === selectedId)) {
        setSelectedId(payload.clients[0].id);
      }
    }
  }

  const filteredClients = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return clients.filter((client) => {
      const matchesStage = stageFilter === "All" || client.stage === stageFilter;
      const matchesQuery =
        !normalized ||
        [client.name, client.email, client.phone, client.owner, client.product, client.immigrationStatus]
          .join(" ")
          .toLowerCase()
          .includes(normalized);
      return matchesStage && matchesQuery;
    });
  }, [clients, query, stageFilter]);

  const metrics = useMemo(() => {
    const revenue = clients.reduce((sum, client) => sum + client.revenue, 0);
    const active = clients.filter((client) => client.stage === "Activo").length;
    const risks = clients.filter((client) => client.priority === "Alta").length;
    const pendingDocs = clients.flatMap((client) => client.documents).filter((doc) => doc.status !== "Verified").length;
    return [
      { label: "Managed pipeline", value: currency(revenue), delta: "+12.7%", tone: "teal" as const },
      { label: "Active policies", value: String(active), delta: "+8.1%", tone: "blue" as const },
      { label: "Risk queue", value: String(risks), delta: "Needs action", tone: "amber" as const },
      { label: "Pending docs", value: String(pendingDocs), delta: "Live", tone: "rose" as const },
    ];
  }, [clients]);

  function notify(message: string) {
    const toast = { id: crypto.randomUUID(), message };
    setToasts((current) => [toast, ...current].slice(0, 3));
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== toast.id));
    }, 3200);
  }

  function moveClient(clientId: string, stage: PipelineStage) {
    if (!canWrite) {
      notify("Viewer role cannot move pipeline cards");
      return;
    }

    setClients((current) =>
      current.map((client) =>
        client.id === clientId
          ? {
              ...client,
              stage,
              lastTouch: "Just now",
              timeline: [
                { at: "Just now", actor: "System", action: `Moved client to ${stage}.` },
                ...client.timeline,
              ],
            }
          : client,
      ),
    );
    fetch(`/api/clients/${clientId}/stage`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage }),
    }).catch(() => notify("Stage saved locally; database is not connected yet"));
    notify(`Client moved to ${stage}`);
  }

  async function createClient(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canWrite) {
      notify("Viewer role cannot create clients");
      return;
    }

    const created: Client = {
      id: `CL-${Math.floor(Math.random() * 9000) + 1000}`,
      ...draft,
      stage: "Nuevo lead",
      policyStatus: "Needs quote",
      revenue: draft.product === "Immigration" ? 4200 : 7800,
      probability: 38,
      lastTouch: "Just now",
      nextAction: "Complete intake and verify eligibility",
      tags: [draft.product, "New"],
      risk: "New client needs intake verification.",
      documents: [
        { name: "Government ID", category: "Identity", status: "Missing" },
        { name: "Consent form", category: "Contract", status: "Pending" },
      ],
      tasks: [{ title: "Complete intake call", due: "Today", priority: draft.priority, status: "Open" }],
      notes: [],
      timeline: [{ at: "Just now", actor: "Liz Martinez", action: "Created client record." }],
    };

    const response = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(created),
    });
    const payload = (await response.json()) as { client?: Client };
    const clientToStore = payload.client ?? created;

    setClients((current) => [clientToStore, ...current.filter((client) => client.id !== clientToStore.id)]);
    setSelectedId(clientToStore.id);
    setTaskDraft((current) => ({ ...current, clientId: clientToStore.id }));
    setDraft(emptyDraft);
    setShowCreate(false);
    notify("Client created and audit logged");
  }

  async function runAi(intent: string, clientId = selectedClient?.id) {
    if (!clientId || !canUseAi) {
      if (!canUseAi) {
        notify("Viewer role cannot run AI actions");
      }
      return;
    }

    setIsAiLoading(true);
    setShowCommand(false);
    const response = await fetch("/api/ai/copilot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId, intent }),
    });
    const payload = (await response.json()) as AiCopilotResult;
    setAiResult(payload);
    setAiHistory((current) => [payload, ...current.filter((item) => item.generatedAt !== payload.generatedAt)].slice(0, 8));
    setIsAiLoading(false);
    notify("AI Copilot generated guidance");
  }

  async function copyAiEmail() {
    if (!aiResult) return;
    const emailText = `Subject: ${aiResult.email.subject}\n\n${aiResult.email.body}`;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(emailText);
    }
    notify("Email draft copied");
  }

  async function copyAiWhatsApp() {
    if (!aiResult) return;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(aiResult.whatsapp);
    }
    notify("WhatsApp draft copied");
  }

  async function markNotification(id: string, read: boolean) {
    setNotifications((current) => current.map((notification) => (notification.id === id ? { ...notification, read } : notification)));
    const response = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, read }),
    });
    if (response.ok) {
      notify(read ? "Notification marked read" : "Notification reopened");
      await refreshDashboard();
      await refreshNotifications();
    } else {
      notify("Notification updated locally, database failed");
    }
  }

  async function markAllNotificationsRead() {
    setNotifications((current) => current.map((notification) => ({ ...notification, read: true })));
    const response = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true, read: true }),
    });
    if (response.ok) {
      notify("All notifications marked read");
      await refreshDashboard();
      await refreshNotifications();
    } else {
      notify("Notifications updated locally, database failed");
    }
  }

  async function saveAiAsNote() {
    if (!selectedClient || !aiResult || !canWrite) {
      return;
    }

    const note = {
      body: aiResult.suggestedNote,
      tags: ["ai", "copilot"],
      at: "Just now",
    };

    setClients((current) =>
      current.map((client) =>
        client.id === selectedClient.id
          ? {
              ...client,
              notes: [note, ...client.notes],
              timeline: [{ at: "Just now", actor: "AI Copilot", action: "Saved AI guidance as internal note." }, ...client.timeline],
            }
          : client,
      ),
    );

    const response = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: selectedClient.id,
        body: aiResult.suggestedNote,
        tags: ["ai", "copilot"],
      }),
    });

    notify(response.ok ? "AI note saved to Neon" : "AI note saved locally, database failed");
  }

  async function createAiTask() {
    if (!selectedClient || !aiResult || !canWrite) {
      return;
    }

    const nextTask: TaskItem = {
      title: aiResult.suggestedTask.title,
      due: "Today",
      priority: aiResult.suggestedTask.priority,
      status: "Open",
    };

    setClients((current) =>
      current.map((client) =>
        client.id === selectedClient.id
          ? {
              ...client,
              tasks: [nextTask, ...client.tasks],
              timeline: [{ at: "Just now", actor: "AI Copilot", action: `Created task: ${nextTask.title}.` }, ...client.timeline],
            }
          : client,
      ),
    );

    const response = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: selectedClient.id,
        title: aiResult.suggestedTask.title,
        priority: aiResult.suggestedTask.priority,
      }),
    });

    notify(response.ok ? "AI task created in Neon" : "AI task saved locally, database failed");
  }

  async function queueAiWhatsApp() {
    if (!selectedClient || !aiResult || !canWrite) {
      return;
    }

    const response = await fetch("/api/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: selectedClient.id,
        to: selectedClient.phone,
        message: aiResult.whatsapp,
      }),
    });

    if (navigator.clipboard) {
      await navigator.clipboard.writeText(aiResult.whatsapp);
    }

    setClients((current) =>
      current.map((client) =>
        client.id === selectedClient.id
          ? {
              ...client,
              timeline: [{ at: "Just now", actor: "WhatsApp", action: "Queued AI WhatsApp follow-up." }, ...client.timeline],
            }
          : client,
      ),
    );

    if (response.ok) {
      await refreshWhatsAppCenter();
    }

    notify(response.ok ? "WhatsApp queued and copied" : "WhatsApp copied, queue failed");
  }

  async function runAutomation(type: AutomationType) {
    if (!canRunAutomations) {
      notify("Only admins and managers can run automations");
      return;
    }

    setRunningAutomation(type);
    const response = await fetch("/api/automations/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    });

    if (response.ok) {
      const payload = (await response.json()) as AutomationRunResult;
      setAutomationResult(payload);
      await refreshClients();
      await refreshDashboard();
      notify(`Automation finished: ${payload.actions.length} actions`);
    } else {
      notify("Automation failed");
    }

    setRunningAutomation(null);
  }

  function openEditClient(client: Client) {
    if (!canWrite) {
      notify("Viewer role cannot edit clients");
      return;
    }

    setEditDraft({
      name: client.name,
      email: client.email,
      phone: client.phone,
      product: client.product,
      immigrationStatus: client.immigrationStatus,
      policyStatus: client.policyStatus,
      priority: client.priority,
      revenue: client.revenue,
      probability: client.probability,
      nextAction: client.nextAction,
      risk: client.risk,
      tags: client.tags.join(", "),
    });
    setShowEdit(true);
  }

  async function updateClient(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedClient || !editDraft || !canWrite) {
      return;
    }

    const updatedPayload = {
      ...editDraft,
      tags: editDraft.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    };

    const optimisticClient: Client = {
      ...selectedClient,
      ...updatedPayload,
      lastTouch: "Just now",
      timeline: [{ at: "Just now", actor: "CRM", action: "Updated client profile." }, ...selectedClient.timeline],
    };

    setClients((current) => current.map((client) => (client.id === selectedClient.id ? optimisticClient : client)));
    setShowEdit(false);

    const response = await fetch(`/api/clients/${selectedClient.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedPayload),
    });

    if (response.ok) {
      const payload = (await response.json()) as { client?: Client };
      if (payload.client) {
        setClients((current) => current.map((client) => (client.id === payload.client?.id ? payload.client : client)));
      }
      notify("Client profile saved to Neon");
    } else {
      notify("Client updated locally, but database save failed");
    }
  }

  async function addInternalNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedClient || !noteDraft.trim() || !canWrite) {
      return;
    }

    const optimisticNote = {
      body: noteDraft.trim(),
      tags: ["internal"],
      at: "Just now",
    };

    setClients((current) =>
      current.map((client) =>
        client.id === selectedClient.id
          ? {
              ...client,
              notes: [optimisticNote, ...client.notes],
              timeline: [{ at: "Just now", actor: "Notes", action: "Added internal note." }, ...client.timeline],
            }
          : client,
      ),
    );
    setNoteDraft("");

    const response = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: selectedClient.id,
        body: optimisticNote.body,
        tags: optimisticNote.tags,
      }),
    });

    if (response.ok) {
      notify("Internal note saved to Neon");
    } else {
      notify("Note saved locally, but database save failed");
    }
  }

  async function addDocument(file: File) {
    if (!selectedClient || !canWrite) {
      if (!canWrite) {
        notify("Viewer role cannot upload documents");
      }
      return;
    }

    const nextDocument: DocumentItem = {
      name: file.name,
      category: "Identity",
      status: "Pending",
      size: file.size,
      mimeType: file.type,
    };

    setClients((current) =>
      current.map((client) =>
        client.id === selectedClient.id
          ? {
              ...client,
              documents: [nextDocument, ...client.documents],
              timeline: [{ at: "Just now", actor: "Document Center", action: `Uploaded ${file.name}.` }, ...client.timeline],
            }
          : client,
      ),
    );
    const formData = new FormData();
    formData.append("clientId", selectedClient.id);
    formData.append("category", "Identity");
    formData.append("file", file);

    const response = await fetch("/api/documents/upload", {
      method: "POST",
      body: formData,
    });

    if (response.ok) {
      const payload = (await response.json()) as { document?: DocumentItem };
      if (payload.document) {
        setClients((current) =>
          current.map((client) =>
            client.id === selectedClient.id
              ? {
                  ...client,
                  documents: [payload.document as DocumentItem, ...client.documents.filter((doc) => doc.name !== file.name)],
                }
              : client,
          ),
        );
      }
      notify("Document uploaded, stored, and logged");
    } else {
      notify("Document queued locally, but upload failed");
    }
  }

  async function updateDocumentStatus(clientId: string, document: DocumentItem, status: DocumentItem["status"]) {
    if (!canWrite) {
      notify("Viewer role cannot update documents");
      return;
    }

    setClients((current) =>
      current.map((client) =>
        client.id === clientId
          ? {
              ...client,
              documents: client.documents.map((item) =>
                (document.id && item.id === document.id) || item.name === document.name ? { ...item, status } : item,
              ),
              timeline: [{ at: "Just now", actor: "Document Center", action: `Updated ${document.name} to ${status}.` }, ...client.timeline],
            }
          : client,
      ),
    );

    const response = await fetch("/api/documents", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId,
        id: document.id,
        name: document.name,
        status,
      }),
    });

    notify(response.ok ? "Document status saved to Neon" : "Document status saved locally");
  }

  async function createManualTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canWrite || !taskDraft.clientId || !taskDraft.title.trim()) {
      if (!canWrite) notify("Viewer role cannot create tasks");
      return;
    }

    const clientForTask = clients.find((client) => client.id === taskDraft.clientId);
    if (!clientForTask) return;

    const optimisticTask: TaskItem = {
      title: taskDraft.title.trim(),
      due: taskDraft.dueAt ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(taskDraft.dueAt)) : "Today",
      priority: taskDraft.priority,
      status: "Open",
    };

    setClients((current) =>
      current.map((client) =>
        client.id === taskDraft.clientId
          ? {
              ...client,
              tasks: [optimisticTask, ...client.tasks],
              timeline: [{ at: "Just now", actor: "Task System", action: `Created task: ${optimisticTask.title}.` }, ...client.timeline],
            }
          : client,
      ),
    );
    setSelectedId(taskDraft.clientId);
    setShowTaskCreate(false);
    setTaskDraft((current) => ({ ...current, title: "", dueAt: "", priority: clientForTask.priority }));

    const response = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: taskDraft.clientId,
        title: optimisticTask.title,
        priority: optimisticTask.priority,
        dueAt: taskDraft.dueAt || undefined,
      }),
    });

    if (response.ok) {
      await refreshClients();
      notify("Task created and logged");
    } else {
      notify("Task created locally, database failed");
    }
  }

  async function createBulkFollowUpTasks(clientIds: string[]) {
    if (!canWrite) {
      notify("Viewer role cannot create bulk tasks");
      return;
    }

    const selectedClients = clients.filter((client) => clientIds.includes(client.id));
    for (const client of selectedClients) {
      await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: client.id,
          title: `Bulk follow-up: ${client.nextAction}`,
          priority: client.priority,
        }),
      });
    }

    await refreshClients();
    notify(`Created ${selectedClients.length} follow-up tasks`);
  }

  function toggleTask(clientId: string, taskTitle: string) {
    let nextStatus: TaskItem["status"] = "Done";

    setClients((current) =>
      current.map((client) =>
        client.id === clientId
          ? {
              ...client,
              tasks: client.tasks.map((task) =>
                task.title === taskTitle
                  ? {
                      ...task,
                      status: task.status === "Done" ? "Open" : "Done",
                    }
                  : task,
              ),
              timeline: [{ at: "Just now", actor: "Task System", action: `Updated task: ${taskTitle}.` }, ...client.timeline],
            }
          : client,
      ),
    );
    const client = clients.find((item) => item.id === clientId);
    const task = client?.tasks.find((item) => item.title === taskTitle);
    nextStatus = task?.status === "Done" ? "Open" : "Done";

    fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId, title: taskTitle, status: nextStatus }),
    }).catch(() => notify("Task saved locally; database is not connected yet"));
    notify("Task status updated");
  }

  function exportCsv() {
    const rows = [
      ["id", "name", "email", "phone", "stage", "priority", "product", "owner", "revenue"],
      ...filteredClients.map((client) => [
        client.id,
        client.name,
        client.email,
        client.phone,
        client.stage,
        client.priority,
        client.product,
        client.owner,
        String(client.revenue),
      ]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "etika-clients.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    notify("CSV exported");
  }

  const allDocuments = clients.flatMap((client) =>
    client.documents.map((document) => ({ ...document, clientId: client.id, client: client.name })),
  );
  const filteredDocuments = allDocuments.filter((document) => {
    const matchesCategory = documentCategoryFilter === "All" || document.category === documentCategoryFilter;
    const matchesStatus = documentStatusFilter === "All" || document.status === documentStatusFilter;
    const matchesSearch = !query.trim() || [document.name, document.client, document.category, document.status].join(" ").toLowerCase().includes(query.toLowerCase());
    return matchesCategory && matchesStatus && matchesSearch;
  });
  const allTasks = clients.flatMap((client) =>
    client.tasks.map((task) => ({ ...task, clientId: client.id, client: client.name, owner: client.owner })),
  );
  const filteredTasks = allTasks.filter((task) => {
    const matchesStatus = taskStatusFilter === "All" || task.status === taskStatusFilter;
    const matchesPriority = taskPriorityFilter === "All" || task.priority === taskPriorityFilter;
    const matchesSearch = !query.trim() || [task.title, task.client, task.owner, task.status, task.priority].join(" ").toLowerCase().includes(query.toLowerCase());
    return matchesStatus && matchesPriority && matchesSearch;
  });
  const visibleNotifications = notifications.filter((notification) => notificationFilter === "All" || !notification.read);
  const unreadNotifications = notifications.filter((notification) => !notification.read).length;
  const filteredTeam = team.filter((member) => teamFilter === "All" || member.role === teamFilter);
  const teamRoleCounts = team.reduce<Record<Role, number>>(
    (counts, member) => ({ ...counts, [member.role]: counts[member.role] + 1 }),
    { ADMIN: 0, MANAGER: 0, AGENT: 0, VIEWER: 0 },
  );
  const dashboardFilteredClients = clients.filter((client) => {
    const matchesOwner = dashboardOwnerFilter === "All" || client.owner === dashboardOwnerFilter;
    const matchesProduct = dashboardProductFilter === "All" || client.product === dashboardProductFilter;
    return matchesOwner && matchesProduct;
  });
  const dashboardOwners = ["All", ...Array.from(new Set(clients.map((client) => client.owner)))];
  const dashboardProducts: Array<Client["product"] | "All"> = ["All", "ACA", "Supplemental", "Immigration", "Bundle"];
  const filteredDashboardMetrics = useMemo(() => {
    if (dashboardOwnerFilter === "All" && dashboardProductFilter === "All") {
      return dashboard?.kpis ?? metrics;
    }

    const revenue = dashboardFilteredClients.reduce((sum, client) => sum + client.revenue, 0);
    const active = dashboardFilteredClients.filter((client) => client.stage === "Activo").length;
    const risks = dashboardFilteredClients.filter((client) => client.priority === "Alta").length;
    const pendingDocs = dashboardFilteredClients.flatMap((client) => client.documents).filter((doc) => doc.status !== "Verified").length;

    return [
      { label: "Filtered pipeline", value: currency(revenue), delta: `${dashboardFilteredClients.length} clients`, tone: "teal" as const },
      { label: "Filtered active", value: String(active), delta: "Selected view", tone: "blue" as const },
      { label: "Filtered risk", value: String(risks), delta: "Needs action", tone: "amber" as const },
      { label: "Filtered docs", value: String(pendingDocs), delta: "Open blockers", tone: "rose" as const },
    ];
  }, [dashboard?.kpis, dashboardFilteredClients, dashboardOwnerFilter, dashboardProductFilter, metrics]);
  const visibleMetrics = filteredDashboardMetrics;
  const pipelineTotal = dashboard?.pipeline.reduce((sum, item) => sum + item.revenue, 0) ?? 0;
  const commandActions: CommandAction[] = (() => {
    const navigation: CommandAction[] = [
      ["dashboard", "Open dashboard", "Dashboard", "View live KPIs, revenue, alerts, and activity.", "home kpi revenue metrics analytics"],
      ["pipeline", "Open pipeline", "Navigation", "Manage drag-and-drop CRM stages.", "crm kanban stages leads"],
      ["clients", "Open clients", "Navigation", "Open the client ledger and Client 360 workspace.", "contacts client 360 table"],
      ["documents", "Open documents", "Navigation", "Review uploaded files and verification status.", "files upload verification docs"],
      ["automations", "Open automations", "Navigation", "Run operational workflows and risk automation.", "workflow automation reminders"],
      ["ai", "Open AI Copilot", "Navigation", "Generate summaries, WhatsApp drafts, and risk guidance.", "ai copilot assistant"],
      ["team", "Open team admin", "Navigation", "Manage users, roles, capacity, and access boundaries.", "admin users roles permissions"],
    ].map(([view, label, group, description, keywords]) => ({
      id: `nav-${view}`,
      label,
      group,
      description,
      keywords,
      run: () => navigateTo(view as WorkspaceView),
    }));

    const operations: CommandAction[] = [
      {
        id: "create-client",
        label: "Create client",
        group: "Operations",
        description: "Open the new client intake modal.",
        keywords: "new lead aca quote intake",
        disabled: !canWrite,
        run: () => {
          setShowCommand(false);
          setShowCreate(true);
        },
      },
      {
        id: "create-task",
        label: "Open task creator",
        group: "Operations",
        description: selectedClient ? `Create and assign a task for ${selectedClient.name}.` : "Select a client first.",
        keywords: "task reminder follow up",
        disabled: !canWrite || !selectedClient,
        run: () => {
          if (selectedClient) {
            setTaskDraft((current) => ({ ...current, clientId: selectedClient.id, priority: selectedClient.priority }));
          }
          setShowCommand(false);
          setShowTaskCreate(true);
        },
      },
      {
        id: "export-clients",
        label: "Export visible clients",
        group: "Operations",
        description: "Download the current filtered client list as CSV.",
        keywords: "csv download table ledger",
        run: () => {
          setShowCommand(false);
          exportCsv();
        },
      },
      {
        id: "ai-risk",
        label: "Run AI risk scan",
        group: "AI Copilot",
        description: selectedClient ? `Analyze ${selectedClient.name} and suggest next actions.` : "Select a client first.",
        keywords: "risk scan summary intelligence",
        disabled: !canUseAi || !selectedClient,
        run: () => runAi("risk-scan"),
      },
      {
        id: "ai-whatsapp",
        label: "Generate WhatsApp follow-up",
        group: "AI Copilot",
        description: selectedClient ? `Draft bilingual follow-up for ${selectedClient.name}.` : "Select a client first.",
        keywords: "message whatsapp followup text",
        disabled: !canUseAi || !selectedClient,
        run: () => runAi("generate-whatsapp"),
      },
      {
        id: "automation-risk",
        label: "Run full automation risk scan",
        group: "Automations",
        description: "Evaluate clients and create tasks, reminders, notifications, and audit logs.",
        keywords: "workflow automation manager risk",
        disabled: !canRunAutomations,
        run: () => runAutomation("risk-scan"),
      },
      {
        id: "automation-aca",
        label: "Run ACA validation",
        group: "Automations",
        description: "Detect ACA blockers and create validation actions.",
        keywords: "aca documents validation marketplace",
        disabled: !canRunAutomations,
        run: () => runAutomation("aca-validation"),
      },
    ];

    const clientActions: CommandAction[] = clients.map((client) => ({
      id: `client-${client.id}`,
      label: `Open ${client.name}`,
      group: "Clients",
      description: `${client.product} - ${client.stage} - ${client.priority} priority`,
      keywords: `${client.name} ${client.email} ${client.phone} ${client.owner} ${client.product} ${client.immigrationStatus}`,
      run: () => openClient(client.id),
    }));

    return [...navigation, ...operations, ...clientActions];
  })();

  return (
    <AppShell activeView={activeView} onCommand={() => setShowCommand(true)} onNavigate={navigateTo}>
      <main className="mx-auto grid max-w-[1500px] gap-5 px-4 py-5 pb-24 lg:px-6">
        {activeView === "dashboard" ? (
          <>
        <section id="dashboard" className="grid gap-4 xl:grid-cols-[1fr_390px]">
          <div className="panel hero-panel overflow-hidden p-5 md:p-7">
            <div className="flex flex-col justify-between gap-6 lg:flex-row">
              <div className="max-w-3xl">
                <div className="mb-5 flex flex-wrap gap-2">
                  <StatusPill tone="teal">Functional CRM</StatusPill>
                  <StatusPill tone="amber">AI actions</StatusPill>
                  <StatusPill>Local persistence</StatusPill>
                </div>
                <h1 className="max-w-4xl text-4xl font-semibold leading-[1.02] text-white md:text-6xl">
                  Intelligent CRM for insurance, ACA, immigration, and agent operations.
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-7 text-[#D1D5DB] md:text-lg">
                  Create clients, move pipeline stages, upload documents, complete tasks, export operations,
                  and trigger AI follow-up guidance inside one command center.
                </p>
              </div>
              <div className="grid min-w-[260px] gap-3">
              <button className="primary-button h-12" disabled={!canWrite} onClick={() => setShowCreate(true)}>
                Create ACA quote
              </button>
              <button className="secondary-button h-12" disabled={!canUseAi} onClick={() => runAi("risk-scan")}>
                {isAiLoading ? "Scanning..." : "Run risk scan"}
              </button>
                <button className="secondary-button h-12" onClick={() => setShowCommand(true)}>
                  Open command center
                </button>
              </div>
            </div>
            <div className="mt-8 grid gap-4 lg:grid-cols-2">
              <TrendCard label="Revenue momentum" value="Live pipeline" values={revenueSeries} />
              <TrendCard label="Conversion lift" value="AI-assisted" values={conversionSeries} color="#EB6E25" />
            </div>
          </div>

          <aside className="panel p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">AI Copilot</p>
                <h2 className="text-xl font-semibold text-white">Operational intelligence</h2>
              </div>
              <StatusPill tone="teal">{isAiLoading ? "Thinking" : "Ready"}</StatusPill>
            </div>
            <div className="mt-5 rounded-[8px] border border-[#43B8BA]/25 bg-[#43B8BA]/10 p-4">
              <p className="text-sm leading-6 text-[#E5E7EB]">
                {aiResult?.result ?? "Select a client or run a risk scan to generate operational guidance."}
              </p>
            </div>
            {aiResult ? (
              <div className="mt-3 grid gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone={aiResult.riskLevel === "Alta" ? "amber" : "teal"}>{aiResult.riskLevel} risk</StatusPill>
                  <StatusPill>{aiResult.mode}</StatusPill>
                </div>
                <button className="quick-action" onClick={saveAiAsNote}>
                  Save AI note
                </button>
                <button className="quick-action" onClick={createAiTask}>
                  Create AI task
                </button>
                <button className="quick-action" onClick={queueAiWhatsApp}>
                  Queue WhatsApp + copy
                </button>
              </div>
            ) : null}
            <div className="mt-4 grid gap-2">
              {[
                "Generate WhatsApp follow-up",
                "Summarize client timeline",
                "Detect stalled renewals",
                "Draft ACA comparison email",
              ].map((action) => (
                <button key={action} className="quick-action" disabled={!canUseAi} onClick={() => runAi(action)}>
                  {action}
                </button>
              ))}
            </div>
            {selectedClient ? <ClientMiniProfile client={selectedClient} /> : null}
          </aside>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {visibleMetrics.map((metric) => (
            <article key={metric.label} className="panel p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#9CA3AF]">{metric.label}</p>
                <StatusPill tone={metric.tone}>{metric.delta}</StatusPill>
              </div>
              <strong className="mt-4 block text-3xl font-semibold text-[#F9FAFB]">{metric.value}</strong>
            </article>
          ))}
        </section>

        <section className="panel p-4">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <p className="eyebrow">Dashboard filters</p>
              <h2 className="text-xl font-semibold text-white">Executive view controls</h2>
            </div>
            <StatusPill tone="teal">{dashboardFilteredClients.length} clients</StatusPill>
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            <select className="field" value={dashboardOwnerFilter} onChange={(event) => setDashboardOwnerFilter(event.target.value)}>
              {dashboardOwners.map((owner) => (
                <option key={owner} value={owner}>{owner === "All" ? "All owners" : owner}</option>
              ))}
            </select>
            <select className="field" value={dashboardProductFilter} onChange={(event) => setDashboardProductFilter(event.target.value as Client["product"] | "All")}>
              {dashboardProducts.map((product) => (
                <option key={product} value={product}>{product === "All" ? "All products" : product}</option>
              ))}
            </select>
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_390px]">
          <div className="panel p-4">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div>
                <p className="eyebrow">Live analytics</p>
                <h2 className="text-xl font-semibold text-white">Pipeline revenue from Neon</h2>
              </div>
              <StatusPill tone="teal">{dashboard?.source ?? "local"} data</StatusPill>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {(dashboard?.pipeline ?? []).map((item) => {
                const width = pipelineTotal ? Math.max(8, Math.round((item.revenue / pipelineTotal) * 100)) : 8;
                return (
                  <article key={item.stage} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
                    <div className="flex items-center justify-between gap-3">
                      <strong className="text-sm text-white">{item.stage}</strong>
                      <span className="text-xs text-[#9CA3AF]">{item.count}</span>
                    </div>
                    <p className="mt-3 text-lg font-semibold text-[#43B8BA]">{currency(item.revenue)}</p>
                    <div className="mt-3 h-1.5 rounded-full bg-white/8">
                      <div className="h-full rounded-full bg-gradient-to-r from-[#43B8BA] to-[#EB6E25]" style={{ width: `${width}%` }} />
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="mt-5">
              <p className="eyebrow">Recent activity</p>
              <div className="grid gap-2 md:grid-cols-2">
                {(dashboard?.activity ?? []).slice(0, 6).map((activity) => (
                  <article key={activity.id} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
                    <div className="flex items-center justify-between gap-3">
                      <strong className="text-sm text-white">{activity.client}</strong>
                      <span className="text-xs text-[#9CA3AF]">{new Date(activity.at).toLocaleDateString()}</span>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-[#D1D5DB]">{activity.actor}: {activity.action}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
          <aside className="panel p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Notifications</p>
                <h2 className="text-xl font-semibold text-white">Automation alerts</h2>
                <p className="mt-1 text-xs text-[#9CA3AF]">{unreadNotifications} unread alerts</p>
              </div>
              <button className="icon-button" onClick={() => void refreshNotifications()}>Refresh</button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {(["Unread", "All"] as const).map((filter) => (
                <button
                  key={filter}
                  className={`secondary-button h-10 ${notificationFilter === filter ? "border-[#43B8BA]/45 bg-[#43B8BA]/10 text-[#7EE3E4]" : ""}`}
                  onClick={() => setNotificationFilter(filter)}
                >
                  {filter}
                </button>
              ))}
            </div>
            <button className="secondary-button mt-3 h-10 w-full" disabled={!unreadNotifications} onClick={markAllNotificationsRead}>
              Mark all read
            </button>
            <div className="mt-4 space-y-3">
              {visibleNotifications.length === 0 ? (
                <p className="rounded-[8px] border border-dashed border-white/10 p-3 text-xs text-[#6B7280]">
                  No notifications match this view.
                </p>
              ) : (
                visibleNotifications.slice(0, 6).map((notification) => (
                  <article key={notification.id} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
                    <div className="flex items-start justify-between gap-3">
                      <strong className="text-sm text-white">{notification.title}</strong>
                      <StatusPill tone={notification.read ? "neutral" : "amber"}>{notification.read ? "Read" : notification.role}</StatusPill>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-[#D1D5DB]">{notification.body}</p>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <p className="text-[11px] text-[#9CA3AF]">{notification.user}</p>
                      <button className="text-xs font-semibold text-[#43B8BA]" onClick={() => markNotification(notification.id, !notification.read)}>
                        {notification.read ? "Reopen" : "Mark read"}
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </aside>
        </section>
          </>
        ) : null}

        {activeView === "pipeline" ? (
        <section id="pipeline">
          <div className="mb-4 flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <p className="eyebrow">CRM Pipeline</p>
              <h2 className="section-title">Drag clients across real operating stages</h2>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                className="field min-w-[240px]"
                placeholder="Search client, phone, product..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <select
                className="field"
                value={stageFilter}
                onChange={(event) => setStageFilter(event.target.value as PipelineStage | "All")}
              >
                <option value="All">All stages</option>
                {pipelineStages.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
              <button className="primary-button" disabled={!canWrite} onClick={() => setShowCreate(true)}>
                New client
              </button>
            </div>
          </div>
          <div className="kanban-board">
            {pipelineStages.map((stage) => {
              const stageClients = filteredClients.filter((client) => client.stage === stage);
              return (
                <div
                  key={stage}
                  className="kanban-column"
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    const clientId = event.dataTransfer.getData("client-id");
                    if (clientId) {
                      moveClient(clientId, stage);
                    }
                  }}
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">{stage}</h3>
                    <span className="rounded-full bg-white/8 px-2 py-0.5 text-xs text-[#9CA3AF]">
                      {stageClients.length}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {stageClients.length === 0 ? (
                      <div className="rounded-[8px] border border-dashed border-white/10 p-4 text-xs text-[#6B7280]">
                        Drop client here
                      </div>
                    ) : (
                      stageClients.map((client) => (
                        <article
                          key={client.id}
                          className="client-card cursor-grab active:cursor-grabbing"
                          draggable={canWrite}
                          onDragStart={(event) => event.dataTransfer.setData("client-id", client.id)}
                          onClick={() => setSelectedId(client.id)}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="font-semibold text-white">{client.name}</h4>
                              <p className="mt-1 text-xs text-[#9CA3AF]">
                                {client.product} - {client.immigrationStatus}
                              </p>
                            </div>
                            <StatusPill tone={client.priority === "Alta" ? "amber" : "neutral"}>
                              {client.priority}
                            </StatusPill>
                          </div>
                          <p className="mt-3 text-xs leading-5 text-[#D1D5DB]">{client.nextAction}</p>
                          <div className="mt-3 flex items-center justify-between text-xs">
                            <span className="text-[#9CA3AF]">{client.owner}</span>
                            <strong className="text-[#43B8BA]">{currency(client.revenue)}</strong>
                          </div>
                          <div className="mt-3 h-1.5 rounded-full bg-white/8">
                            <div className="h-full rounded-full bg-[#43B8BA]" style={{ width: `${client.probability}%` }} />
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        ) : null}

        {activeView === "clients" ? (
          <section id="clients" className="grid gap-4">
            <div className="grid gap-4 xl:grid-cols-[1fr_390px]">
              <ClientLedger
                clients={filteredClients}
                selectedId={selectedId}
                onBulkFollowUp={createBulkFollowUpTasks}
                onExport={exportCsv}
                onSelect={setSelectedId}
              />
              {selectedClient ? (
                <ClientDetail
                  client={selectedClient}
                  noteDraft={noteDraft}
                  onAi={runAi}
                  canWrite={canWrite}
                  onEdit={openEditClient}
                  onNoteChange={setNoteDraft}
                  onNoteSubmit={addInternalNote}
                  onUpload={addDocument}
                  onTaskToggle={toggleTask}
                />
              ) : null}
            </div>
            <TaskBoard
              canWrite={canWrite}
              clients={clients}
              filteredTasks={filteredTasks}
              priorityFilter={taskPriorityFilter}
              selectedClientId={selectedId}
              setPriorityFilter={setTaskPriorityFilter}
              setStatusFilter={setTaskStatusFilter}
              setTaskDraft={setTaskDraft}
              statusFilter={taskStatusFilter}
              onCreate={() => setShowTaskCreate(true)}
              onOpenClient={openClient}
              onTaskToggle={toggleTask}
            />
          </section>
        ) : null}

        {activeView === "documents" ? (
        <section id="documents" className="panel p-4">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <p className="eyebrow">Document Center</p>
              <h2 className="text-xl font-semibold text-white">Verification queue</h2>
              <p className="mt-1 text-xs text-[#9CA3AF]">{filteredDocuments.length} visible documents across active client files</p>
            </div>
            <label className="primary-button cursor-pointer">
              Upload file
              <input disabled={!canWrite} className="hidden" type="file" onChange={(event) => event.target.files?.[0] && addDocument(event.target.files[0])} />
            </label>
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-3">
            <input
              className="field"
              placeholder="Search documents or clients..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <select className="field" value={documentCategoryFilter} onChange={(event) => setDocumentCategoryFilter(event.target.value as DocumentItem["category"] | "All")}>
              {documentCategories.map((category) => (
                <option key={category} value={category}>{category === "All" ? "All categories" : category}</option>
              ))}
            </select>
            <select className="field" value={documentStatusFilter} onChange={(event) => setDocumentStatusFilter(event.target.value as DocumentItem["status"] | "All")}>
              {documentStatuses.map((status) => (
                <option key={status} value={status}>{status === "All" ? "All statuses" : status}</option>
              ))}
            </select>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {filteredDocuments.length === 0 ? (
              <EmptyMicrocopy>No documents match the current filters.</EmptyMicrocopy>
            ) : (
              filteredDocuments.map((document, index) => (
                <DocumentCard
                  key={`${document.clientId}-${document.name}-${index}`}
                  canWrite={canWrite}
                  document={document}
                  onOpenClient={openClient}
                  onStatusChange={updateDocumentStatus}
                />
              ))
            )}
          </div>
        </section>
        ) : null}

        {activeView === "automations" ? (
          <>
        <section id="automations" className="grid gap-4 lg:grid-cols-3 xl:grid-cols-4">
          <AutomationCard
            title="WhatsApp follow-up"
            body="Queues bilingual outreach reminders, logs activity, and assigns response tasks for high-risk clients."
            isRunning={runningAutomation === "whatsapp-follow-up"}
            canRun={canRunAutomations}
            onRun={() => runAutomation("whatsapp-follow-up")}
          />
          <AutomationCard
            title="ACA validation"
            body="Flags missing proof, consent, immigration status, and enrollment blockers before deadlines."
            isRunning={runningAutomation === "aca-validation"}
            canRun={canRunAutomations}
            onRun={() => runAutomation("aca-validation")}
          />
          <AutomationCard
            title="Renewal recovery"
            body="Creates renewal recovery tasks and notifications for active or renewal-candidate clients."
            isRunning={runningAutomation === "renewal-recovery"}
            canRun={canRunAutomations}
            onRun={() => runAutomation("renewal-recovery")}
          />
          <AutomationCard
            title="Payment reminder"
            body="Detects payment risk signals, creates recovery tasks, reminders, and owner notifications."
            isRunning={runningAutomation === "payment-reminder"}
            canRun={canRunAutomations}
            onRun={() => runAutomation("payment-reminder")}
          />
          <AutomationCard
            title="Immigration deadline"
            body="Flags immigration cases that need deadline, receipt, document, and next-step review."
            isRunning={runningAutomation === "immigration-deadline"}
            canRun={canRunAutomations}
            onRun={() => runAutomation("immigration-deadline")}
          />
          <AutomationCard
            title="Dormant lead recovery"
            body="Finds stalled leads and creates reactivation tasks with urgency and next-step CTA."
            isRunning={runningAutomation === "dormant-lead-recovery"}
            canRun={canRunAutomations}
            onRun={() => runAutomation("dormant-lead-recovery")}
          />
          <AutomationCard
            title="Policy activation"
            body="Creates post-sale activation checklist tasks for active clients."
            isRunning={runningAutomation === "policy-activation-checklist"}
            canRun={canRunAutomations}
            onRun={() => runAutomation("policy-activation-checklist")}
          />
        </section>
        {automationResult ? (
          <section className="panel p-4">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div>
                <p className="eyebrow">Automation run</p>
                <h2 className="text-xl font-semibold text-white">
                  {automationResult.type} evaluated {automationResult.evaluatedClients} clients
                </h2>
              </div>
              <button className="secondary-button" disabled={!canRunAutomations} onClick={() => runAutomation("risk-scan")}>
                Run full risk scan
              </button>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {automationResult.actions.length === 0 ? (
                <div className="rounded-[8px] border border-dashed border-white/10 p-4 text-sm text-[#9CA3AF]">
                  No matching automation actions found.
                </div>
              ) : (
                automationResult.actions.map((action, index) => (
                  <article key={`${action.clientId}-${action.action}-${index}`} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
                    <div className="flex items-start justify-between gap-3">
                      <strong className="text-sm text-white">{action.clientName}</strong>
                      <StatusPill tone="teal">Logged</StatusPill>
                    </div>
                    <p className="mt-2 text-sm text-[#D1D5DB]">{action.action}</p>
                    <p className="mt-2 text-xs leading-5 text-[#9CA3AF]">{action.detail}</p>
                  </article>
                ))
              )}
            </div>
          </section>
        ) : null}
          </>
        ) : null}

        {activeView === "ai" ? (
          <section id="ai" className="grid gap-4 xl:grid-cols-[1fr_390px]">
            <div className="panel hero-panel p-5 md:p-7">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                <div>
                  <p className="eyebrow">AI Copilot</p>
                  <h1 className="max-w-3xl text-3xl font-semibold leading-tight text-white md:text-5xl">
                    Operational intelligence connected to real client records.
                  </h1>
                  <p className="mt-4 max-w-2xl text-sm leading-6 text-[#D1D5DB] md:text-base">
                    Generate summaries, risk guidance, WhatsApp follow-ups, emails, tasks, and internal notes from the selected Client 360 profile.
                  </p>
                </div>
                <StatusPill tone={isAiLoading ? "amber" : "teal"}>{isAiLoading ? "Thinking" : "Ready"}</StatusPill>
              </div>
              <div className="mt-6 rounded-[8px] border border-[#43B8BA]/25 bg-[#43B8BA]/10 p-4">
                <p className="text-sm leading-6 text-[#E5E7EB]">
                  {aiResult?.result ?? "Choose an AI action below. The copilot uses the selected client, tasks, documents, activity, and risk profile."}
                </p>
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {[
                  ["Summarize client", "summarize-client"],
                  ["Summarize timeline", "summarize-timeline"],
                  ["Detect missing documents", "missing-documents"],
                  ["Generate WhatsApp follow-up", "generate-whatsapp"],
                  ["Draft ACA comparison email", "draft-aca-email"],
                  ["Analyze commercial opportunity", "commercial-analysis"],
                ].map(([label, intent]) => (
                  <button key={intent} className="quick-action" disabled={!canUseAi || isAiLoading} onClick={() => runAi(intent)}>
                    {isAiLoading ? "Working..." : label}
                  </button>
                ))}
              </div>
              {aiResult ? (
                <div className="mt-5 grid gap-4">
                  <div className="grid gap-3 md:grid-cols-3">
                    <button className="secondary-button h-11" disabled={!canWrite} onClick={saveAiAsNote}>
                      Save note
                    </button>
                    <button className="secondary-button h-11" disabled={!canWrite} onClick={createAiTask}>
                      Create task
                    </button>
                    <button className="secondary-button h-11" disabled={!canWrite} onClick={queueAiWhatsApp}>
                      Queue WhatsApp
                    </button>
                  </div>
                  <div className="grid gap-3 lg:grid-cols-2">
                    <AiDraftCard title="WhatsApp preview" body={aiResult.whatsapp} action="Copy WhatsApp" onAction={copyAiWhatsApp} />
                    <AiDraftCard
                      title={aiResult.email.subject}
                      body={aiResult.email.body}
                      action="Copy email"
                      onAction={copyAiEmail}
                    />
                  </div>
                </div>
              ) : null}
            </div>
            {selectedClient ? (
              <ClientDetail
                client={selectedClient}
                noteDraft={noteDraft}
                onAi={runAi}
                canWrite={canWrite}
                onEdit={openEditClient}
                onNoteChange={setNoteDraft}
                onNoteSubmit={addInternalNote}
                onUpload={addDocument}
                onTaskToggle={toggleTask}
              />
            ) : null}
            <WhatsAppCenterPanel data={whatsAppCenter} onRefresh={refreshWhatsAppCenter} />
            <AiHistoryPanel history={aiHistory} onRestore={setAiResult} />
          </section>
        ) : null}

        {activeView === "team" ? (
          <TeamAdminPanel
            canManageTeam={canManageTeam}
            canViewTeam={canViewTeam}
            currentUserId={user?.id}
            filter={teamFilter}
            members={filteredTeam}
            roleCounts={teamRoleCounts}
            savingRoleId={savingRoleId}
            setFilter={setTeamFilter}
            onRefresh={refreshTeam}
            onRoleChange={updateTeamRole}
          />
        ) : null}
      </main>

      {showCreate ? (
        <CreateClientModal draft={draft} setDraft={setDraft} onClose={() => setShowCreate(false)} onSubmit={createClient} />
      ) : null}

      {showEdit && editDraft ? (
        <EditClientModal
          draft={editDraft}
          setDraft={setEditDraft}
          onClose={() => setShowEdit(false)}
          onSubmit={updateClient}
        />
      ) : null}

      {showTaskCreate ? (
        <CreateTaskModal
          clients={clients}
          draft={taskDraft}
          setDraft={setTaskDraft}
          onClose={() => setShowTaskCreate(false)}
          onSubmit={createManualTask}
        />
      ) : null}

      {showCommand ? (
        <CommandPalette
          onClose={() => setShowCommand(false)}
          actions={commandActions}
        />
      ) : null}

      <div className="fixed right-4 top-20 z-50 grid gap-2">
        {toasts.map((toast) => (
          <div key={toast.id} className="rounded-[8px] border border-[#43B8BA]/30 bg-[#111827]/95 px-4 py-3 text-sm text-white shadow-2xl">
            {toast.message}
          </div>
        ))}
      </div>
    </AppShell>
  );
}

function TrendCard({ label, value, values, color }: { label: string; value: string; values: number[]; color?: string }) {
  return (
    <div className="rounded-[8px] border border-white/10 bg-[#070B14]/70 p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-[#9CA3AF]">{label}</span>
        <strong className="text-sm text-[#43B8BA]">{value}</strong>
      </div>
      <Sparkline values={values} color={color} />
    </div>
  );
}

function ClientMiniProfile({ client }: { client: Client }) {
  return (
    <div className="mt-5 rounded-[8px] border border-white/10 bg-white/[0.04] p-3">
      <div className="flex items-center justify-between gap-3">
        <strong className="text-sm text-white">{client.name}</strong>
        <StatusPill tone={client.priority === "Alta" ? "amber" : "neutral"}>{client.stage}</StatusPill>
      </div>
      <p className="mt-2 text-xs leading-5 text-[#9CA3AF]">{client.risk}</p>
    </div>
  );
}

function ClientLedger({
  clients,
  onBulkFollowUp,
  selectedId,
  onSelect,
  onExport,
}: {
  clients: Client[];
  onBulkFollowUp: (ids: string[]) => void;
  selectedId: string;
  onSelect: (id: string) => void;
  onExport: () => void;
}) {
  const [sortKey, setSortKey] = useState<"name" | "stage" | "owner" | "revenue" | "priority">("revenue");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const selectedClient = clients.find((client) => client.id === selectedId);
  const pageSize = 6;
  const sortedClients = [...clients].sort((first, second) => {
    const a = sortKey === "revenue" ? first.revenue : String(first[sortKey]).toLowerCase();
    const b = sortKey === "revenue" ? second.revenue : String(second[sortKey]).toLowerCase();
    const result = a > b ? 1 : a < b ? -1 : 0;
    return sortDirection === "asc" ? result : -result;
  });
  const totalPages = Math.max(1, Math.ceil(sortedClients.length / pageSize));
  const visibleClients = sortedClients.slice((page - 1) * pageSize, page * pageSize);

  function changeSort(nextKey: typeof sortKey) {
    if (sortKey === nextKey) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(nextKey);
      setSortDirection(nextKey === "revenue" ? "desc" : "asc");
    }
    setPage(1);
  }

  function toggleRow(id: string) {
    setSelectedRows((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  return (
    <section className="panel overflow-hidden p-0">
      <div className="flex flex-col justify-between gap-3 border-b border-white/10 p-4 md:flex-row md:items-center">
        <div>
          <p className="eyebrow">Enterprise table</p>
          <h2 className="text-xl font-semibold text-white">Client operations ledger</h2>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            {clients.length} visible records{selectedClient ? ` - selected ${selectedClient.name}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select className="field h-10 min-h-10" value={sortKey} onChange={(event) => changeSort(event.target.value as typeof sortKey)}>
            <option value="revenue">Sort by revenue</option>
            <option value="name">Sort by name</option>
            <option value="stage">Sort by stage</option>
            <option value="owner">Sort by owner</option>
            <option value="priority">Sort by priority</option>
          </select>
          <button className="icon-button" disabled={!selectedRows.length} onClick={() => onBulkFollowUp(selectedRows)}>
            Bulk follow-up
          </button>
          <button className="icon-button" onClick={onExport}>
            Export CSV
          </button>
        </div>
      </div>
      <div className="grid gap-3 p-3 lg:hidden">
        {clients.length === 0 ? (
          <EmptyMicrocopy>No clients match the current search and filters.</EmptyMicrocopy>
        ) : (
          visibleClients.map((client) => (
            <button
              key={client.id}
              className={`w-full rounded-[8px] border p-4 text-left transition ${
                client.id === selectedId
                  ? "border-[#43B8BA]/45 bg-[#43B8BA]/10"
                  : "border-white/10 bg-white/[0.035] hover:border-[#43B8BA]/35"
              }`}
              onClick={() => onSelect(client.id)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <strong className="block truncate text-sm text-white">{client.name}</strong>
                  <span className="mt-1 block truncate text-xs text-[#9CA3AF]">{client.email}</span>
                </div>
                <StatusPill tone={client.priority === "Alta" ? "amber" : "neutral"}>{client.priority}</StatusPill>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="uppercase tracking-[0.14em] text-[#6B7280]">Stage</p>
                  <p className="mt-1 font-medium text-[#D1D5DB]">{client.stage}</p>
                </div>
                <div>
                  <p className="uppercase tracking-[0.14em] text-[#6B7280]">Revenue</p>
                  <p className="mt-1 font-semibold text-[#43B8BA]">{currency(client.revenue)}</p>
                </div>
                <div>
                  <p className="uppercase tracking-[0.14em] text-[#6B7280]">Owner</p>
                  <p className="mt-1 font-medium text-[#D1D5DB]">{client.owner}</p>
                </div>
                <div>
                  <p className="uppercase tracking-[0.14em] text-[#6B7280]">Product</p>
                  <p className="mt-1 font-medium text-[#D1D5DB]">{client.product}</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-5 text-[#D1D5DB]">{client.nextAction}</p>
            </button>
          ))
        )}
      </div>
      <div className="hidden lg:block">
        <table className="w-full table-fixed border-collapse text-left">
          <thead className="sticky top-0 bg-[#111827] text-[11px] uppercase tracking-[0.16em] text-[#9CA3AF]">
            <tr>
              <th className="w-10 border-b border-white/10 px-4 py-3 font-medium">
                <input
                  aria-label="Select visible clients"
                  checked={visibleClients.length > 0 && visibleClients.every((client) => selectedRows.includes(client.id))}
                  type="checkbox"
                  onChange={(event) => {
                    const ids = visibleClients.map((client) => client.id);
                    setSelectedRows((current) =>
                      event.target.checked ? Array.from(new Set([...current, ...ids])) : current.filter((id) => !ids.includes(id)),
                    );
                  }}
                />
              </th>
              {[
                ["Client", "name"],
                ["Stage", "stage"],
                ["Owner", "owner"],
                ["Product", "product"],
                ["Next action", "nextAction"],
                ["Revenue", "revenue"],
                ["Priority", "priority"],
              ].map(([head, key]) => (
                <th
                  key={head}
                  className={`border-b border-white/10 px-4 py-3 font-medium ${
                    head === "Next action" ? "w-[26%]" : ""
                  }`}
                >
                  {["name", "stage", "owner", "revenue", "priority"].includes(key) ? (
                    <button className="uppercase tracking-[0.16em]" onClick={() => changeSort(key as typeof sortKey)}>
                      {head}{sortKey === key ? ` ${sortDirection === "asc" ? "↑" : "↓"}` : ""}
                    </button>
                  ) : (
                    head
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/8">
            {clients.length === 0 ? (
              <tr>
                <td className="px-4 py-10 text-center text-sm text-[#9CA3AF]" colSpan={8}>
                  No clients match the current search and filters.
                </td>
              </tr>
            ) : (
              visibleClients.map((client) => (
                <tr
                  key={client.id}
                  className={`cursor-pointer transition hover:bg-white/[0.035] ${
                    client.id === selectedId ? "bg-[#43B8BA]/10 ring-1 ring-inset ring-[#43B8BA]/25" : ""
                  }`}
                  onClick={() => onSelect(client.id)}
                >
                  <td className="px-4 py-4" onClick={(event) => event.stopPropagation()}>
                    <input checked={selectedRows.includes(client.id)} type="checkbox" onChange={() => toggleRow(client.id)} />
                  </td>
                  <td className="px-4 py-4">
                    <strong className="block truncate text-sm text-white">{client.name}</strong>
                    <span className="block truncate text-xs text-[#9CA3AF]">{client.email}</span>
                  </td>
                  <td className="px-4 py-4 text-sm text-[#D1D5DB]">{client.stage}</td>
                  <td className="px-4 py-4 text-sm text-[#D1D5DB]">{client.owner}</td>
                  <td className="px-4 py-4">
                    <StatusPill>{client.product}</StatusPill>
                  </td>
                  <td className="px-4 py-4 text-sm leading-5 text-[#D1D5DB]">{client.nextAction}</td>
                  <td className="px-4 py-4 text-sm font-semibold text-[#43B8BA]">{currency(client.revenue)}</td>
                  <td className="px-4 py-4">
                    <StatusPill tone={client.priority === "Alta" ? "amber" : "neutral"}>{client.priority}</StatusPill>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-white/10 p-3 text-xs text-[#9CA3AF]">
        <span>
          Page {page} of {totalPages} - {selectedRows.length} selected
        </span>
        <div className="flex gap-2">
          <button className="secondary-button h-9" disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>
            Previous
          </button>
          <button className="secondary-button h-9" disabled={page === totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>
            Next
          </button>
        </div>
      </div>
    </section>
  );
}

function ClientDetail({
  client,
  canWrite,
  noteDraft,
  onAi,
  onEdit,
  onNoteChange,
  onNoteSubmit,
  onUpload,
  onTaskToggle,
}: {
  client: Client;
  canWrite: boolean;
  noteDraft: string;
  onAi: (intent: string, clientId?: string) => void;
  onEdit: (client: Client) => void;
  onNoteChange: (value: string) => void;
  onNoteSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onUpload: (file: File) => void;
  onTaskToggle: (clientId: string, taskTitle: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<"overview" | "notes" | "tasks" | "documents" | "activity">("overview");
  const pendingDocs = client.documents.filter((document) => document.status !== "Verified").length;
  const openTasks = client.tasks.filter((task) => task.status !== "Done").length;

  return (
    <aside className="panel p-4">
      <p className="eyebrow">Client 360</p>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">{client.name}</h2>
          <p className="mt-1 text-sm text-[#9CA3AF]">{client.phone}</p>
        </div>
        <StatusPill tone={client.priority === "Alta" ? "amber" : "teal"}>{client.priority}</StatusPill>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#9CA3AF]">Revenue</p>
          <p className="mt-2 text-sm font-semibold text-[#43B8BA]">{currency(client.revenue)}</p>
        </div>
        <div className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#9CA3AF]">Tasks</p>
          <p className="mt-2 text-sm font-semibold text-white">{openTasks} open</p>
        </div>
        <div className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#9CA3AF]">Docs</p>
          <p className="mt-2 text-sm font-semibold text-white">{pendingDocs} pending</p>
        </div>
      </div>
      <div className="mt-4 grid gap-2">
        <button className="quick-action" disabled={!canWrite} onClick={() => onEdit(client)}>
          Edit client profile
        </button>
        <button className="quick-action" onClick={() => onAi("summarize-client", client.id)}>
          Summarize client
        </button>
        <button className="quick-action" onClick={() => onAi("generate-whatsapp", client.id)}>
          Generate WhatsApp
        </button>
        <label className={canWrite ? "quick-action cursor-pointer" : "quick-action cursor-not-allowed opacity-50"}>
          Upload document
          <input disabled={!canWrite} className="hidden" type="file" onChange={(event) => event.target.files?.[0] && onUpload(event.target.files[0])} />
        </label>
      </div>
      <div className="mt-5 rounded-[8px] border border-white/10 bg-white/[0.025] p-1">
        {[
          ["overview", "Overview"],
          ["notes", "Notes"],
          ["tasks", "Tasks"],
          ["documents", "Docs"],
          ["activity", "Activity"],
        ].map(([id, label]) => (
          <button
            key={id}
            className={`rounded-[7px] px-2.5 py-2 text-xs font-semibold transition ${
              activeTab === id ? "bg-[#43B8BA]/15 text-[#7EE3E4]" : "text-[#9CA3AF] hover:bg-white/6 hover:text-white"
            }`}
            onClick={() => setActiveTab(id as typeof activeTab)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-4">
        {activeTab === "overview" ? (
          <div className="space-y-3">
            <InfoRow label="Product" value={`${client.product} - ${client.policyStatus}`} />
            <InfoRow label="Immigration" value={client.immigrationStatus} />
            <InfoRow label="Stage" value={client.stage} />
            <InfoRow label="Next action" value={client.nextAction} />
            <InfoRow label="Risk" value={client.risk} />
          </div>
        ) : null}
        {activeTab === "notes" ? (
          <div>
            <form className="grid gap-2" onSubmit={onNoteSubmit}>
              <textarea
                className="field min-h-24 resize-none"
                placeholder="Add private note, context, objection, or next conversation detail..."
                value={noteDraft}
                onChange={(event) => onNoteChange(event.target.value)}
              />
              <button className="secondary-button h-10" disabled={!canWrite} type="submit">
                Add note
              </button>
            </form>
            <div className="mt-3 space-y-2">
              {client.notes.length === 0 ? (
                <EmptyMicrocopy>No private notes yet.</EmptyMicrocopy>
              ) : (
                client.notes.slice(0, 5).map((note, index) => (
                  <article key={`${note.id ?? note.body}-${index}`} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
                    <p className="text-xs leading-5 text-[#D1D5DB]">{note.body}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#9CA3AF]">{note.at}</span>
                      <span className="text-[11px] text-[#43B8BA]">{note.tags.join(", ")}</span>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        ) : null}
        {activeTab === "tasks" ? (
          <div className="space-y-2">
            {client.tasks.length === 0 ? (
              <EmptyMicrocopy>No tasks assigned.</EmptyMicrocopy>
            ) : (
              client.tasks.map((task) => (
                <button
                  key={task.title}
                  className="w-full rounded-[8px] border border-white/10 bg-white/[0.035] p-3 text-left"
                  onClick={() => onTaskToggle(client.id, task.title)}
                  disabled={!canWrite}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm text-white">{task.title}</strong>
                    <StatusPill tone={task.status === "Done" ? "teal" : "neutral"}>{task.status}</StatusPill>
                  </div>
                  <p className="mt-1 text-xs text-[#9CA3AF]">Due {task.due}</p>
                </button>
              ))
            )}
          </div>
        ) : null}
        {activeTab === "documents" ? (
          <div className="space-y-2">
            {client.documents.length === 0 ? (
              <EmptyMicrocopy>No documents uploaded.</EmptyMicrocopy>
            ) : (
              client.documents.map((document) => (
                <article key={`${document.id ?? document.name}`} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <strong className="text-sm text-white">{document.name}</strong>
                      <p className="mt-1 text-xs text-[#9CA3AF]">{document.category}</p>
                    </div>
                    <StatusPill tone={document.status === "Verified" ? "teal" : document.status === "Missing" ? "amber" : "neutral"}>
                      {document.status}
                    </StatusPill>
                  </div>
                  {document.url ? (
                    <a className="mt-3 inline-flex text-xs font-semibold text-[#43B8BA]" href={document.url} target="_blank" rel="noreferrer">
                      Open document
                    </a>
                  ) : null}
                </article>
              ))
            )}
          </div>
        ) : null}
        {activeTab === "activity" ? (
          <div className="space-y-2">
            {client.timeline.length === 0 ? (
              <EmptyMicrocopy>No activity recorded.</EmptyMicrocopy>
            ) : (
              client.timeline.slice(0, 8).map((event, index) => (
                <article key={`${event.at}-${event.action}-${index}`} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#43B8BA]">{event.actor}</span>
                    <span className="text-xs text-[#9CA3AF]">{event.at}</span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#D1D5DB]">{event.action}</p>
                </article>
              ))
            )}
          </div>
        ) : null}
      </div>
    </aside>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
      <p className="text-[11px] uppercase tracking-[0.14em] text-[#9CA3AF]">{label}</p>
      <p className="mt-2 text-sm leading-5 text-[#F9FAFB]">{value}</p>
    </div>
  );
}

function EmptyMicrocopy({ children }: { children: React.ReactNode }) {
  return <p className="rounded-[8px] border border-dashed border-white/10 p-3 text-xs text-[#6B7280]">{children}</p>;
}

function AiDraftCard({
  action,
  body,
  onAction,
  title,
}: {
  action: string;
  body: string;
  onAction: () => void;
  title: string;
}) {
  return (
    <article className="rounded-[8px] border border-white/10 bg-white/[0.035] p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <button className="text-xs font-semibold text-[#43B8BA]" onClick={onAction}>
          {action}
        </button>
      </div>
      <p className="mt-3 whitespace-pre-wrap text-xs leading-5 text-[#D1D5DB]">{body}</p>
    </article>
  );
}

function AiHistoryPanel({ history, onRestore }: { history: AiCopilotResult[]; onRestore: (result: AiCopilotResult) => void }) {
  return (
    <aside className="panel p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="eyebrow">AI History</p>
          <h2 className="text-xl font-semibold text-white">Recent copilot runs</h2>
        </div>
        <StatusPill>{history.length}</StatusPill>
      </div>
      <div className="mt-4 space-y-2">
        {history.length === 0 ? (
          <EmptyMicrocopy>No AI runs in this session yet.</EmptyMicrocopy>
        ) : (
          history.map((item) => (
            <button
              key={item.generatedAt ?? item.result}
              className="w-full rounded-[8px] border border-white/10 bg-white/[0.035] p-3 text-left transition hover:border-[#43B8BA]/35"
              onClick={() => onRestore(item)}
            >
              <div className="flex items-center justify-between gap-3">
                <strong className="text-sm text-white">{item.clientName ?? "Client insight"}</strong>
                <StatusPill tone={item.riskLevel === "Alta" ? "amber" : "teal"}>{item.riskLevel}</StatusPill>
              </div>
              <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#9CA3AF]">{item.intent ?? "AI guidance"}</p>
            </button>
          ))
        )}
      </div>
    </aside>
  );
}

function WhatsAppCenterPanel({ data, onRefresh }: { data: WhatsAppCenterData | null; onRefresh: () => void }) {
  return (
    <aside className="panel p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="eyebrow">WhatsApp Center</p>
          <h2 className="text-xl font-semibold text-white">Twilio-ready queue</h2>
        </div>
        <button className="icon-button" onClick={onRefresh}>Refresh</button>
      </div>
      <div className="mt-4 rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs uppercase tracking-[0.14em] text-[#9CA3AF]">Provider</span>
          <StatusPill tone={data?.provider.configured ? "teal" : "amber"}>
            {data?.provider.status ?? "checking"}
          </StatusPill>
        </div>
        <p className="mt-2 text-xs leading-5 text-[#D1D5DB]">
          {data?.provider.configured
            ? `Twilio is configured from ${data.provider.from}.`
            : "Twilio is not configured. Messages are queued locally and audited honestly."}
        </p>
      </div>
      <div className="mt-4">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B7280]">Templates</p>
        <div className="flex flex-wrap gap-2">
          {(data?.templates ?? []).map((template) => (
            <StatusPill key={template.id}>{template.label}</StatusPill>
          ))}
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B7280]">Queue history</p>
        {(data?.history ?? []).length === 0 ? (
          <EmptyMicrocopy>No WhatsApp queue events yet.</EmptyMicrocopy>
        ) : (
          data?.history.slice(0, 5).map((event) => (
            <article key={event.id} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
              <div className="flex items-center justify-between gap-3">
                <strong className="text-sm text-white">{event.client}</strong>
                <span className="text-[11px] text-[#9CA3AF]">{new Date(event.at).toLocaleDateString()}</span>
              </div>
              <p className="mt-2 text-xs leading-5 text-[#D1D5DB]">{event.action}</p>
            </article>
          ))
        )}
      </div>
    </aside>
  );
}

function TeamAdminPanel({
  canManageTeam,
  canViewTeam,
  currentUserId,
  filter,
  members,
  onRefresh,
  onRoleChange,
  roleCounts,
  savingRoleId,
  setFilter,
}: {
  canManageTeam: boolean;
  canViewTeam: boolean;
  currentUserId?: string;
  filter: Role | "All";
  members: TeamMember[];
  onRefresh: () => void;
  onRoleChange: (memberId: string, role: Role) => void;
  roleCounts: Record<Role, number>;
  savingRoleId: string | null;
  setFilter: (role: Role | "All") => void;
}) {
  if (!canViewTeam) {
    return (
      <section className="panel p-6">
        <p className="eyebrow">Team Admin</p>
        <h1 className="text-2xl font-semibold text-white">Restricted workspace</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#9CA3AF]">
          Team and role management is visible to admins and managers. Agent and viewer roles stay focused on client operations.
        </p>
      </section>
    );
  }

  return (
    <section className="grid gap-4">
      <div className="panel hero-panel p-5 md:p-7">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <p className="eyebrow">Admin / Team</p>
            <h1 className="max-w-3xl text-3xl font-semibold leading-tight text-white md:text-5xl">
              Role-based team operations with audit-aware controls.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-[#D1D5DB] md:text-base">
              Review team capacity, ownership load, operational activity, notification pressure, and access level from one admin-grade surface.
            </p>
          </div>
          <button className="secondary-button h-11" onClick={onRefresh}>
            Refresh team
          </button>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {(["ADMIN", "MANAGER", "AGENT", "VIEWER"] as Role[]).map((role) => (
            <article key={role} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-[#9CA3AF]">{role}</p>
              <strong className="mt-3 block text-3xl text-white">{roleCounts[role]}</strong>
            </article>
          ))}
        </div>
      </div>
      <section className="panel overflow-hidden p-0">
        <div className="flex flex-col justify-between gap-3 border-b border-white/10 p-4 md:flex-row md:items-center">
          <div>
            <p className="eyebrow">Access Control</p>
            <h2 className="text-xl font-semibold text-white">Team members</h2>
            <p className="mt-1 text-xs text-[#9CA3AF]">{members.length} visible members</p>
          </div>
          <select className="field h-10 min-h-10" value={filter} onChange={(event) => setFilter(event.target.value as Role | "All")}>
            <option value="All">All roles</option>
            <option value="ADMIN">Admins</option>
            <option value="MANAGER">Managers</option>
            <option value="AGENT">Agents</option>
            <option value="VIEWER">Viewers</option>
          </select>
        </div>
        <div className="grid gap-3 p-3 lg:hidden">
          {members.map((member) => (
            <TeamMemberCard
              key={member.id}
              canManageTeam={canManageTeam}
              currentUserId={currentUserId}
              member={member}
              savingRoleId={savingRoleId}
              onRoleChange={onRoleChange}
            />
          ))}
        </div>
        <div className="hidden lg:block">
          <table className="w-full table-fixed border-collapse text-left">
            <thead className="bg-[#111827] text-[11px] uppercase tracking-[0.16em] text-[#9CA3AF]">
              <tr>
                {["Member", "Role", "Clients", "Activities", "Notifications", "Joined"].map((head) => (
                  <th key={head} className="border-b border-white/10 px-4 py-3 font-medium">
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {members.map((member) => (
                <tr key={member.id} className="transition hover:bg-white/[0.035]">
                  <td className="px-4 py-4">
                    <strong className="block truncate text-sm text-white">{member.name}</strong>
                    <span className="block truncate text-xs text-[#9CA3AF]">{member.email}</span>
                  </td>
                  <td className="px-4 py-4">
                    <RoleSelect
                      canManageTeam={canManageTeam}
                      currentUserId={currentUserId}
                      member={member}
                      savingRoleId={savingRoleId}
                      onRoleChange={onRoleChange}
                    />
                  </td>
                  <td className="px-4 py-4 text-sm text-[#D1D5DB]">{member.clients}</td>
                  <td className="px-4 py-4 text-sm text-[#D1D5DB]">{member.activities}</td>
                  <td className="px-4 py-4 text-sm text-[#D1D5DB]">{member.notifications}</td>
                  <td className="px-4 py-4 text-sm text-[#9CA3AF]">{new Date(member.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}

function TeamMemberCard({
  canManageTeam,
  currentUserId,
  member,
  onRoleChange,
  savingRoleId,
}: {
  canManageTeam: boolean;
  currentUserId?: string;
  member: TeamMember;
  onRoleChange: (memberId: string, role: Role) => void;
  savingRoleId: string | null;
}) {
  return (
    <article className="rounded-[8px] border border-white/10 bg-white/[0.035] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <strong className="block truncate text-sm text-white">{member.name}</strong>
          <span className="mt-1 block truncate text-xs text-[#9CA3AF]">{member.email}</span>
        </div>
        <StatusPill tone={member.role === "ADMIN" ? "amber" : "neutral"}>{member.role}</StatusPill>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <InfoMetric label="Clients" value={String(member.clients)} />
        <InfoMetric label="Activity" value={String(member.activities)} />
        <InfoMetric label="Alerts" value={String(member.notifications)} />
      </div>
      <div className="mt-4">
        <RoleSelect
          canManageTeam={canManageTeam}
          currentUserId={currentUserId}
          member={member}
          savingRoleId={savingRoleId}
          onRoleChange={onRoleChange}
        />
      </div>
    </article>
  );
}

function InfoMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[8px] border border-white/10 bg-[#070B14]/60 p-2">
      <p className="uppercase tracking-[0.12em] text-[#6B7280]">{label}</p>
      <p className="mt-1 font-semibold text-white">{value}</p>
    </div>
  );
}

function RoleSelect({
  canManageTeam,
  currentUserId,
  member,
  onRoleChange,
  savingRoleId,
}: {
  canManageTeam: boolean;
  currentUserId?: string;
  member: TeamMember;
  onRoleChange: (memberId: string, role: Role) => void;
  savingRoleId: string | null;
}) {
  const isSelf = member.id === currentUserId;
  const disabled = !canManageTeam || savingRoleId === member.id || (isSelf && member.role === "ADMIN");

  return (
    <select
      className="field h-10 min-h-10 w-full"
      disabled={disabled}
      value={member.role}
      onChange={(event) => onRoleChange(member.id, event.target.value as Role)}
    >
      <option value="ADMIN">Admin</option>
      <option value="MANAGER">Manager</option>
      <option value="AGENT">Agent</option>
      <option value="VIEWER">Viewer</option>
    </select>
  );
}

function TaskBoard({
  canWrite,
  clients,
  filteredTasks,
  priorityFilter,
  selectedClientId,
  setPriorityFilter,
  setStatusFilter,
  setTaskDraft,
  statusFilter,
  onCreate,
  onOpenClient,
  onTaskToggle,
}: {
  canWrite: boolean;
  clients: Client[];
  filteredTasks: Array<TaskItem & { clientId: string; client: string; owner: string }>;
  priorityFilter: Priority | "All";
  selectedClientId: string;
  setPriorityFilter: (priority: Priority | "All") => void;
  setStatusFilter: (status: TaskItem["status"] | "All") => void;
  setTaskDraft: React.Dispatch<React.SetStateAction<TaskDraft>>;
  statusFilter: TaskItem["status"] | "All";
  onCreate: () => void;
  onOpenClient: (clientId: string) => void;
  onTaskToggle: (clientId: string, taskTitle: string) => void;
}) {
  const openTasks = filteredTasks.filter((task) => task.status !== "Done").length;

  return (
    <section className="panel p-4">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <p className="eyebrow">Task System</p>
          <h2 className="text-xl font-semibold text-white">Operational work queue</h2>
          <p className="mt-1 text-xs text-[#9CA3AF]">{openTasks} open tasks from {filteredTasks.length} visible records</p>
        </div>
        <button
          className="primary-button"
          disabled={!canWrite}
          onClick={() => {
            const selected = clients.find((client) => client.id === selectedClientId) ?? clients[0];
            if (selected) {
              setTaskDraft((current) => ({ ...current, clientId: selected.id, priority: selected.priority }));
            }
            onCreate();
          }}
        >
          New task
        </button>
      </div>
      <div className="mt-4 grid gap-2 md:grid-cols-2">
        <select className="field" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as TaskItem["status"] | "All")}>
          {taskStatuses.map((status) => (
            <option key={status} value={status}>{status === "All" ? "All statuses" : status}</option>
          ))}
        </select>
        <select className="field" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value as Priority | "All")}>
          {priorityFilters.map((priority) => (
            <option key={priority} value={priority}>{priority === "All" ? "All priorities" : priority}</option>
          ))}
        </select>
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
        {filteredTasks.length === 0 ? (
          <EmptyMicrocopy>No tasks match the current filters.</EmptyMicrocopy>
        ) : (
          filteredTasks.map((task, index) => (
            <article key={`${task.clientId}-${task.id ?? task.title}-${index}`} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <button className="text-left text-sm font-semibold text-white hover:text-[#7EE3E4]" onClick={() => onOpenClient(task.clientId)}>
                    {task.title}
                  </button>
                  <p className="mt-1 text-xs text-[#9CA3AF]">{task.client} - {task.owner}</p>
                </div>
                <StatusPill tone={task.priority === "Alta" ? "amber" : "neutral"}>{task.priority}</StatusPill>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-xs text-[#9CA3AF]">Due {task.due}</span>
                <StatusPill tone={task.status === "Done" ? "teal" : task.status === "Overdue" ? "amber" : "blue"}>{task.status}</StatusPill>
              </div>
              <button className="secondary-button mt-3 h-10 w-full" disabled={!canWrite} onClick={() => onTaskToggle(task.clientId, task.title)}>
                {task.status === "Done" ? "Reopen task" : "Mark done"}
              </button>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

function DocumentCard({
  canWrite,
  document,
  onOpenClient,
  onStatusChange,
}: {
  canWrite: boolean;
  document: DocumentItem & {
    clientId: string;
    client: string;
  };
  onOpenClient: (clientId: string) => void;
  onStatusChange: (clientId: string, document: DocumentItem, status: DocumentItem["status"]) => void;
}) {
  const tone = document.status === "Verified" ? "teal" : document.status === "Missing" || document.status === "Rejected" ? "amber" : "blue";
  const sizeLabel = document.size ? `${Math.max(1, Math.round(document.size / 1024))} KB` : "Stored record";
  return (
    <article className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
      {document.url ? (
        <a
          className="mb-4 flex h-24 items-center justify-center rounded-[8px] border border-[#43B8BA]/20 bg-[#43B8BA]/10 text-xs uppercase tracking-[0.2em] text-[#7EE3E4] transition hover:border-[#43B8BA]/50"
          href={document.url}
          rel="noreferrer"
          target="_blank"
        >
          Open file
        </a>
      ) : (
        <div className="mb-4 flex h-24 items-center justify-center rounded-[8px] border border-dashed border-white/12 bg-[#070B14]/70 text-xs uppercase tracking-[0.2em] text-[#6B7280]">
          Preview
        </div>
      )}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white">{document.name}</h3>
          <button className="mt-1 text-left text-xs text-[#9CA3AF] hover:text-[#7EE3E4]" onClick={() => onOpenClient(document.clientId)}>
            {document.client} - {document.category}
          </button>
          <p className="mt-1 text-[11px] text-[#6B7280]">{sizeLabel}</p>
        </div>
        <StatusPill tone={tone}>{document.status}</StatusPill>
      </div>
      <select
        className="field mt-3 w-full"
        disabled={!canWrite}
        value={document.status}
        onChange={(event) => onStatusChange(document.clientId, document, event.target.value as DocumentItem["status"])}
      >
        {documentStatuses.filter((status) => status !== "All").map((status) => (
          <option key={status} value={status}>{status}</option>
        ))}
      </select>
    </article>
  );
}

function AutomationCard({
  title,
  body,
  isRunning,
  canRun,
  onRun,
}: {
  title: string;
  body: string;
  isRunning: boolean;
  canRun: boolean;
  onRun: () => void;
}) {
  return (
    <article className="panel p-4">
      <p className="eyebrow">Automation</p>
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      <p className="mt-3 text-sm leading-6 text-[#9CA3AF]">{body}</p>
      <button className="secondary-button mt-4 w-full" disabled={isRunning || !canRun} onClick={onRun}>
        {isRunning ? "Running..." : canRun ? "Run workflow" : "Manager only"}
      </button>
    </article>
  );
}

function CreateClientModal({
  draft,
  setDraft,
  onClose,
  onSubmit,
}: {
  draft: ClientDraft;
  setDraft: React.Dispatch<React.SetStateAction<ClientDraft>>;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
      <form className="panel grid w-full max-w-xl gap-4 p-5" onSubmit={onSubmit}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">New client</p>
            <h2 className="text-2xl font-semibold text-white">Create operational record</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <input required className="field" placeholder="Full name" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
          <input required className="field" placeholder="Email" type="email" value={draft.email} onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))} />
          <input required className="field" placeholder="Phone" value={draft.phone} onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))} />
          <input required className="field" placeholder="Owner" value={draft.owner} onChange={(e) => setDraft((d) => ({ ...d, owner: e.target.value }))} />
          <select className="field" value={draft.product} onChange={(e) => setDraft((d) => ({ ...d, product: e.target.value as Client["product"] }))}>
            <option value="ACA">ACA</option>
            <option value="Supplemental">Supplemental</option>
            <option value="Immigration">Immigration</option>
            <option value="Bundle">Bundle</option>
          </select>
          <select className="field" value={draft.priority} onChange={(e) => setDraft((d) => ({ ...d, priority: e.target.value as Priority }))}>
            <option value="Alta">Alta</option>
            <option value="Media">Media</option>
            <option value="Baja">Baja</option>
          </select>
        </div>
        <input
          required
          className="field"
          placeholder="Immigration status"
          value={draft.immigrationStatus}
          onChange={(e) => setDraft((d) => ({ ...d, immigrationStatus: e.target.value }))}
        />
        <button className="primary-button h-12" type="submit">
          Create client
        </button>
      </form>
    </div>
  );
}

function CreateTaskModal({
  clients,
  draft,
  setDraft,
  onClose,
  onSubmit,
}: {
  clients: Client[];
  draft: TaskDraft;
  setDraft: React.Dispatch<React.SetStateAction<TaskDraft>>;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
      <form className="panel grid w-full max-w-xl gap-4 p-5" onSubmit={onSubmit}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Task System</p>
            <h2 className="text-2xl font-semibold text-white">Create operational task</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose}>
            Close
          </button>
        </div>
        <select className="field" value={draft.clientId} onChange={(event) => setDraft((current) => ({ ...current, clientId: event.target.value }))}>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>{client.name} - {client.product}</option>
          ))}
        </select>
        <input
          required
          className="field"
          placeholder="Task title"
          value={draft.title}
          onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
        />
        <div className="grid gap-3 md:grid-cols-2">
          <input
            className="field"
            type="date"
            value={draft.dueAt}
            onChange={(event) => setDraft((current) => ({ ...current, dueAt: event.target.value }))}
          />
          <select className="field" value={draft.priority} onChange={(event) => setDraft((current) => ({ ...current, priority: event.target.value as Priority }))}>
            <option value="Alta">Alta priority</option>
            <option value="Media">Media priority</option>
            <option value="Baja">Baja priority</option>
          </select>
        </div>
        <button className="primary-button h-12" type="submit">
          Create task
        </button>
      </form>
    </div>
  );
}

function EditClientModal({
  draft,
  setDraft,
  onClose,
  onSubmit,
}: {
  draft: ClientEditDraft;
  setDraft: React.Dispatch<React.SetStateAction<ClientEditDraft | null>>;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
      <form className="panel grid w-full max-w-2xl gap-4 p-5" onSubmit={onSubmit}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Edit client</p>
            <h2 className="text-2xl font-semibold text-white">Update operational profile</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <input required className="field" placeholder="Full name" value={draft.name} onChange={(e) => setDraft((d) => d && { ...d, name: e.target.value })} />
          <input required className="field" placeholder="Email" type="email" value={draft.email} onChange={(e) => setDraft((d) => d && { ...d, email: e.target.value })} />
          <input required className="field" placeholder="Phone" value={draft.phone} onChange={(e) => setDraft((d) => d && { ...d, phone: e.target.value })} />
          <input required className="field" placeholder="Policy status" value={draft.policyStatus} onChange={(e) => setDraft((d) => d && { ...d, policyStatus: e.target.value })} />
          <select className="field" value={draft.product} onChange={(e) => setDraft((d) => d && { ...d, product: e.target.value as Client["product"] })}>
            <option value="ACA">ACA</option>
            <option value="Supplemental">Supplemental</option>
            <option value="Immigration">Immigration</option>
            <option value="Bundle">Bundle</option>
          </select>
          <select className="field" value={draft.priority} onChange={(e) => setDraft((d) => d && { ...d, priority: e.target.value as Priority })}>
            <option value="Alta">Alta</option>
            <option value="Media">Media</option>
            <option value="Baja">Baja</option>
          </select>
          <input
            className="field"
            min="0"
            placeholder="Revenue"
            type="number"
            value={draft.revenue}
            onChange={(e) => setDraft((d) => d && { ...d, revenue: Number(e.target.value) })}
          />
          <input
            className="field"
            max="100"
            min="0"
            placeholder="Probability"
            type="number"
            value={draft.probability}
            onChange={(e) => setDraft((d) => d && { ...d, probability: Number(e.target.value) })}
          />
        </div>
        <input
          required
          className="field"
          placeholder="Immigration status"
          value={draft.immigrationStatus}
          onChange={(e) => setDraft((d) => d && { ...d, immigrationStatus: e.target.value })}
        />
        <input
          required
          className="field"
          placeholder="Next action"
          value={draft.nextAction}
          onChange={(e) => setDraft((d) => d && { ...d, nextAction: e.target.value })}
        />
        <textarea
          className="field min-h-24 resize-none"
          placeholder="Risk summary"
          value={draft.risk}
          onChange={(e) => setDraft((d) => d && { ...d, risk: e.target.value })}
        />
        <input
          className="field"
          placeholder="Tags separated by comma"
          value={draft.tags}
          onChange={(e) => setDraft((d) => d && { ...d, tags: e.target.value })}
        />
        <button className="primary-button h-12" type="submit">
          Save profile
        </button>
      </form>
    </div>
  );
}

function CommandPalette({ onClose, actions }: { onClose: () => void; actions: CommandAction[] }) {
  const [search, setSearch] = useState("");
  const normalized = search.trim().toLowerCase();
  const filteredActions = actions.filter((action) =>
    [action.label, action.group, action.description, action.keywords].join(" ").toLowerCase().includes(normalized),
  );
  const groupedActions = filteredActions.reduce<Record<string, CommandAction[]>>((groups, action) => {
    groups[action.group] = [...(groups[action.group] ?? []), action];
    return groups;
  }, {});
  const firstEnabled = filteredActions.find((action) => !action.disabled);

  function run(action: CommandAction) {
    if (action.disabled) return;
    action.run();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/65 p-4 pt-24 backdrop-blur-sm" onClick={onClose}>
      <div className="panel mx-auto max-w-2xl p-3" onClick={(event) => event.stopPropagation()}>
        <div className="border-b border-white/10 p-3">
          <p className="eyebrow">Command Center</p>
          <h2 className="text-xl font-semibold text-white">Search, navigate, and operate</h2>
          <input
            autoFocus
            className="field mt-4 w-full"
            placeholder="Search clients, actions, AI, documents, automations..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") onClose();
              if (event.key === "Enter" && firstEnabled) run(firstEnabled);
            }}
          />
        </div>
        <div className="max-h-[58vh] overflow-y-auto p-3">
          {filteredActions.length === 0 ? (
            <EmptyMicrocopy>No command matches your search.</EmptyMicrocopy>
          ) : (
            Object.entries(groupedActions).map(([group, groupActions]) => (
              <div key={group} className="mb-4 last:mb-0">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B7280]">{group}</p>
                <div className="grid gap-2">
                  {groupActions.map((action) => (
                    <button
                      key={action.id}
                      className="quick-action disabled:hover:border-white/10 disabled:hover:bg-white/[0.055]"
                      disabled={action.disabled}
                      onClick={() => run(action)}
                      type="button"
                    >
                      <span className="block w-full">
                        <span className="flex items-center justify-between gap-3">
                          <span className="font-semibold text-white">{action.label}</span>
                          {action.disabled ? <span className="text-[11px] text-[#9CA3AF]">Unavailable</span> : null}
                        </span>
                        <span className="mt-1 block text-xs font-normal leading-5 text-[#9CA3AF]">{action.description}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
        <div className="flex items-center justify-between border-t border-white/10 px-3 py-2 text-[11px] text-[#6B7280]">
          <span>Enter runs first available command</span>
          <span>Esc closes</span>
        </div>
      </div>
    </div>
  );
}
