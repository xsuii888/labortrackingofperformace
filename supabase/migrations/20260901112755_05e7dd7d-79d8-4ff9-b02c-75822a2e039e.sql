CREATE TABLE public.cultura_base (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  base text NOT NULL,
  operacao text NOT NULL DEFAULT '',
  filial text NOT NULL DEFAULT '',
  dia date,
  dados jsonb NOT NULL DEFAULT '{}'::jsonb,
  arquivo text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.cultura_base TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cultura_base TO anon;
GRANT ALL ON public.cultura_base TO service_role;

ALTER TABLE public.cultura_base ENABLE ROW LEVEL SECURITY;

CREATE POLICY cultura_base_open_all ON public.cultura_base FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER cultura_base_updated_at BEFORE UPDATE ON public.cultura_base
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX cultura_base_base_dia_idx ON public.cultura_base (base, dia);