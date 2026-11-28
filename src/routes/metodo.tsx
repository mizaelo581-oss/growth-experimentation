import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel } from "@/components/growth/ui-bits";

export const Route = createFileRoute("/metodo")({
  head: () => ({ meta: [{ title: "Método | Turivius Growth Lab" }, { name: "description", content: "As cinco etapas da experimentação em growth marketing." }, { property: "og:title", content: "Método | Turivius Growth Lab" }, { property: "og:description", content: "As cinco etapas da experimentação em growth marketing." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Method,
});

const STEPS = [
  ["Identificação de oportunidades", "Analise o funil para achar a etapa com maior perda. Combine dado quantitativo (o quê) com qualitativo: entrevistas, tickets, heatmaps (o porquê)."],
  ["Formulação de hipóteses", "Se fizermos [ação], esperamos que [métrica] mude em [direção/magnitude], porque [razão fundamentada]. Hipótese vaga não gera conclusão."],
  ["Priorização com ICE", "Impacto, Confiança e Facilidade de 1 a 10. A média é o ICE Score e as notas ficam registradas para todo o time ver por que um teste passou na frente."],
  ["Execução e controle", "Grupo de controle, grupo de tratamento, amostra calculada antes de começar e período suficiente. Não pare cedo, não mude variáveis no meio, isole testes simultâneos."],
  ["Análise e documentação", "Registre hipótese, variação, período, amostra, resultados, significância, aprendizados e próximos passos — mesmo quando o teste perde."],
] as const;

function Method() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader kicker="Método" title="Como testamos" description="Baseado no guia de experimentação em growth marketing da The Growth Hub." />
      <ol className="grid gap-4">
        {STEPS.map(([t, d], i) => (
          <li key={t}><Panel className="grid grid-cols-[48px_minmax(0,1fr)] gap-4"><span className="font-serif text-4xl text-highlight-strong">{String(i + 1).padStart(2, "0")}</span><div><h2 className="font-serif text-xl">{t}</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{d}</p></div></Panel></li>
        ))}
      </ol>
      <Panel className="mt-6 border-graphite bg-graphite text-graphite-foreground"><p className="kicker mb-2 !text-highlight">Cadência</p><p className="text-sm leading-relaxed">Referência de 2 a 4 testes por semana. Para quem está começando, um por semana já é um grande avanço. Apresente todos os resultados ao time, inclusive os negativos.</p></Panel>
    </div>
  );
}
