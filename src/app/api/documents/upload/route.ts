import { requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { storeDocumentFile } from "@/services/storage";
import { z } from "zod";

const uploadSchema = z.object({
  clientId: z.string(),
  category: z.string().default("Identity"),
});

export async function POST(request: Request) {
  const session = await requireSession(["ADMIN", "MANAGER", "AGENT"]);
  if (!session.ok) return session.response;

  const formData = await request.formData();
  const file = formData.get("file");
  const parsed = uploadSchema.parse({
    clientId: formData.get("clientId"),
    category: formData.get("category") ?? "Identity",
  });

  if (!(file instanceof File)) {
    return Response.json({ error: "A file is required." }, { status: 400 });
  }

  const storedFile = await storeDocumentFile(file);

  try {
    const document = await prisma.document.create({
      data: {
        clientId: parsed.clientId,
        name: file.name,
        category: parsed.category,
        status: storedFile.provider === "supabase" ? "Uploaded" : "Pending",
        url: storedFile.url,
      },
    });

    await prisma.activity.create({
      data: {
        clientId: parsed.clientId,
        action: `Uploaded ${file.name} to document center.`,
        metadata: storedFile,
      },
    });

    return Response.json(
      {
        source: "database",
        document: {
          id: document.id,
          name: document.name,
          category: document.category,
          status: document.status,
          url: document.url,
          size: file.size,
          mimeType: file.type,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[documents.upload.POST]", error);
    return Response.json(
      {
        source: "local-file-fallback",
        document: {
          name: file.name,
          category: parsed.category,
          status: storedFile.provider === "supabase" ? "Uploaded" : "Pending",
          url: storedFile.url,
          size: file.size,
          mimeType: file.type,
        },
      },
      { status: 201 },
    );
  }
}
