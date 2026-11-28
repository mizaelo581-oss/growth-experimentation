import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { experimentsQuery } from "@/lib/experiments.queries";
import { FUNNEL_STAGES, STATUSES, evidenceLabel, hypothesisSentence, iceScore } from "@/lib/experiments";
import { IceBadge, PageHeader, StageTag, StatusTag } from "@/components/growth/ui-bits";
import { NewHypothesisDialog } from "@/components/growth/new-hypothesis-dialog";
import { RouteError } from "@/components/growth/route-error";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/hipoteses")({
  validateSearch: (s: Record<string, unknown>): { etapa?: string | undefined; status?: string | undefined; q?: string | undefined } => ({
    ...(typeof s["etapa"] === "string" ? { etapa: s["etapa"] } : {}),
    ...(typeof s["status"] === "string" ? { status: s["status"] } : {}),
    ...(typeof s["q"] === "string" ? { q: s["q"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Biblioteca de hipóteses | Turivius Growth Lab" },
      { name: "description", content: "Todas as hipóteses de growth, com evidência e nota ICE." },
      { property: "og:title", content: "Biblioteca de hipóteses | Turivius Growth Lab" },
      { property: "og:description", content: "Todas as hipóteses de growth, com evidência e nota ICE." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(experimentsQuery),
  errorComponent: RouteError,
  notFoundComponent: () => <p>Não encontrado.</p>,
  component: Library,
});

function Chip({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors", active ? "border-graphite bg-graphite text-graphite-foreground" : "border-border hover:bg-muted")}>
      {children}
    </button>
  );
}

function Library() {
  const { data } = useSuspenseQuery(experimentsQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const q = (search.q ?? "").toLowerCase();
  const rows = data
    .filter((e) => !search.etapa || e.funnel_stage === search.etapa)
    .filter((e) => !search.status || e.status === search.status)
    .filter((e) => !q || `${e.title} ${e.evidence} ${e.action} ${e.metric}`.toLowerCase().includes(q))
    .sort((a, b) => iceScore(b.impact, b.confidence, b.ease) - iceScore(a.impact, a.confidence, a.ease));

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader kicker="Biblioteca" title="Hipóteses baseadas em evidência" description="Ordenadas pela nota ICE. Consulte aqui antes de propor um teste parecido com um que já foi feito." action={<NewHypothesisDialog />} />

      <div className="mb-6 grid gap-3">
        <input
          value={search.q ?? ""}
          onChange={(e) => navigate({ search: (p) => ({ ...p, q: e.target.value || undefined }), replace: true })}
          placeholder="Buscar por título, evidência ou métrica…"
          aria-label="Buscar hipóteses"
          className="h-10 w-full max-w-md rounded-md border border-input bg-background px-3 text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <Chip active={!search.etapa} onClick={() => navigate({ search: (p) => ({ ...p, etapa: undefined }) })}>Todas as etapas</Chip>
          {FUNNEL_STAGES.map((s) => <Chip key={s.value} active={search.etapa === s.value} onClick={() => navigate({ search: (p) => ({ ...p, etapa: s.value }) })}>{s.label}</Chip>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip active={!search.status} onClick={() => navigate({ search: (p) => ({ ...p, status: undefined }) })}>Todos os status</Chip>
          {STATUSES.map((s) => <Chip key={s.value} active={search.status === s.value} onClick={() => navigate({ search: (p) => ({ ...p, status: s.value }) })}>{s.label}</Chip>)}
        </div>
      </div>

      <ul className="grid gap-3">
        {rows.map((e) => (
          <li key={e.id}>
            <Link to="/experimentos/$id" params={{ id: e.id }} className="grid gap-3 rounded-lg border border-border bg-card p-5 transition-colors hover:border-highlight sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><StageTag stage={e.funnel_stage} /><StatusTag status={e.status} /><span className="text-[11px] text-muted-foreground">Evidência {evidenceLabel(e.evidence_type).toLowerCase()}{e.evidence_source && ` · ${e.evidence_source}`}</span></div>
                <h3 className="mt-2 font-medium">{e.title}</h3>
                <p className="mt-1 font-serif text-sm italic text-muted-foreground">{hypothesisSentence(e)}</p>
              </div>
              <div className="flex items-start gap-3 sm:flex-col sm:items-end">
                <IceBadge impact={e.impact} confidence={e.confidence} ease={e.ease} />
                <span className="font-mono text-[11px] text-muted-foreground">I{e.impact} C{e.confidence} E{e.ease}</span>
              </div>
            </Link>
          </li>
        ))}
        {rows.length === 0 && <li className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">Nenhuma hipótese com esses filtros.</li>}
      </ul>
    </div>
  );
}
