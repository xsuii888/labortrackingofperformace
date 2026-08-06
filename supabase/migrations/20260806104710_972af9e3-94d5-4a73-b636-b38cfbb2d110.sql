CREATE TABLE public.gestores_base (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_norm text NOT NULL UNIQUE,
  usuario text NOT NULL,
  matricula text,
  nome text,
  gestor_hc text,
  gestor_lms text,
  gestor_abs text,
  dia_ausente date,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gestores_base TO anon, authenticated;
GRANT ALL ON public.gestores_base TO service_role;
ALTER TABLE public.gestores_base ENABLE ROW LEVEL SECURITY;
CREATE POLICY gestores_base_all ON public.gestores_base FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

UPDATE public.head_count SET regiao = 'NONECO' WHERE regiao ILIKE 'Nordeste%';