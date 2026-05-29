"use client";

import { signOut } from "next-auth/react";
import { useEffect, useState } from "react";

type ShellUser = {
  name?: string | null;
  email?: string | null;
  role?: string | null;
};

export type WorkspaceView = "dashboard" | "pipeline" | "clients" | "documents" | "automations" | "ai" | "team";

const desktopNav: Array<{ label: string; view: WorkspaceView }> = [
  { label: "Dashboard", view: "dashboard" },
  { label: "Pipeline", view: "pipeline" },
  { label: "Clients", view: "clients" },
  { label: "Documents", view: "documents" },
  { label: "Automations", view: "automations" },
  { label: "AI", view: "ai" },
  { label: "Team", view: "team" },
];

const mobileNav: Array<{ label: string; view: WorkspaceView }> = [
  { label: "Home", view: "dashboard" },
  { label: "CRM", view: "pipeline" },
  { label: "Clients", view: "clients" },
  { label: "Docs", view: "documents" },
  { label: "Auto", view: "automations" },
  { label: "AI", view: "ai" },
  { label: "Team", view: "team" },
];

export function AppShell({
  activeView,
  children,
  onCommand,
  onNavigate,
}: {
  activeView: WorkspaceView;
  children: React.ReactNode;
  onCommand?: () => void;
  onNavigate: (view: WorkspaceView) => void;
}) {
  const [user, setUser] = useState<ShellUser | null>(null);

  useEffect(() => {
    async function loadUser() {
      const response = await fetch("/api/me");
      if (response.ok) {
        const payload = (await response.json()) as { user: ShellUser };
        setUser(payload.user);
      }
    }

    loadUser();
  }, []);

  return (
    <div className="min-h-screen bg-[#070B14] text-[#F9FAFB]">
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_20%_10%,rgba(67,184,186,0.16),transparent_28%),radial-gradient(circle_at_80%_0%,rgba(235,110,37,0.12),transparent_30%)]" />
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070B14]/82 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-[8px] border border-[#43B8BA]/30 bg-[#43B8BA]/12 font-bold text-[#7EE3E4]">E</div>
            <div>
              <strong className="block text-sm tracking-wide text-white">ETIKA Flow AI</strong>
              <span className="text-xs text-[#9CA3AF]">Insurance and immigration command center</span>
            </div>
          </div>
          <nav className="hidden items-center gap-1 rounded-[8px] border border-white/10 bg-white/[0.035] p-1 lg:flex">
            {desktopNav.map((item) => (
              <button
                key={item.view}
                className={`rounded-[7px] px-3 py-2 text-xs font-medium transition ${
                  activeView === item.view
                    ? "bg-[#43B8BA]/15 text-[#7EE3E4]"
                    : "text-[#D1D5DB] hover:bg-white/8 hover:text-white"
                }`}
                onClick={() => onNavigate(item.view)}
                type="button"
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <div className="hidden items-center gap-2 rounded-[8px] border border-white/10 bg-white/[0.035] px-3 py-2 md:flex">
                <div className="grid h-7 w-7 place-items-center rounded-[7px] bg-[#43B8BA]/15 text-xs font-bold text-[#7EE3E4]">
                  {(user.name ?? user.email ?? "U").slice(0, 1)}
                </div>
                <div className="leading-none">
                  <p className="text-xs font-semibold text-white">{user.name ?? "Agent"}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-[#9CA3AF]">{user.role}</p>
                </div>
              </div>
            ) : null}
            <button className="command-button" onClick={onCommand}>
              Command K
            </button>
            <button className="icon-button hidden md:inline-flex" onClick={() => signOut({ callbackUrl: "/login" })}>
              Logout
            </button>
          </div>
        </div>
      </header>
      {children}
      <nav className="fixed inset-x-2 bottom-3 z-40 grid grid-cols-7 rounded-[12px] border border-white/10 bg-[#111827]/92 p-1 shadow-2xl backdrop-blur-xl lg:hidden">
        {mobileNav.map((item) => (
          <button
            key={item.view}
            className={`rounded-[9px] px-2 py-2 text-center text-xs transition ${
              activeView === item.view ? "bg-[#43B8BA]/15 text-[#7EE3E4]" : "text-[#D1D5DB] hover:bg-white/8"
            }`}
            onClick={() => onNavigate(item.view)}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
