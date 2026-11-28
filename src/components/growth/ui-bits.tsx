import { cn } from "@/lib/utils";
import { iceScore, outcomeLabel, stageLabel, statusLabel } from "@/lib/experiments";
import type { ReactNode } from "react";

export function PageHeader({ kicker, title, description, action }: { kicker: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <header className="mb-8 grid gap-4 sm:flex sm:items-end sm:justify-between">
      <div className="min-w-0 max-w-2xl">
        <p className="kicker mb-2">{kicker}</p>
        <h1 className="font-serif text-3xl leading-tight sm:text-4xl">{title}</h1>
        {description && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function IceBadge({ impact, confidence, ease, className }: { impact: number; confidence: number; ease: number; className?: string }) {
  const score = iceScore(impact, confidence, ease);
  const tone = score >= 7 ? "bg-graphite text-graphite-foreground" : score >= 5 ? "bg-callout text-highlight-strong" : "bg-muted text-muted-foreground";
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-xs font-semibold tabular-nums", tone, className)} title={`I ${impact} · C ${confidence} · E ${ease}`}>
      ICE {score.toLocaleString("pt-BR")}
    </span>
  );
}

export function StageTag({ stage }: { stage: string }) {
  return <span className="inline-flex rounded-full border border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{stageLabel(stage)}</span>;
}

export function StatusTag({ status }: { status: string }) {
  const tone: Record<string, string> = {
    backlog: "bg-muted text-muted-foreground",
    priorizado: "bg-callout text-highlight-strong",
    em_execucao: "bg-highlight text-accent-foreground",
    analise: "bg-warning-soft text-warning",
    concluido: "bg-graphite text-graphite-foreground",
  };
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold", tone[status] ?? "bg-muted")}>{statusLabel(status)}</span>;
}

export function OutcomeTag({ outcome }: { outcome: string | null }) {
  if (!outcome) return null;
  const tone: Record<string, string> = {
    vencedor: "bg-success-soft text-success",
    perdedor: "bg-destructive/10 text-destructive",
    inconclusivo: "bg-muted text-muted-foreground",
  };
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold", tone[outcome])}>{outcomeLabel(outcome)}</span>;
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("rounded-lg border border-border bg-card p-5", className)}>{children}</section>;
}
