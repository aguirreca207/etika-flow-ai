import { auth } from "@/auth";
import type { Role } from "@/types";

export async function requireSession(allowedRoles?: Role[]) {
  const session = await auth();

  if (!session?.user) {
    return {
      ok: false as const,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const role = session.user.role as Role;

  if (allowedRoles && !allowedRoles.includes(role)) {
    return {
      ok: false as const,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return {
    ok: true as const,
    session,
    role,
  };
}
