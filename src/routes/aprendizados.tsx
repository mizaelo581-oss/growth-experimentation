import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { experimentsQuery, experimentMetricsQuery } from "@/lib/experiments.queries";
import { fmtDate, pct, twoProportionTest } from "@/lib/experiments";
import type { Experiment, ExperimentMetric } from "@/lib/experiments";
import { OutcomeTag, PageHeader, StageTag } from "@/components/growth/ui-bits";
import { Panel } from "@/components/growth/ui-bits";
import { RouteError } from "@/components/growth/route-error";

export const Route = createFileRoute("/aprendizados")({
  head: () => ({
    meta: [
      { title: "Resultados | Turivius Growth Lab" },
      {
        name: "description",
        content: "Objetivos, amostras e resultados dos experimentos concluídos.",
      },
      { property: "og:title", content: "Resultados | Turivius Growth Lab" },
      {
        property: "og:description",
        content: "Objetivos, amostras e resultados dos experimentos concluídos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(experimentsQuery),
      context.queryClient.ensureQueryData(experimentMetricsQuery),
    ]),
  errorComponent: RouteError,
  notFoundComponent: () => <p>Não encontrado.</p>,
  component: Results,
});

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 font-serif text-3xl tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

function MetricValue({ value, unit }: { value: number | null; unit: string }) {
  if (value == null) return <>—</>;
  return (
    <>
      {value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}
      {unit ? ` ${unit}` : ""}
    </>
  );
}

function MetricsTable({ metrics }: { metrics: ExperimentMetric[] }) {
  return (
    <div className="overflow-hidden rounded-md border border-border">
      <div className="grid grid-cols-[minmax(0,1.4fr)_1fr_1fr_1fr] gap-2 bg-muted px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        <span>Métrica</span>
        <span>Controle</span>
        <span>Variação</span>
        <span>Diferença</span>
      </div>
      {metrics.map((metric) => {
        const difference =
          metric.control_value == null || metric.variant_value == null
            ? null
            : metric.variant_value - metric.control_value;
        const differenceLabel =
          difference == null
            ? "—"
            : `${difference > 0 ? "+" : ""}${difference.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}${metric.unit === "%" ? " p.p." : metric.unit ? ` ${metric.unit}` : ""}`;
        return (
          <div
            key={metric.id}
            className="grid grid-cols-[minmax(0,1.4fr)_1fr_1fr_1fr] gap-2 border-t border-border px-3 py-2.5 text-xs sm:text-sm"
          >
            <span className="font-medium">{metric.name}</span>
            <span className="font-mono tabular-nums">
              <MetricValue value={metric.control_value} unit={metric.unit} />
            </span>
            <span className="font-mono tabular-nums">
              <MetricValue value={metric.variant_value} unit={metric.unit} />
            </span>
            <span
              className={`font-mono font-semibold tabular-nums ${difference == null ? "text-muted-foreground" : difference > 0 ? "text-success" : difference < 0 ? "text-destructive" : ""}`}
            >
              {differenceLabel}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function ResultCard({
  experiment,
  metrics,
}: {
  experiment: Experiment;
  metrics: ExperimentMetric[];
}) {
  const result = twoProportionTest(
    experiment.control_visitors,
    experiment.control_conversions,
    experiment.variant_visitors,
    experiment.variant_conversions,
  );
  const sampleTotal = (experiment.control_visitors ?? 0) + (experiment.variant_visitors ?? 0);
  const experimentMetrics = metrics.filter((metric) => metric.experiment_id === experiment.id);

  return (
    <li>
      <article className="overflow-hidden rounded-xl border border-border bg-card">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <OutcomeTag outcome={experiment.outcome} />
              <StageTag stage={experiment.funnel_stage} />
              <span className="text-xs text-muted-foreground">
                {fmtDate(experiment.start_date)} → {fmtDate(experiment.end_date)}
              </span>
            </div>
            <Link
              to="/experimentos/$id"
              params={{ id: experiment.id }}
              className="font-serif text-xl leading-tight hover:underline"
            >
              {experiment.title}
            </Link>
          </div>
          <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
            {sampleTotal.toLocaleString("pt-BR")} participantes
          </span>
        </header>

        <div className="grid gap-4 border-b border-border px-5 py-4 md:grid-cols-2">
          <section>
            <p className="kicker mb-2">O que foi testado</p>
            <p className="text-sm font-medium leading-relaxed">
              {experiment.action || "Ação não registrada"}
            </p>
            {experiment.rationale && (
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {experiment.rationale}
              </p>
            )}
          </section>
          <section className="rounded-md bg-callout p-3">
            <p className="kicker mb-2">Objetivo</p>
            <p className="text-sm font-medium">
              {experiment.metric || "Métrica principal não registrada"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Esperado: {experiment.expected_change || "não definido"}
            </p>
          </section>
        </div>

        <section className="px-5 py-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="kicker">O que foi alcançado</p>
              <p className="mt-1 text-xs text-muted-foreground">Resultado observado por grupo</p>
            </div>
            {result && (
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${result.significant ? "bg-success-soft text-success" : "bg-muted text-muted-foreground"}`}
              >
                {result.significant ? "Diferença significativa" : "Sem diferença significativa"}
              </span>
            )}
          </div>
          {result ? (
            <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-stretch">
              <div className="rounded-md border border-border p-3">
                <p className="text-xs text-muted-foreground">
                  Controle · {experiment.control_description || "original"}
                </p>
                <p className="mt-2 font-serif text-2xl tabular-nums">
                  {pct(result.controlRate, 2)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {experiment.control_conversions} conversões / {experiment.control_visitors}{" "}
                  visitantes
                </p>
              </div>
              <div className="flex flex-col items-center justify-center rounded-md bg-graphite px-5 py-3 text-center text-graphite-foreground">
                <span className="text-[10px] uppercase tracking-wider text-graphite-muted">
                  Lift observado
                </span>
                <strong className="mt-1 font-serif text-2xl tabular-nums">
                  {result.lift >= 0 ? "+" : ""}
                  {pct(result.lift, 1)}
                </strong>
                <span className="mt-1 font-mono text-[10px] text-graphite-muted">
                  p = {result.pValue.toFixed(3)}
                </span>
              </div>
              <div className="rounded-md border border-highlight bg-callout p-3">
                <p className="text-xs text-muted-foreground">
                  Variação · {experiment.variant_description || "nova versão"}
                </p>
                <p className="mt-2 font-serif text-2xl tabular-nums">
                  {pct(result.variantRate, 2)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {experiment.variant_conversions} conversões / {experiment.variant_visitors}{" "}
                  visitantes
                </p>
              </div>
            </div>
          ) : (
            <p className="rounded-md border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">
              Este experimento foi concluído sem dados de conversão suficientes para comparar os
              grupos.
            </p>
          )}
          {experimentMetrics.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-muted-foreground">
                Métricas registradas
              </p>
              <MetricsTable metrics={experimentMetrics} />
            </div>
          )}
        </section>
      </article>
    </li>
  );
}

function Results() {
  const { data: experiments } = useSuspenseQuery(experimentsQuery);
  const { data: metrics } = useSuspenseQuery(experimentMetricsQuery);
  const completed = experiments
    .filter((experiment) => experiment.status === "concluido")
    .sort((a, b) => (b.end_date ?? b.updated_at).localeCompare(a.end_date ?? a.updated_at));
  const winners = completed.filter((experiment) => experiment.outcome === "vencedor").length;
  const significant = completed.filter(
    (experiment) =>
      twoProportionTest(
        experiment.control_visitors,
        experiment.control_conversions,
        experiment.variant_visitors,
        experiment.variant_conversions,
      )?.significant,
  ).length;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        kicker="Repositório"
        title="Resultados dos experimentos"
        description="Veja o objetivo de cada teste, os dados observados e o que a variação alcançou em relação ao controle."
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat
          label="Testes concluídos"
          value={String(completed.length)}
          note="Experimentos documentados"
        />
        <Stat
          label="Variações vencedoras"
          value={String(winners)}
          note="Resultado registrado pela equipe"
        />
        <Stat
          label="Diferenças significativas"
          value={String(significant)}
          note="Comparação de conversão entre grupos"
        />
      </div>
      <ol className="grid gap-5">
        {completed.map((experiment) => (
          <ResultCard key={experiment.id} experiment={experiment} metrics={metrics} />
        ))}
        {completed.length === 0 && (
          <li>
            <Panel className="border-dashed text-center">
              <p className="font-medium">Nenhum resultado registrado ainda.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Conclua um experimento e registre os dados para comparar controle e variação.
              </p>
            </Panel>
          </li>
        )}
      </ol>
    </div>
  );
}
