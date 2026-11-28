import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  IceBadge,
  OutcomeTag,
  PageHeader,
  Panel,
  StageTag,
  StatusTag,
} from "@/components/growth/ui-bits";
import {
  EVIDENCE_TYPES,
  FUNNEL_STAGES,
  OUTCOMES,
  STATUSES,
  fmtDate,
  hypothesisSentence,
  pct,
  sampleSizePerGroup,
  twoProportionTest,
} from "@/lib/experiments";
import {
  addMetric,
  deleteExperiment,
  deleteMetric,
  experimentQuery,
  updateExperiment,
} from "@/lib/experiments.queries";
import type { Experiment } from "@/lib/experiments";
import type { TablesInsert } from "@/integrations/supabase/types";
import { RouteError } from "@/components/growth/route-error";

export const Route = createFileRoute("/experimentos/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(experimentQuery(params.id)),
  errorComponent: RouteError,
  component: ExperimentDetails,
});

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Label className="grid gap-2">
      {label}
      {children}
    </Label>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

const asNumber = (value: string) => (value.trim() === "" ? null : Number(value));

function ExperimentDetails() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(experimentQuery(id));
  const queryClient = useQueryClient();
  const navigate = Route.useNavigate();
  const [metricName, setMetricName] = useState("");
  const [metricUnit, setMetricUnit] = useState("%");
  const [controlValue, setControlValue] = useState("");
  const [variantValue, setVariantValue] = useState("");

  const invalidate = async () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["experiments"] }),
      queryClient.invalidateQueries({ queryKey: ["experiments", id] }),
      queryClient.invalidateQueries({ queryKey: ["experiment-metrics"] }),
    ]);
  const save = useMutation({
    mutationFn: (patch: Partial<Experiment>) => updateExperiment(id, patch),
    onSuccess: async () => {
      await invalidate();
      toast.success("Experimento atualizado");
    },
    onError: () => toast.error("Não foi possível atualizar o experimento."),
  });
  const remove = useMutation({
    mutationFn: () => deleteExperiment(id),
    onSuccess: async () => {
      await invalidate();
      toast.success("Experimento excluído");
      await navigate({ to: "/experimentos" });
    },
    onError: () => toast.error("Não foi possível excluir o experimento."),
  });
  const add = useMutation({
    mutationFn: (input: TablesInsert<"experiment_metrics">) => addMetric(input),
    onSuccess: async () => {
      await invalidate();
      setMetricName("");
      setControlValue("");
      setVariantValue("");
      toast.success("Métrica registrada");
    },
    onError: () => toast.error("Não foi possível registrar a métrica."),
  });
  const removeMetric = useMutation({
    mutationFn: (metricId: string) => deleteMetric(metricId),
    onSuccess: invalidate,
    onError: () => toast.error("Não foi possível remover a métrica."),
  });

  if (!data)
    return (
      <div className="mx-auto max-w-5xl">
        <Link to="/experimentos" className="text-sm text-highlight-strong hover:underline">
          Voltar aos experimentos
        </Link>
        <Panel className="mt-6 text-sm text-muted-foreground">
          Este experimento não existe ou não está disponível.
        </Panel>
      </div>
    );
  const { experiment: e, metrics } = data;
  const significance = twoProportionTest(
    e.control_visitors,
    e.control_conversions,
    e.variant_visitors,
    e.variant_conversions,
  );
  const saveField = <K extends keyof Experiment>(key: K, value: Experiment[K]) =>
    save.mutate({ [key]: value } as Partial<Experiment>);
  const numberField = (
    label: string,
    key:
      | "control_visitors"
      | "control_conversions"
      | "variant_visitors"
      | "variant_conversions"
      | "planned_sample",
    value: number | null,
  ) => (
    <Field label={label}>
      <Input
        type="number"
        min={0}
        step={1}
        defaultValue={value ?? ""}
        onBlur={(event) => {
          const next = asNumber(event.target.value);
          if (next !== value && (next === null || (Number.isInteger(next) && next >= 0)))
            saveField(key, next);
        }}
      />
    </Field>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        to="/experimentos"
        className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar ao quadro
      </Link>
      <PageHeader kicker="Experimento" title={e.title} description={hypothesisSentence(e)} />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <StageTag stage={e.funnel_stage} />
        <StatusTag status={e.status} />
        <OutcomeTag outcome={e.outcome} />
        <IceBadge impact={e.impact} confidence={e.confidence} ease={e.ease} />
        {e.owner && <span className="text-xs text-muted-foreground">Responsável: {e.owner}</span>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
        <div className="grid content-start gap-6">
          <Panel>
            <h2 className="mb-4 font-serif text-xl">Configuração do teste</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome do experimento">
                <Input
                  defaultValue={e.title}
                  onBlur={(event) => saveField("title", event.target.value)}
                />
              </Field>
              <SelectField
                label="Etapa do funil"
                value={e.funnel_stage}
                options={FUNNEL_STAGES}
                onChange={(value) => saveField("funnel_stage", value)}
              />
              <SelectField
                label="Status"
                value={e.status}
                options={STATUSES}
                onChange={(value) => saveField("status", value)}
              />
              <SelectField
                label="Resultado"
                value={e.outcome ?? ""}
                options={[{ value: "", label: "Ainda não definido" }, ...OUTCOMES]}
                onChange={(value) => saveField("outcome", value || null)}
              />
              <Field label="Início">
                <Input
                  type="date"
                  defaultValue={e.start_date ?? ""}
                  onBlur={(event) => saveField("start_date", event.target.value || null)}
                />
              </Field>
              <Field label="Fim">
                <Input
                  type="date"
                  defaultValue={e.end_date ?? ""}
                  onBlur={(event) => saveField("end_date", event.target.value || null)}
                />
              </Field>
              <Field label="Canal">
                <Input
                  defaultValue={e.channel}
                  onBlur={(event) => saveField("channel", event.target.value)}
                />
              </Field>
              <Field label="Responsável">
                <Input
                  defaultValue={e.owner}
                  onBlur={(event) => saveField("owner", event.target.value)}
                />
              </Field>
              <Field label="Tipo de evidência">
                <select
                  defaultValue={e.evidence_type}
                  onChange={(event) => saveField("evidence_type", event.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {EVIDENCE_TYPES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Ação testada">
                <Input
                  defaultValue={e.action}
                  onBlur={(event) => saveField("action", event.target.value)}
                />
              </Field>
              <Field label="Métrica principal">
                <Input
                  defaultValue={e.metric}
                  onBlur={(event) => saveField("metric", event.target.value)}
                />
              </Field>
              <Field label="Mudança esperada">
                <Input
                  defaultValue={e.expected_change}
                  onBlur={(event) => saveField("expected_change", event.target.value)}
                />
              </Field>
              <Field label="Justificativa">
                <Input
                  defaultValue={e.rationale}
                  onBlur={(event) => saveField("rationale", event.target.value)}
                />
              </Field>
              <Field label="Grupo de controle">
                <Input
                  defaultValue={e.control_description}
                  onBlur={(event) => saveField("control_description", event.target.value)}
                />
              </Field>
              <Field label="Grupo de variação">
                <Input
                  defaultValue={e.variant_description}
                  onBlur={(event) => saveField("variant_description", event.target.value)}
                />
              </Field>
            </div>
          </Panel>

          <Panel>
            <h2 className="mb-1 font-serif text-xl">Amostra e conversões</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Registre os dados dos dois grupos para acompanhar o resultado estatístico.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {numberField("Visitantes no controle", "control_visitors", e.control_visitors)}
              {numberField("Conversões no controle", "control_conversions", e.control_conversions)}
              {numberField("Visitantes na variação", "variant_visitors", e.variant_visitors)}
              {numberField("Conversões na variação", "variant_conversions", e.variant_conversions)}
              {numberField("Amostra planejada por grupo", "planned_sample", e.planned_sample)}
            </div>
            {significance && (
              <p className="mt-4 rounded-md bg-muted p-3 text-sm">
                Controle: {pct(significance.controlRate, 2)} · Variação:{" "}
                {pct(significance.variantRate, 2)} · Lift: {significance.lift >= 0 ? "+" : ""}
                {pct(significance.lift, 1)} · p-valor: {significance.pValue.toFixed(3)} ·{" "}
                {significance.significant
                  ? "diferença estatisticamente significativa"
                  : "diferença ainda não significativa"}
              </p>
            )}
            {!significance && (e.control_visitors || e.variant_visitors) && (
              <p className="mt-4 text-sm text-muted-foreground">
                Preencha visitantes e conversões para calcular a diferença entre os grupos.
              </p>
            )}
          </Panel>

          <Panel>
            <h2 className="mb-4 font-serif text-xl">Métricas acompanhadas</h2>
            <div className="grid gap-3">
              {metrics.map((metric) => (
                <div
                  key={metric.id}
                  className="grid items-center gap-2 rounded-md bg-muted p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]"
                >
                  <span className="text-sm font-medium">{metric.name}</span>
                  <span className="font-mono text-sm">
                    Controle {metric.control_value ?? "—"} {metric.unit}
                  </span>
                  <span className="font-mono text-sm">
                    Variação {metric.variant_value ?? "—"} {metric.unit}
                  </span>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Remover métrica ${metric.name}`}
                    disabled={removeMetric.isPending}
                    onClick={() => removeMetric.mutate(metric.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {metrics.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Nenhuma métrica adicional registrada.
                </p>
              )}
            </div>
            <form
              className="mt-5 grid gap-3 border-t border-border pt-4 sm:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (!metricName.trim()) return;
                add.mutate({
                  experiment_id: id,
                  name: metricName.trim(),
                  unit: metricUnit.trim() || "%",
                  control_value: asNumber(controlValue),
                  variant_value: asNumber(variantValue),
                });
              }}
            >
              <Field label="Nome da métrica">
                <Input
                  value={metricName}
                  onChange={(event) => setMetricName(event.target.value)}
                  placeholder="Ex.: Conversão em trial"
                  required
                />
              </Field>
              <Field label="Unidade">
                <Input
                  value={metricUnit}
                  onChange={(event) => setMetricUnit(event.target.value)}
                  placeholder="%, pessoas, R$"
                />
              </Field>
              <Field label="Controle">
                <Input
                  type="number"
                  step="any"
                  value={controlValue}
                  onChange={(event) => setControlValue(event.target.value)}
                />
              </Field>
              <Field label="Variação">
                <Input
                  type="number"
                  step="any"
                  value={variantValue}
                  onChange={(event) => setVariantValue(event.target.value)}
                />
              </Field>
              <Button className="sm:col-span-2" disabled={add.isPending}>
                <Plus className="h-4 w-4" />
                Adicionar métrica
              </Button>
            </form>
          </Panel>
        </div>

        <aside className="grid content-start gap-6">
          <Panel>
            <h2 className="mb-4 font-serif text-xl">Registro de aprendizado</h2>
            <div className="grid gap-4">
              <Field label="Evidência de partida">
                <Textarea
                  defaultValue={e.evidence}
                  rows={4}
                  onBlur={(event) => saveField("evidence", event.target.value)}
                />
              </Field>
              <Field label="Fonte da evidência">
                <Input
                  defaultValue={e.evidence_source}
                  onBlur={(event) => saveField("evidence_source", event.target.value)}
                />
              </Field>
              <Field label="O que aprendemos">
                <Textarea
                  defaultValue={e.learnings}
                  rows={5}
                  onBlur={(event) => saveField("learnings", event.target.value)}
                  placeholder="Registre o que os dados confirmaram ou refutaram."
                />
              </Field>
              <Field label="Próximos passos">
                <Textarea
                  defaultValue={e.next_steps}
                  rows={4}
                  onBlur={(event) => saveField("next_steps", event.target.value)}
                  placeholder="O que fazer com este resultado?"
                />
              </Field>
            </div>
          </Panel>
          <Panel>
            <h2 className="mb-2 font-serif text-xl">Planejamento de amostra</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Estimativa por grupo para 95% de confiança e 80% de poder estatístico.
            </p>
            <SampleSizeForm experiment={e} onSave={save.mutate} />
            {e.start_date && (
              <p className="mt-4 text-xs text-muted-foreground">
                Período: {fmtDate(e.start_date)} → {fmtDate(e.end_date)}
              </p>
            )}
          </Panel>
          <Panel className="border-destructive/30">
            <h2 className="font-serif text-lg">Excluir experimento</h2>
            <p className="my-2 text-sm text-muted-foreground">
              Esta ação remove também as métricas associadas.
            </p>
            <Button
              type="button"
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(`Excluir “${e.title}”? Essa ação não pode ser desfeita.`))
                  remove.mutate();
              }}
            >
              <Trash2 className="h-4 w-4" />
              Excluir
            </Button>
          </Panel>
        </aside>
      </div>
      {save.isPending && (
        <p className="mt-4 text-xs text-muted-foreground" role="status">
          Salvando alterações…
        </p>
      )}
    </div>
  );
}

function SampleSizeForm({
  experiment,
  onSave,
}: {
  experiment: Experiment;
  onSave: (patch: Partial<Experiment>) => void;
}) {
  const [baseline, setBaseline] = useState("");
  const [lift, setLift] = useState("");
  const sample =
    baseline && lift ? sampleSizePerGroup(Number(baseline) / 100, Number(lift) / 100) : null;
  return (
    <div className="grid gap-3">
      <Field label="Conversão atual (%)">
        <Input
          type="number"
          min="0.01"
          max="99.99"
          step="any"
          value={baseline}
          onChange={(event) => setBaseline(event.target.value)}
          placeholder="Ex.: 4"
        />
      </Field>
      <Field label="Menor lift esperado (%)">
        <Input
          type="number"
          min="0.01"
          step="any"
          value={lift}
          onChange={(event) => setLift(event.target.value)}
          placeholder="Ex.: 15"
        />
      </Field>
      {sample && (
        <div className="rounded-md bg-callout p-3 text-sm">
          Objetivo: <strong>{sample.toLocaleString("pt-BR")}</strong> pessoas por grupo.
          {experiment.planned_sample !== sample && (
            <Button
              type="button"
              variant="link"
              className="h-auto p-0 pl-2"
              onClick={() => onSave({ planned_sample: sample })}
            >
              Salvar amostra
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
