CREATE OR REPLACE FUNCTION public.primeiro_lancamento_por_usuario()
 RETURNS TABLE(usuario text, dia date)
 LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$ SELECT usuario, min(dia) FROM public.report_summary WHERE dia >= DATE '2020-01-01' GROUP BY usuario $function$;