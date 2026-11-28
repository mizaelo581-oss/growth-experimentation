import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { EVIDENCE_TYPES, FUNNEL_STAGES, hypothesisSentence, iceScore } from "@/lib/experiments";
import { createExperiment } from "@/lib/experiments.queries";

const empty = {
  title: "", funnel_stage: "aquisicao", channel: "", owner: "", evidence_type: "quantitativa",
  evidence: "", evidence_source: "", action: "", metric: "", expected_change: "", rationale: "",
  impact: 5, confidence: 5, ease: 5,
};

export function Select({ id, value, onChange, options }: { id: string; value: string; onChange: (v: string) => void; options: readonly { value: string; label: string }[] }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export function IceSlider({ label, hint, value, onChange }: { label: string; hint: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        <span className="font-mono text-sm font-semibold tabular-nums">{value}</span>
      </div>
      <Slider min={1} max={10} step={1} value={[value]} onValueChange={(v) => onChange(v[0] ?? value)} aria-label={label} />
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

export function NewHypothesisDialog() {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(empty);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const set = <K extends keyof typeof empty>(k: K, v: (typeof empty)[K]) => setF((p) => ({ ...p, [k]: v }));

  const m = useMutation({
    mutationFn: () => createExperiment(f),
    onSuccess: async (row) => {
      await qc.invalidateQueries({ queryKey: ["experiments"] });
      toast.success("Hipótese adicionada à biblioteca");
      setOpen(false);
      setF(empty);
      navigate({ to: "/experimentos/$id", params: { id: row.id } });
    },
    onError: () => toast.error("Não foi possível salvar. Tente de novo."),
  });

  const valid = f.title.trim() && f.evidence.trim() && f.action.trim() && f.metric.trim();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus className="h-4 w-4" /> Nova hipótese</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl font-normal">Nova hipótese</DialogTitle>
          <DialogDescription>Comece pela evidência. Sem dado ou sinal qualitativo, é só um palpite.</DialogDescription>
        </DialogHeader>
        <form className="grid gap-6" onSubmit={(e) => { e.preventDefault(); if (valid) m.mutate(); }}>
          <div className="grid gap-2">
            <Label htmlFor="title">Nome curto do teste</Label>
            <Input id="title" value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Ex.: Depoimentos na página de trial" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-2"><Label htmlFor="stage">Etapa do funil</Label><Select id="stage" value={f.funnel_stage} onChange={(v) => set("funnel_stage", v)} options={FUNNEL_STAGES} /></div>
            <div className="grid gap-2"><Label htmlFor="channel">Canal</Label><Input id="channel" value={f.channel} onChange={(e) => set("channel", e.target.value)} placeholder="Site, CRM, Produto…" /></div>
            <div className="grid gap-2"><Label htmlFor="owner">Responsável</Label><Input id="owner" value={f.owner} onChange={(e) => set("owner", e.target.value)} /></div>
          </div>

          <fieldset className="grid gap-3 rounded-lg bg-callout p-4">
            <legend className="kicker px-1">1 · Evidência</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2"><Label htmlFor="etype">Tipo</Label><Select id="etype" value={f.evidence_type} onChange={(v) => set("evidence_type", v)} options={EVIDENCE_TYPES} /></div>
              <div className="grid gap-2"><Label htmlFor="esource">Fonte</Label><Input id="esource" value={f.evidence_source} onChange={(e) => set("evidence_source", e.target.value)} placeholder="GA4, entrevistas, tickets…" /></div>
            </div>
            <div className="grid gap-2"><Label htmlFor="evidence">O que os dados mostram</Label><Textarea id="evidence" value={f.evidence} onChange={(e) => set("evidence", e.target.value)} placeholder="Ex.: conversão visita → trial em 2%, média do setor 5%." /></div>
          </fieldset>

          <fieldset className="grid gap-3">
            <legend className="kicker mb-2">2 · Hipótese</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2"><Label htmlFor="action">Se fizermos…</Label><Input id="action" value={f.action} onChange={(e) => set("action", e.target.value)} placeholder="adicionar depoimentos…" /></div>
              <div className="grid gap-2"><Label htmlFor="metric">esperamos que a métrica…</Label><Input id="metric" value={f.metric} onChange={(e) => set("metric", e.target.value)} placeholder="taxa de conversão" /></div>
              <div className="grid gap-2"><Label htmlFor="change">mude em…</Label><Input id="change" value={f.expected_change} onChange={(e) => set("expected_change", e.target.value)} placeholder="+10%" /></div>
              <div className="grid gap-2"><Label htmlFor="why">porque…</Label><Input id="why" value={f.rationale} onChange={(e) => set("rationale", e.target.value)} placeholder="provas sociais reduzem risco" /></div>
            </div>
            <p className="rounded-md border-l-2 border-highlight bg-muted px-4 py-3 font-serif text-base italic leading-relaxed">{hypothesisSentence(f)}</p>
          </fieldset>

          <fieldset className="grid gap-4">
            <legend className="kicker mb-2">3 · Priorização ICE · nota {iceScore(f.impact, f.confidence, f.ease).toLocaleString("pt-BR")}</legend>
            <div className="grid gap-5 sm:grid-cols-3">
              <IceSlider label="Impacto" hint="Potencial se der certo" value={f.impact} onChange={(v) => set("impact", v)} />
              <IceSlider label="Confiança" hint="Força da evidência" value={f.confidence} onChange={(v) => set("confidence", v)} />
              <IceSlider label="Facilidade" hint="Rapidez e custo" value={f.ease} onChange={(v) => set("ease", v)} />
            </div>
          </fieldset>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={!valid || m.isPending}>{m.isPending ? "Salvando…" : "Salvar na biblioteca"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
