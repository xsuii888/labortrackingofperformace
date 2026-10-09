CREATE TABLE public.abonos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dia date NOT NULL,
  registro text NOT NULL,
  atividade text NOT NULL CHECK (atividade IN ('ISTART','PAUSA','LUNCH','IEND')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (dia, registro, atividade)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.abonos TO anon, authenticated;
GRANT ALL ON public.abonos TO service_role;
ALTER TABLE public.abonos ENABLE ROW LEVEL SECURITY;
CREATE POLICY abonos_open_all ON public.abonos FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);