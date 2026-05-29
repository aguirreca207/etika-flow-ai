import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: `${process.env.DATABASE_URL}` });
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash("EtikaFlow2026!", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@etika.local" },
    update: {
      name: "Liz Martinez",
      passwordHash,
      role: "ADMIN",
    },
    create: {
      name: "Liz Martinez",
      email: "admin@etika.local",
      passwordHash,
      role: "ADMIN",
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: "manager@etika.local" },
    update: {
      name: "Andre Rivera",
      passwordHash,
      role: "MANAGER",
    },
    create: {
      name: "Andre Rivera",
      email: "manager@etika.local",
      passwordHash,
      role: "MANAGER",
    },
  });

  const clients = [
    {
      name: "Mariana Torres",
      email: "mariana.torres@example.com",
      phone: "+1 (407) 555-0184",
      product: "Bundle",
      immigrationStatus: "Asylum pending",
      policyStatus: "ACA quote ready",
      stage: "PENDING_DOCUMENTS" as const,
      priority: "HIGH" as const,
      revenue: 12840,
      probability: 78,
      nextAction: "Request income proof and I-589 receipt",
      risk: "Missing proof of income before enrollment deadline.",
      tags: ["ACA", "Asylum", "Family"],
      ownerId: admin.id,
      documents: [
        { name: "Passport", category: "Identity", status: "Verified" },
        { name: "I-589 receipt", category: "Immigration", status: "Pending" },
        { name: "Income proof", category: "Income", status: "Missing" },
      ],
      tasks: [
        { title: "Send WhatsApp document checklist", priority: "HIGH" as const, status: "Open" },
        { title: "Review ACA eligibility", priority: "MEDIUM" as const, status: "In progress" },
      ],
      activities: [
        { action: "AI flagged income proof as blocking enrollment.", userId: admin.id },
        { action: "Generated ACA quote with silver plan options.", userId: admin.id },
      ],
      notes: [{ body: "Prefers WhatsApp in Spanish. Husband also needs ACA review.", tags: ["whatsapp", "family"] }],
    },
    {
      name: "Carlos Medina",
      email: "carlos.medina@example.com",
      phone: "+1 (305) 555-0142",
      product: "ACA",
      immigrationStatus: "Work permit",
      policyStatus: "Quote sent",
      stage: "QUOTE_SENT" as const,
      priority: "MEDIUM" as const,
      revenue: 7320,
      probability: 62,
      nextAction: "Follow up with subsidy comparison",
      risk: "Client is comparing competitor quote.",
      tags: ["ACA", "Renewal"],
      ownerId: manager.id,
      documents: [
        { name: "EAD card", category: "Immigration", status: "Verified" },
        { name: "Marketplace consent", category: "Contract", status: "Verified" },
      ],
      tasks: [{ title: "Send premium comparison email", priority: "MEDIUM" as const, status: "Open" }],
      activities: [{ action: "Sent Oscar and Ambetter quote comparison.", userId: manager.id }],
      notes: [{ body: "Price-sensitive. Lead with subsidy and network comparison.", tags: ["renewal"] }],
    },
  ];

  for (const client of clients) {
    await prisma.client.upsert({
      where: { email: client.email },
      update: {
        name: client.name,
        phone: client.phone,
        product: client.product,
        immigrationStatus: client.immigrationStatus,
        policyStatus: client.policyStatus,
        stage: client.stage,
        priority: client.priority,
        revenue: client.revenue,
        probability: client.probability,
        nextAction: client.nextAction,
        risk: client.risk,
        tags: client.tags,
        ownerId: client.ownerId,
        notes: {
          deleteMany: {},
          create: client.notes,
        },
      },
      create: {
        name: client.name,
        email: client.email,
        phone: client.phone,
        product: client.product,
        immigrationStatus: client.immigrationStatus,
        policyStatus: client.policyStatus,
        stage: client.stage,
        priority: client.priority,
        revenue: client.revenue,
        probability: client.probability,
        nextAction: client.nextAction,
        risk: client.risk,
        tags: client.tags,
        ownerId: client.ownerId,
        documents: { create: client.documents },
        tasks: { create: client.tasks },
        notes: { create: client.notes },
        activities: { create: client.activities },
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
