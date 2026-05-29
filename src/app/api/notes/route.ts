import { requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const noteSchema = z.object({
  clientId: z.string(),
  body: z.string().min(2),
  tags: z.array(z.string()).default(["internal"]),
});

export async function POST(request: Request) {
  const session = await requireSession(["ADMIN", "MANAGER", "AGENT"]);
  if (!session.ok) return session.response;

  const payload = noteSchema.parse(await request.json());

  try {
    const note = await prisma.note.create({
      data: payload,
    });

    await prisma.activity.create({
      data: {
        clientId: payload.clientId,
        action: "Added internal note.",
      },
    });

    return Response.json(
      {
        source: "database",
        note: {
          id: note.id,
          body: note.body,
          tags: note.tags,
          at: "Just now",
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[notes.POST]", error);
    return Response.json({ error: "Could not create note" }, { status: 500 });
  }
}
