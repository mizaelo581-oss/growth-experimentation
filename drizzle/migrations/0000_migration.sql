CREATE TABLE public.experiments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  title text NOT NULL,
  funnel_stage text NOT NULL DEFAULT 'aquisicao',
  channel text NOT NULL DEFAULT '',
  owner text NOT NULL DEFAULT '',
  evidence_type text NOT NULL DEFAULT 'quantitativa',
  evidence text NOT NULL DEFAULT '',
  evidence_source text NOT NULL DEFAULT '',
  action text NOT NULL DEFAULT '',
  metric text NOT NULL DEFAULT '',
  expected_change text NOT NULL DEFAULT '',
  rationale text NOT NULL DEFAULT '',
  impact smallint NOT NULL DEFAULT 5 CHECK (impact BETWEEN 1 AND 10),
  confidence smallint NOT NULL DEFAULT 5 CHECK (confidence BETWEEN 1 AND 10),
  ease smallint NOT NULL DEFAULT 5 CHECK (ease BETWEEN 1 AND 10),
  status text NOT NULL DEFAULT 'backlog',
  control_description text NOT NULL DEFAULT '',
  variant_description text NOT NULL DEFAULT '',
  planned_sample integer,
  start_date date,
  end_date date,
  control_visitors integer,
  control_conversions integer,
  variant_visitors integer,
  variant_conversions integer,
  outcome text,
  learnings text NOT NULL DEFAULT '',
  next_steps text NOT NULL DEFAULT ''
);
CREATE INDEX experiments_status_idx ON public.experiments (status, created_at DESC);

CREATE TABLE public.experiment_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_id uuid NOT NULL REFERENCES public.experiments(id) ON DELETE CASCADE,
  name text NOT NULL,
  control_value numeric,
  variant_value numeric,
  unit text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX experiment_metrics_experiment_id_idx ON public.experiment_metrics (experiment_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.experiments, public.experiment_metrics TO anon, authenticated;
GRANT ALL ON public.experiments, public.experiment_metrics TO service_role;
ALTER TABLE public.experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiment_metrics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Open access experiments" ON public.experiments FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Open access metrics" ON public.experiment_metrics FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.touch_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER experiments_touch BEFORE UPDATE ON public.experiments FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

INSERT INTO public.experiments (id, title, funnel_stage, channel, owner, evidence_type, evidence, evidence_source, action, metric, expected_change, rationale, impact, confidence, ease, status, control_description, variant_description, planned_sample, start_date, end_date, control_visitors, control_conversions, variant_visitors, variant_conversions, outcome, learnings, next_steps) VALUES
('10000000-0000-0000-0000-000000000001','Depoimentos de escritórios na página de trial','aquisicao','Site','Mizael','quantitativa','Conversão visita → trial em 2,1%, abaixo da média de SaaS B2B (~4%). Heatmap mostra 60% abandonando antes do formulário.','GA4 + Hotjar (out/26)','adicionar depoimentos de advogados de escritórios reconhecidos acima do formulário de trial','taxa de conversão visita → trial','+15%','prova social reduz a percepção de risco de testar uma ferramenta jurídica nova',8,7,8,'concluido','Página atual sem depoimentos','Página com 3 depoimentos + logos de escritórios',8000,'2026-10-06','2026-10-27',4120,87,4085,112,'vencedor','Prova social com nome e cargo converteu melhor que logos sozinhos. Advogados confiam em pares.','Testar depoimentos em vídeo curto na mesma posição.'),
('10000000-0000-0000-0000-000000000002','Formulário de cadastro de 7 para 3 campos','ativacao','Produto','Ana','quantitativa','38% dos usuários que iniciam o cadastro não completam. Maior abandono no campo "Área de atuação".','Mixpanel funil de signup','reduzir o formulário de cadastro de 7 para 3 campos e coletar o resto no onboarding','taxa de completude do cadastro','+25%','a fricção percebida é proporcional ao número de campos',7,6,9,'em_execucao','Formulário com 7 campos','Formulário com nome, e-mail e senha',6000,'2026-11-17',NULL,NULL,NULL,NULL,NULL,NULL,'',''),
('10000000-0000-0000-0000-000000000003','E-mail de onboarding nas primeiras 2 horas','ativacao','CRM','Mizael','qualitativa','Entrevistas: usuários dizem que "não sabiam por onde começar" a pesquisa de jurisprudência.','5 entrevistas com trials perdidos','enviar e-mail personalizado com 3 buscas prontas por área do direito nas primeiras 2 horas','ativação (1ª busca salva em 7 dias)','+15%','o engajamento é maior quando o interesse ainda está fresco',8,5,7,'priorizado','','',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'',''),
('10000000-0000-0000-0000-000000000004','Alerta de jurisprudência como gatilho de retorno','retencao','Produto','Carlos','quantitativa','Churn mensal de 6% vs benchmark de 3%. Usuários que criam alertas têm churn 2x menor.','Base de assinantes (Metabase)','sugerir a criação de um alerta logo após a primeira busca','churn mensal','-20%','alertas criam um hábito de retorno sem esforço do usuário',9,6,5,'backlog','','',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'',''),
('10000000-0000-0000-0000-000000000005','Plano anual com destaque de economia','receita','Pricing','Ana','quantitativa','Apenas 12% escolhem plano anual. Página de preços não mostra economia em R$.','Stripe + GA4','mostrar a economia anual em reais e marcar o plano anual como recomendado','% de assinaturas anuais','+30%','ancoragem em valor absoluto facilita a decisão',6,5,9,'backlog','','',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'',''),
('10000000-0000-0000-0000-000000000006','Indicação entre advogados do mesmo escritório','referencia','Produto','Carlos','qualitativa','Tickets de suporte pedem "como adicionar meu sócio". 20% das contas têm mais de um usuário informal.','Zendesk tags','oferecer 1 mês grátis para quem convidar um colega do escritório','convites enviados por conta ativa','+40%','advogados trabalham em equipe e já compartilham login',7,4,6,'concluido','Sem programa de indicação','Banner de convite com 1 mês grátis',3000,'2026-09-01','2026-09-29',1480,44,1502,49,'inconclusivo','Diferença pequena e sem significância. O incentivo financeiro não pareceu ser a barreira.','Entrevistar contas com mais de um usuário para entender a barreira real.');

INSERT INTO public.experiment_metrics (experiment_id, name, control_value, variant_value, unit) VALUES
('10000000-0000-0000-0000-000000000001','Tempo médio na página',48,63,'s'),
('10000000-0000-0000-0000-000000000001','Taxa de rejeição',61,54,'%'),
('10000000-0000-0000-0000-000000000006','Convites por conta',0.4,0.5,'');