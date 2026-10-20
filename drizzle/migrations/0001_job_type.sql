CREATE TABLE public.job_type (
  job text PRIMARY KEY,
  tipo text NOT NULL CHECK (tipo IN ('DIRETO','INDIRETO')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_type TO anon, authenticated;
GRANT ALL ON public.job_type TO service_role;
ALTER TABLE public.job_type ENABLE ROW LEVEL SECURITY;
CREATE POLICY job_type_open_all ON public.job_type FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);