import { cn } from "@/lib/utils";

const tones = {
  teal: "border-[#43B8BA]/40 bg-[#43B8BA]/10 text-[#7EE3E4]",
  amber: "border-[#EB6E25]/40 bg-[#EB6E25]/10 text-[#FFB184]",
  blue: "border-sky-400/40 bg-sky-400/10 text-sky-200",
  rose: "border-rose-400/40 bg-rose-400/10 text-rose-200",
  neutral: "border-white/12 bg-white/6 text-[#D1D5DB]",
};

export function StatusPill({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: keyof typeof tones;
}) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium", tones[tone])}>
      {children}
    </span>
  );
}
