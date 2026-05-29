import { clients } from "@/data/enterprise";
import { StatusPill } from "@/components/ui/status-pill";

export function AiCopilot() {
  const highRisk = clients.filter((client) => client.priority === "Alta");

  return (
    <aside className="panel p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="eyebrow">AI Copilot</p>
          <h2 className="text-xl font-semibold text-white">Operational intelligence</h2>
        </div>
        <StatusPill tone="teal">Live ready</StatusPill>
      </div>
      <div className="mt-5 rounded-[8px] border border-[#43B8BA]/25 bg-[#43B8BA]/10 p-4">
        <p className="text-sm leading-6 text-[#E5E7EB]">
          Today, prioritize {highRisk.length} high-risk files: document blockers, EAD renewal deadlines,
          and ACA enrollment follow-ups. Suggested next action: send bilingual WhatsApp reminders and create
          review tasks for every missing document.
        </p>
      </div>
      <div className="mt-4 grid gap-2">
        {["Generate WhatsApp follow-up", "Summarize client timeline", "Detect stalled renewals", "Draft ACA comparison email"].map((action) => (
          <button key={action} className="quick-action">{action}</button>
        ))}
      </div>
      <div className="mt-5 space-y-3">
        {highRisk.map((client) => (
          <article key={client.id} className="rounded-[8px] border border-white/10 bg-white/[0.04] p-3">
            <div className="flex items-center justify-between gap-3">
              <strong className="text-sm text-white">{client.name}</strong>
              <StatusPill tone="amber">Risk</StatusPill>
            </div>
            <p className="mt-2 text-xs leading-5 text-[#9CA3AF]">{client.risk}</p>
          </article>
        ))}
      </div>
    </aside>
  );
}
