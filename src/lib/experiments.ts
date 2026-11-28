import type { Tables } from "@/integrations/supabase/types";

export type Experiment = Tables<"experiments">;
export type ExperimentMetric = Tables<"experiment_metrics">;

export const FUNNEL_STAGES = [
  { value: "aquisicao", label: "Aquisição" },
  { value: "ativacao", label: "Ativação" },
  { value: "retencao", label: "Retenção" },
  { value: "receita", label: "Receita" },
  { value: "referencia", label: "Referência" },
] as const;

export const STATUSES = [
  { value: "backlog", label: "Backlog", hint: "Hipótese registrada" },
  { value: "priorizado", label: "Priorizado", hint: "Na fila do próximo ciclo" },
  { value: "em_execucao", label: "Em execução", hint: "Teste rodando" },
  { value: "analise", label: "Em análise", hint: "Coleta encerrada" },
  { value: "concluido", label: "Concluído", hint: "Documentado" },
] as const;

export const OUTCOMES = [
  { value: "vencedor", label: "Vencedor" },
  { value: "perdedor", label: "Perdedor" },
  { value: "inconclusivo", label: "Inconclusivo" },
] as const;

export const EVIDENCE_TYPES = [
  { value: "quantitativa", label: "Quantitativa" },
  { value: "qualitativa", label: "Qualitativa" },
] as const;

function labelOf(list: readonly { value: string; label: string }[], value: string | null) {
  return list.find((i) => i.value === value)?.label ?? value ?? "—";
}
export const stageLabel = (v: string | null) => labelOf(FUNNEL_STAGES, v);
export const statusLabel = (v: string | null) => labelOf(STATUSES, v);
export const outcomeLabel = (v: string | null) => labelOf(OUTCOMES, v);
export const evidenceLabel = (v: string | null) => labelOf(EVIDENCE_TYPES, v);

/** ICE Score: média simples de Impacto, Confiança e Facilidade (1–10), com uma casa decimal. */
export function iceScore(impact: number, confidence: number, ease: number): number {
  return Math.round(((impact + confidence + ease) / 3) * 10) / 10;
}

/** Hipótese no formato "Se fizermos [ação], esperamos que [métrica] mude em [magnitude], porque [razão]". */
export function hypothesisSentence(e: Pick<Experiment, "action" | "metric" | "expected_change" | "rationale">) {
  const a = e.action.trim() || "[ação]";
  const m = e.metric.trim() || "[métrica]";
  const c = e.expected_change.trim() || "[direção/magnitude]";
  const r = e.rationale.trim() || "[razão fundamentada]";
  return `Se ${a}, esperamos que ${m} mude em ${c}, porque ${r}.`;
}

export type SignificanceResult = {
  controlRate: number;
  variantRate: number;
  lift: number; // relativo, ex.: 0.25 = +25%
  z: number;
  pValue: number;
  confidence: number; // 1 - p
  significant: boolean; // p < 0.05
};

function normalCdf(x: number): number {
  // Abramowitz & Stegun 7.1.26
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-(x * x) / 2));
  return x >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

/** Teste z bicaudal para duas proporções (controle vs. variação). Retorna null sem dados suficientes. */
export function twoProportionTest(
  controlN: number | null,
  controlConv: number | null,
  variantN: number | null,
  variantConv: number | null,
): SignificanceResult | null {
  if (!controlN || !variantN || controlConv == null || variantConv == null) return null;
  if (controlConv > controlN || variantConv > variantN || controlConv < 0 || variantConv < 0) return null;
  const p1 = controlConv / controlN;
  const p2 = variantConv / variantN;
  const pooled = (controlConv + variantConv) / (controlN + variantN);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / controlN + 1 / variantN));
  const z = se === 0 ? 0 : (p2 - p1) / se;
  const pValue = 2 * (1 - normalCdf(Math.abs(z)));
  return {
    controlRate: p1,
    variantRate: p2,
    lift: p1 === 0 ? 0 : (p2 - p1) / p1,
    z,
    pValue,
    confidence: 1 - pValue,
    significant: pValue < 0.05,
  };
}

/** Amostra por grupo para detectar um lift relativo (95% de confiança, 80% de poder). */
export function sampleSizePerGroup(baselineRate: number, relativeLift: number): number | null {
  if (baselineRate <= 0 || baselineRate >= 1 || relativeLift === 0) return null;
  const p1 = baselineRate;
  const p2 = baselineRate * (1 + relativeLift);
  if (p2 <= 0 || p2 >= 1) return null;
  const zA = 1.959964;
  const zB = 0.841621;
  const pBar = (p1 + p2) / 2;
  const n =
    (zA * Math.sqrt(2 * pBar * (1 - pBar)) + zB * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 /
    (p2 - p1) ** 2;
  return Math.ceil(n);
}

export const pct = (v: number, digits = 1) =>
  `${(v * 100).toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;

export const fmtDate = (d: string | null) =>
  d ? new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) : "—";
