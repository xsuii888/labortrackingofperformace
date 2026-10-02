CREATE OR REPLACE FUNCTION public.primeiro_lancamento_por_usuario()
RETURNS TABLE(usuario text, dia date)
LANGUAGE sql STABLE SET search_path = public
AS $$ SELECT usuario, min(dia) FROM public.report_summary GROUP BY usuario $$;
GRANT EXECUTE ON FUNCTION public.primeiro_lancamento_por_usuario() TO anon, authenticated, service_role;