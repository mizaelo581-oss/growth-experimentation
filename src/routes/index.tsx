import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { experimentsQuery } from "@/lib/experiments.queries";
import { FUNNEL_STAGES, STATUSES, iceScore, pct, twoProportionTest } from "@/lib/experiments";
import { IceBadge, OutcomeTag, PageHeader, Panel, StageTag } from "@/components/growth/ui-bits";
import { NewHypothesisDialog } from "@/components/growth/new-hypothesis-dialog";
import { RouteError } from "@/components/growth/route-error";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Painel | Turivius Growth Lab" },
      { name: "description", content: "Visão geral do programa de experimentação de growth da Turivius." },
      { property: "og:title", content: "Painel | Turivius Growth Lab" },
      { property: "og:description", content: "Visão geral do programa de experimentação de growth da Turivius." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(experimentsQuery),
  errorComponent: RouteError,
  notFoundComponent: () => <p>Não encontrado.</p>,
  component: Dashboard,
});

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 font-serif text-4xl tabular-nums">{value}</p>
      {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

function Dashboard() {
  const { data } = useSuspenseQuery(experimentsQuery);
  const done = data.filter((e) => e.status === "concluido");
  const winners = done.filter((e) => e.outcome === "vencedor");
  const running = data.filter((e) => e.status === "em_execucao");
  const queue = data
    .filter((e) => e.status === "backlog" || e.status === "priorizado")
    .sort((a, b) => iceScore(b.impact, b.confidence, b.ease) - iceScore(a.impact, a.confidence, a.ease))
    .slice(0, 5);
  const maxStage = Math.max(1, ...FUNNEL_STAGES.map((s) => data.filter((e) => e.funnel_stage === s.value).length));

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        kicker="Growth Lab"
        title="Central de experimentos"
        description="Hipóteses baseadas em evidência, priorizadas por ICE, testadas com controle e documentadas para virar aprendizado acumulado."
        action={<NewHypothesisDialog />}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Hipóteses na biblioteca" value={String(data.length)} />
        <Stat label="Testes rodando" value={String(running.length)} note="Referência: 1 a 4 por semana" />
        <Stat label="Testes concluídos" value={String(done.length)} />
        <Stat label="Taxa de vitória" value={done.length ? pct(winners.length / done.length, 0) : "—"} note="Perdedores também ensinam" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-serif text-xl">Próximos na fila</h2>
            <Link to="/hipoteses" className="inline-flex items-center gap-1 text-sm text-highlight-strong hover:underline">Biblioteca <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
          <ul className="divide-y divide-border">
            {queue.map((e) => (
              <li key={e.id}>
                <Link to="/experimentos/$id" params={{ id: e.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 hover:opacity-80">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{e.title}</p>
                    <div className="mt-1"><StageTag stage={e.funnel_stage} /></div>
                  </div>
                  <IceBadge impact={e.impact} confidence={e.confidence} ease={e.ease} />
                </Link>
              </li>
            ))}
            {queue.length === 0 && <li className="py-6 text-sm text-muted-foreground">Nenhuma hipótese aguardando.</li>}
          </ul>
        </Panel>

        <Panel>
          <h2 className="mb-4 font-serif text-xl">Pipeline</h2>
          <ul className="grid gap-2">
            {STATUSES.map((s) => {
              const n = data.filter((e) => e.status === s.value).length;
              return (
                <li key={s.value} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md bg-background px-3 py-2">
                  <span className="text-sm">{s.label}</span>
                  <span className="font-mono text-sm font-semibold tabular-nums">{n}</span>
                </li>
              );
            })}
          </ul>
          <h3 className="kicker mb-3 mt-6">Hipóteses por etapa do funil</h3>
          <ul className="grid gap-2">
            {FUNNEL_STAGES.map((s) => {
              const n = data.filter((e) => e.funnel_stage === s.value).length;
              return (
                <li key={s.value} className="grid grid-cols-[90px_minmax(0,1fr)_24px] items-center gap-3 text-xs">
                  <span className="text-muted-foreground">{s.label}</span>
                  <span className="h-2 rounded-full bg-muted"><span className="block h-2 rounded-full bg-highlight" style={{ width: `${(n / maxStage) * 100}%` }} /></span>
                  <span className="text-right font-mono tabular-nums">{n}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel className="mt-6 bg-graphite text-graphite-foreground border-graphite">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-serif text-xl">Últimos aprendizados</h2>
          <Link to="/aprendizados" className="inline-flex items-center gap-1 text-sm text-highlight hover:underline">Ver todos <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {done.slice(0, 4).map((e) => {
            const sig = twoProportionTest(e.control_visitors, e.control_conversions, e.variant_visitors, e.variant_conversions);
            return (
              <Link key={e.id} to="/experimentos/$id" params={{ id: e.id }} className="rounded-md bg-graphite-soft p-4 hover:opacity-90">
                <div className="flex flex-wrap items-center gap-2"><OutcomeTag outcome={e.outcome} />{sig && <span className="font-mono text-xs text-graphite-muted">lift {sig.lift >= 0 ? "+" : ""}{pct(sig.lift)} · p {sig.pValue.toFixed(3)}</span>}</div>
                <p className="mt-2 text-sm font-medium">{e.title}</p>
                <p className="mt-1 line-clamp-2 text-sm text-graphite-muted">{e.learnings || "Sem aprendizado registrado."}</p>
              </Link>
            );
          })}
          {done.length === 0 && <p className="text-sm text-graphite-muted">Nenhum teste concluído ainda.</p>}
        </div>
      </Panel>
    </div>
  );
}
