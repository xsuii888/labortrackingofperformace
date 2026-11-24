DROP POLICY IF EXISTS topicos_open_all ON public.topicos;
REVOKE INSERT, UPDATE, DELETE ON public.topicos FROM anon, authenticated;
GRANT SELECT ON public.topicos TO anon, authenticated;
GRANT ALL ON public.topicos TO service_role;
CREATE POLICY topicos_read ON public.topicos FOR SELECT TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, email, nome, status_acesso, senha_definida)
  VALUES (NEW.id, lower(NEW.email), COALESCE(NEW.raw_user_meta_data ->> 'nome', ''), 'pendente', true)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$function$;