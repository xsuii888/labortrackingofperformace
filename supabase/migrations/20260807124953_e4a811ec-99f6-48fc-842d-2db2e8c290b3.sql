CREATE TABLE public.user_maintenance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario text NOT NULL,
  user_norm text NOT NULL,
  gestor text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (usuario)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_maintenance TO anon, authenticated;
GRANT ALL ON public.user_maintenance TO service_role;
ALTER TABLE public.user_maintenance ENABLE ROW LEVEL SECURITY;
CREATE POLICY user_maintenance_all ON public.user_maintenance FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.report_summary (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dia date NOT NULL,
  usuario text NOT NULL,
  user_norm text NOT NULL,
  lancamento text NOT NULL,
  tempo_sem_lunch_seg integer,
  tempo_com_lunch_seg integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX report_summary_dia_idx ON public.report_summary (dia);
CREATE INDEX report_summary_user_idx ON public.report_summary (user_norm);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.report_summary TO anon, authenticated;
GRANT ALL ON public.report_summary TO service_role;
ALTER TABLE public.report_summary ENABLE ROW LEVEL SECURITY;
CREATE POLICY report_summary_all ON public.report_summary FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.abs_head_count (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registro text NOT NULL,
  nome text NOT NULL DEFAULT '',
  nome_norm text NOT NULL DEFAULT '',
  gestor text NOT NULL DEFAULT '',
  filial text NOT NULL DEFAULT '',
  cargo text NOT NULL DEFAULT '',
  turno text NOT NULL DEFAULT '',
  escala text NOT NULL DEFAULT '',
  usuario text NOT NULL DEFAULT '',
  user_norm text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (registro)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.abs_head_count TO anon, authenticated;
GRANT ALL ON public.abs_head_count TO service_role;
ALTER TABLE public.abs_head_count ENABLE ROW LEVEL SECURITY;
CREATE POLICY abs_head_count_all ON public.abs_head_count FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.abs_ausencia (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registro text NOT NULL DEFAULT '',
  nome text NOT NULL DEFAULT '',
  nome_norm text NOT NULL DEFAULT '',
  cargo text NOT NULL DEFAULT '',
  gestor text NOT NULL DEFAULT '',
  motivo text NOT NULL DEFAULT '',
  turno text NOT NULL DEFAULT '',
  filial text NOT NULL DEFAULT '',
  dia date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX abs_ausencia_dia_idx ON public.abs_ausencia (dia);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.abs_ausencia TO anon, authenticated;
GRANT ALL ON public.abs_ausencia TO service_role;
ALTER TABLE public.abs_ausencia ENABLE ROW LEVEL SECURITY;
CREATE POLICY abs_ausencia_all ON public.abs_ausencia FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.importacoes_adm (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  base text NOT NULL,
  arquivo text NOT NULL DEFAULT '',
  arquivo_hash text NOT NULL DEFAULT '',
  aba text NOT NULL DEFAULT '',
  linhas integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'sucesso',
  mensagem text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX importacoes_adm_base_idx ON public.importacoes_adm (base, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.importacoes_adm TO anon, authenticated;
GRANT ALL ON public.importacoes_adm TO service_role;
ALTER TABLE public.importacoes_adm ENABLE ROW LEVEL SECURITY;
CREATE POLICY importacoes_adm_all ON public.importacoes_adm FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$
LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER user_maintenance_updated_at BEFORE UPDATE ON public.user_maintenance
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER abs_head_count_updated_at BEFORE UPDATE ON public.abs_head_count
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.abs_head_count (registro, nome, nome_norm, gestor, filial, cargo, turno, escala, usuario, user_norm)
SELECT h.matricula, h.nome, upper(h.nome), h.gestor, h.filial, h.cargo, h.turno, 'SEG A SEX', h.user_lms, upper(h.user_lms)
FROM public.head_count h
ON CONFLICT (registro) DO NOTHING;

INSERT INTO public.user_maintenance (usuario, user_norm, gestor, status)
SELECT h.user_lms, upper(h.user_lms), h.gestor, h.status FROM public.head_count h
ON CONFLICT (usuario) DO NOTHING;

INSERT INTO public.report_summary (dia, usuario, user_norm, lancamento, tempo_sem_lunch_seg, tempo_com_lunch_seg)
SELECT l.data, l.user_lms, upper(l.user_lms), l.atividade, l.total_seg, l.jnpdbrk_seg
FROM public.lms_entries l;

INSERT INTO public.abs_ausencia (registro, nome, nome_norm, cargo, gestor, motivo, turno, filial, dia)
SELECT coalesce(h.matricula,''), coalesce(h.nome,''), upper(coalesce(h.nome,'')), coalesce(h.cargo,''), coalesce(h.gestor,''), coalesce(a.motivo,'Ausente'), coalesce(h.turno,''), coalesce(h.filial,''), a.data
FROM public.abs_plus a LEFT JOIN public.head_count h ON h.user_lms = a.user_lms
WHERE a.presente = false;