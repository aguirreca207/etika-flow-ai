import { requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const documentSchema = z.object({
  clientId: z.string(),
  name: z.string().min(1),
  category: z.string().default("Identity"),
  status: z.string().default("Pending"),
  url: z.string().optional(),
});

const documentUpdateSchema = z.object({
  clientId: z.string(),
  id: z.string().optional(),
  name: z.string().min(1),
  status: z.enum(["Verified", "Pending", "Missing", "Expired", "Uploaded", "Rejected"]),
});

export async function POST(request: Request) {
  const session = await requireSession(["ADMIN", "MANAGER", "AGENT"]);
  if (!session.ok) return session.response;

  const payload = documentSchema.parse(await request.json());

  try {
    const document = await prisma.document.create({
      data: payload,
    });

    await prisma.activity.create({
      data: {
        clientId: payload.clientId,
        action: `Uploaded ${payload.name}.`,
      },
    });

    return Response.json({ source: "database", document }, { status: 201 });
  } catch (error) {
    console.error("[documents.POST]", error);
    return Response.json({ source: "local-fallback", document: payload }, { status: 201 });
  }
}

export async function PATCH(request: Request) {
  const session = await requireSession(["ADMIN", "MANAGER", "AGENT"]);
  if (!session.ok) return session.response;

  const payload = documentUpdateSchema.parse(await request.json());

  try {
    const document = payload.id
      ? await prisma.document.update({
          where: { id: payload.id },
          data: { status: payload.status },
        })
      : await prisma.document.updateMany({
          where: {
            clientId: payload.clientId,
            name: payload.name,
          },
          data: { status: payload.status },
        });

    await prisma.activity.create({
      data: {
        clientId: payload.clientId,
        action: `Updated document ${payload.name} to ${payload.status}.`,
      },
    });

    return Response.json({ source: "database", document });
  } catch (error) {
    console.error("[documents.PATCH]", error);
    return Response.json({ source: "local-fallback", document: payload });
  }
}
