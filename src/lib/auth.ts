import type { Role } from "@/types";

export const roles: Role[] = ["ADMIN", "MANAGER", "AGENT", "VIEWER"];

export const rolePermissions: Record<Role, string[]> = {
  ADMIN: ["*"],
  MANAGER: ["clients:read", "clients:write", "reports:read", "automations:write"],
  AGENT: ["clients:read", "clients:write", "tasks:write", "documents:write"],
  VIEWER: ["clients:read", "reports:read"],
};

export function can(role: Role, permission: string) {
  return rolePermissions[role].includes("*") || rolePermissions[role].includes(permission);
}
