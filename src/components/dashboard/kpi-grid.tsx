import { kpis } from "@/data/enterprise";
import { cn } from "@/lib/utils";
import { StatusPill } from "@/components/ui/status-pill";

const toneMap = {
  teal: "from-[#176A74]/30 to-[#43B8BA]/10",
  amber: "from-[#EB6E25]/25 to-[#EB6E25]/5",
  blue: "from-sky-500/25 to-sky-400/5",
  rose: "from-rose-500/25 to-rose-400/5",
};

export function KpiGrid() {
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {kpis.map((kpi) => (
        <article key={kpi.label} className={cn("panel relative overflow-hidden p-4", "bg-gradient-to-br", toneMap[kpi.tone])}>
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#9CA3AF]">{kpi.label}</p>
            <StatusPill tone={kpi.tone}>{kpi.delta}</StatusPill>
          </div>
          <strong className="mt-4 block text-3xl font-semibold text-[#F9FAFB]">{kpi.value}</strong>
          <div className="mt-4 h-1.5 rounded-full bg-white/8">
            <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-[#43B8BA] to-[#EB6E25]" />
          </div>
        </article>
      ))}
    </section>
  );
}
