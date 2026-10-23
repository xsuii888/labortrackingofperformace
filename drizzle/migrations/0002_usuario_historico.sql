CREATE TABLE public.usuario_historico (
  usuario text PRIMARY KEY,
  registro text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.usuario_historico TO anon, authenticated;
GRANT ALL ON public.usuario_historico TO service_role;
ALTER TABLE public.usuario_historico ENABLE ROW LEVEL SECURITY;
CREATE POLICY usuario_historico_read ON public.usuario_historico FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY usuario_historico_write ON public.usuario_historico FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY usuario_historico_upd ON public.usuario_historico FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
INSERT INTO public.usuario_historico (usuario, registro)
SELECT DISTINCT ON (u) u, r FROM (
  SELECT upper(trim(usuario)) u, upper(trim(registro)) r FROM public.user_maintenance WHERE coalesce(registro,'')<>'' AND coalesce(usuario,'')<>''
  UNION ALL
  SELECT upper(trim(usuario)), upper(trim(registro)) FROM public.abs_head_count WHERE coalesce(registro,'')<>'' AND coalesce(usuario,'')<>''
) s ORDER BY u
ON CONFLICT DO NOTHING;