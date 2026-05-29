import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["ADMIN", "MANAGER", "AGENT", "VIEWER"]).default("AGENT"),
});

export async function POST(request: Request) {
  const payload = registerSchema.parse(await request.json());
  const passwordHash = await bcrypt.hash(payload.password, 12);

  try {
    const user = await prisma.user.create({
      data: {
        name: payload.name,
        email: payload.email.toLowerCase(),
        passwordHash,
        role: payload.role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    return Response.json({ user }, { status: 201 });
  } catch (error) {
    console.error("[auth.register]", error);
    return Response.json(
      {
        error: "Could not create user. Make sure PostgreSQL is running and the email is unique.",
      },
      { status: 400 },
    );
  }
}
