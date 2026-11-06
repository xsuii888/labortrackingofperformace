CREATE TABLE public.externos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registro text NOT NULL UNIQUE,
  nome text NOT NULL DEFAULT '',
  filial text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.externos TO anon, authenticated;
GRANT ALL ON public.externos TO service_role;
ALTER TABLE public.externos ENABLE ROW LEVEL SECURITY;
CREATE POLICY externos_open_all ON public.externos FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);