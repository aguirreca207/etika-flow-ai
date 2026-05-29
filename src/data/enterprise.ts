import type { Client, KPI, PipelineStage } from "@/types";

export const pipelineStages: PipelineStage[] = [
  "Nuevo lead",
  "Contactado",
  "Cotizacion enviada",
  "Pendiente documentos",
  "Seguimiento",
  "En proceso",
  "Activo",
  "Cerrado",
];

export const kpis: KPI[] = [
  { label: "Leads del mes", value: "428", delta: "+18.4%", tone: "teal" },
  { label: "Revenue pipeline", value: "$384.2K", delta: "+12.7%", tone: "blue" },
  { label: "Polizas activas", value: "1,284", delta: "+8.1%", tone: "teal" },
  { label: "Clientes en riesgo", value: "37", delta: "-9.6%", tone: "amber" },
  { label: "Conversion rate", value: "31.8%", delta: "+4.2%", tone: "blue" },
  { label: "Renovaciones", value: "176", delta: "+22.0%", tone: "teal" },
];

export const clients: Client[] = [
  {
    id: "CL-1048",
    name: "Mariana Torres",
    email: "mariana.torres@example.com",
    phone: "+1 (407) 555-0184",
    owner: "Liz Martinez",
    stage: "Pendiente documentos",
    priority: "Alta",
    product: "Bundle",
    immigrationStatus: "Asylum pending",
    policyStatus: "ACA quote ready",
    revenue: 12840,
    probability: 78,
    lastTouch: "Today 10:42 AM",
    nextAction: "Request income proof and I-589 receipt",
    tags: ["ACA", "Asylum", "Family"],
    risk: "Missing proof of income before enrollment deadline.",
    documents: [
      { name: "Passport", category: "Identity", status: "Verified" },
      { name: "I-589 receipt", category: "Immigration", status: "Pending" },
      { name: "Income proof", category: "Income", status: "Missing" },
    ],
    tasks: [
      { title: "Send WhatsApp document checklist", due: "Today", priority: "Alta", status: "Open" },
      { title: "Review ACA eligibility", due: "Tomorrow", priority: "Media", status: "In progress" },
    ],
    notes: [
      { body: "Prefers WhatsApp in Spanish. Husband also needs ACA review.", tags: ["whatsapp", "family"], at: "Today" },
    ],
    timeline: [
      { at: "10:42 AM", actor: "AI Copilot", action: "Flagged income proof as blocking enrollment." },
      { at: "09:18 AM", actor: "Liz Martinez", action: "Generated ACA quote with silver plan options." },
    ],
  },
  {
    id: "CL-1031",
    name: "Carlos Medina",
    email: "carlos.medina@example.com",
    phone: "+1 (305) 555-0142",
    owner: "Andre Rivera",
    stage: "Cotizacion enviada",
    priority: "Media",
    product: "ACA",
    immigrationStatus: "Work permit",
    policyStatus: "Quote sent",
    revenue: 7320,
    probability: 62,
    lastTouch: "Yesterday 4:20 PM",
    nextAction: "Follow up with subsidy comparison",
    tags: ["ACA", "Renewal"],
    risk: "Client is comparing competitor quote.",
    documents: [
      { name: "EAD card", category: "Immigration", status: "Verified" },
      { name: "Marketplace consent", category: "Contract", status: "Verified" },
    ],
    tasks: [
      { title: "Send premium comparison email", due: "Today", priority: "Media", status: "Open" },
    ],
    notes: [
      { body: "Price-sensitive. Lead with subsidy and network comparison.", tags: ["renewal"], at: "Yesterday" },
    ],
    timeline: [
      { at: "Yesterday", actor: "Andre Rivera", action: "Sent Oscar and Ambetter quote comparison." },
    ],
  },
  {
    id: "CL-1022",
    name: "Sofia Alvarez",
    email: "sofia.alvarez@example.com",
    phone: "+1 (786) 555-0199",
    owner: "Liz Martinez",
    stage: "En proceso",
    priority: "Alta",
    product: "Immigration",
    immigrationStatus: "EAD renewal",
    policyStatus: "No active policy",
    revenue: 4200,
    probability: 84,
    lastTouch: "Today 8:15 AM",
    nextAction: "Prepare renewal packet review",
    tags: ["EAD", "USCIS", "Priority"],
    risk: "EAD expires in 46 days.",
    documents: [
      { name: "Current EAD", category: "Immigration", status: "Verified" },
      { name: "Photos", category: "Identity", status: "Pending" },
      { name: "USCIS form", category: "Immigration", status: "Pending" },
    ],
    tasks: [
      { title: "Validate renewal form", due: "Today", priority: "Alta", status: "In progress" },
      { title: "Schedule final review", due: "Friday", priority: "Media", status: "Open" },
    ],
    notes: [
      { body: "EAD expiration is close. Keep deadline reminders active.", tags: ["ead", "deadline"], at: "Today" },
    ],
    timeline: [
      { at: "08:15 AM", actor: "System", action: "Created renewal deadline reminder." },
      { at: "Yesterday", actor: "Liz Martinez", action: "Uploaded current EAD copy." },
    ],
  },
  {
    id: "CL-1007",
    name: "Jorge Ramirez",
    email: "jorge.ramirez@example.com",
    phone: "+1 (954) 555-0178",
    owner: "Maya Chen",
    stage: "Activo",
    priority: "Baja",
    product: "Supplemental",
    immigrationStatus: "Resident",
    policyStatus: "Active supplemental plan",
    revenue: 9800,
    probability: 96,
    lastTouch: "May 24",
    nextAction: "Schedule renewal touchpoint",
    tags: ["Dental", "Vision", "Active"],
    risk: "Low risk. Renewal in 71 days.",
    documents: [
      { name: "Policy contract", category: "Policy", status: "Verified" },
      { name: "Payment authorization", category: "Contract", status: "Verified" },
    ],
    tasks: [
      { title: "Renewal reminder sequence", due: "Next week", priority: "Baja", status: "Open" },
    ],
    notes: [
      { body: "Low risk account. Good candidate for supplemental upsell.", tags: ["upsell"], at: "May 24" },
    ],
    timeline: [
      { at: "May 24", actor: "Automation", action: "Sent satisfaction check-in." },
    ],
  },
];

export const revenueSeries = [32, 44, 41, 58, 64, 72, 85, 78, 96, 104, 118, 132];
export const conversionSeries = [18, 21, 24, 22, 27, 29, 31, 30, 34, 36, 38, 42];
