CREATE TABLE public.topicos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid REFERENCES public.topicos(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  resposta text NOT NULL DEFAULT '',
  ordem integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.topicos TO anon, authenticated;
GRANT ALL ON public.topicos TO service_role;
ALTER TABLE public.topicos ENABLE ROW LEVEL SECURITY;
CREATE POLICY topicos_open_all ON public.topicos FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);