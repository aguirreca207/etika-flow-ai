import { clients } from "@/data/enterprise";
import { StatusPill } from "@/components/ui/status-pill";

export function WorkflowPanel() {
  const tasks = clients.flatMap((client) => client.tasks.map((task) => ({ ...task, client: client.name })));

  return (
    <section className="grid gap-4 lg:grid-cols-[1.15fr_.85fr]">
      <div className="panel p-4">
        <p className="eyebrow">Workflow automations</p>
        <h2 className="text-xl font-semibold text-white">Business processes ready for production</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {[
            ["ACA eligibility", "Validate immigration status, income proof, plan fit, and subsidy risk."],
            ["EAD renewal", "Create deadline reminders, document checklist, review task, and timeline audit."],
            ["Policy renewal", "Trigger 90/60/30 day outreach sequences with payment status checks."],
            ["Payment recovery", "Detect failed payments and assign agent follow-up with WhatsApp template."],
          ].map(([title, body]) => (
            <article key={title} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-4">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm text-white">{title}</strong>
                <StatusPill tone="teal">Auto</StatusPill>
              </div>
              <p className="mt-3 text-sm leading-6 text-[#9CA3AF]">{body}</p>
            </article>
          ))}
        </div>
      </div>
      <div className="panel p-4">
        <p className="eyebrow">Task system</p>
        <h2 className="text-xl font-semibold text-white">Priority queue</h2>
        <div className="mt-4 space-y-3">
          {tasks.map((task) => (
            <article key={`${task.client}-${task.title}`} className="rounded-[8px] border border-white/10 bg-white/[0.035] p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <strong className="text-sm text-white">{task.title}</strong>
                  <p className="mt-1 text-xs text-[#9CA3AF]">{task.client} - due {task.due}</p>
                </div>
                <StatusPill tone={task.priority === "Alta" ? "amber" : "neutral"}>{task.status}</StatusPill>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
