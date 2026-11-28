import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { experimentsQuery } from "@/lib/experiments.queries";
import { STATUSES, fmtDate } from "@/lib/experiments";
import { IceBadge, OutcomeTag, PageHeader, StageTag } from "@/components/growth/ui-bits";
import { NewHypothesisDialog } from "@/components/growth/new-hypothesis-dialog";
import { RouteError } from "@/components/growth/route-error";

export const Route = createFileRoute("/experimentos/")({
  head: () => ({ meta: [{ title: "Experimentos | Turivius Growth Lab" }, { name: "description", content: "Quadro dos testes por etapa: do backlog à documentação." }, { property: "og:title", content: "Experimentos | Turivius Growth Lab" }, { property: "og:description", content: "Quadro dos testes por etapa: do backlog à documentação." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(experimentsQuery),
  errorComponent: RouteError,
  notFoundComponent: () => <p>Não encontrado.</p>,
  component: Board,
});

function Board() {
  const { data } = useSuspenseQuery(experimentsQuery);
  return (
    <div>
      <PageHeader kicker="Execução" title="Quadro de experimentos" description="Cada teste passa por todas as colunas. Abra um card para programar, registrar resultados e aprendizados." action={<NewHypothesisDialog />} />
      <div className="grid gap-4 overflow-x-auto pb-4 lg:grid-cols-5">
        {STATUSES.map((s) => {
          const items = data.filter((e) => e.status === s.value);
          return (
            <section key={s.value} className="min-w-[220px] rounded-lg bg-muted p-3">
              <header className="mb-3 flex items-baseline justify-between px-1"><h2 className="text-sm font-semibold">{s.label}</h2><span className="font-mono text-xs text-muted-foreground">{items.length}</span></header>
              <p className="mb-3 px-1 text-[11px] text-muted-foreground">{s.hint}</p>
              <ul className="grid gap-2">
                {items.map((e) => (
                  <li key={e.id}>
                    <Link to="/experimentos/$id" params={{ id: e.id }} className="block rounded-md border border-border bg-background p-3 hover:border-highlight">
                      <p className="text-sm font-medium leading-snug">{e.title}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5"><StageTag stage={e.funnel_stage} /><OutcomeTag outcome={e.outcome} /></div>
                      <div className="mt-2 flex items-center justify-between gap-2"><IceBadge impact={e.impact} confidence={e.confidence} ease={e.ease} /><span className="text-[11px] text-muted-foreground">{e.start_date ? fmtDate(e.start_date) + " → " + fmtDate(e.end_date) : e.owner}</span></div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
