import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { experimentsQuery } from "@/lib/experiments.queries";
import { fmtDate, hypothesisSentence, pct, twoProportionTest } from "@/lib/experiments";
import { OutcomeTag, PageHeader, StageTag } from "@/components/growth/ui-bits";
import { RouteError } from "@/components/growth/route-error";

export const Route = createFileRoute("/aprendizados")({
  head: () => ({ meta: [{ title: "Aprendizados | Turivius Growth Lab" }, { name: "description", content: "Repositório de aprendizados de todos os testes concluídos." }, { property: "og:title", content: "Aprendizados | Turivius Growth Lab" }, { property: "og:description", content: "Repositório de aprendizados de todos os testes concluídos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(experimentsQuery),
  errorComponent: RouteError,
  notFoundComponent: () => <p>Não encontrado.</p>,
  component: Learnings,
});

function Learnings() {
  const { data } = useSuspenseQuery(experimentsQuery);
  const done = data.filter((e) => e.status === "concluido");
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader kicker="Repositório" title="O que já aprendemos" description="Todo teste é documentado, inclusive os que não deram certo. Consulte aqui antes de repetir um experimento." />
      <ol className="grid gap-4">
        {done.map((e) => {
          const s = twoProportionTest(e.control_visitors, e.control_conversions, e.variant_visitors, e.variant_conversions);
          return (
            <li key={e.id} className="rounded-lg border border-border bg-card p-6">
              <div className="flex flex-wrap items-center gap-2"><OutcomeTag outcome={e.outcome} /><StageTag stage={e.funnel_stage} /><span className="text-xs text-muted-foreground">{fmtDate(e.start_date)} → {fmtDate(e.end_date)}</span></div>
              <Link to="/experimentos/$id" params={{ id: e.id }} className="mt-3 block font-serif text-2xl hover:underline">{e.title}</Link>
              <p className="mt-2 text-sm italic text-muted-foreground">{hypothesisSentence(e)}</p>
              {s && <p className="mt-3 font-mono text-xs">Controle {pct(s.controlRate, 2)} · Variação {pct(s.variantRate, 2)} · lift {s.lift >= 0 ? "+" : ""}{pct(s.lift)} · p {s.pValue.toFixed(3)} {s.significant ? "(significativo)" : "(não significativo)"}</p>}
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div><p className="kicker mb-1">Aprendizado</p><p className="text-sm leading-relaxed">{e.learnings || "—"}</p></div>
                <div><p className="kicker mb-1">Próximo passo</p><p className="text-sm leading-relaxed">{e.next_steps || "—"}</p></div>
              </div>
            </li>
          );
        })}
        {done.length === 0 && <li className="text-sm text-muted-foreground">Nenhum teste concluído ainda.</li>}
      </ol>
    </div>
  );
}
