CREATE TABLE public.usuario_vigencia (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 registro text NOT NULL,
 usuario text NOT NULL,
 inicio date NOT NULL DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date),
 unique (registro, inicio)
);
GRANT SELECT ON public.usuario_vigencia TO anon, authenticated;
GRANT ALL ON public.usuario_vigencia TO service_role;
ALTER TABLE public.usuario_vigencia ENABLE ROW LEVEL SECURITY;
CREATE POLICY usuario_vigencia_read ON public.usuario_vigencia FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.usuario_vigencia (registro, usuario, inicio)
SELECT DISTINCT ON (r) r, u, DATE '0001-01-01' FROM (
 SELECT upper(regexp_replace(trim(registro), '[^a-zA-Z0-9]', '', 'g')) r, upper(trim(usuario)) u, 1 priority, updated_at ts FROM public.user_maintenance WHERE coalesce(trim(registro),'')<>'' AND coalesce(trim(usuario),'')<>''
 UNION ALL
 SELECT upper(regexp_replace(trim(registro), '[^a-zA-Z0-9]', '', 'g')), upper(trim(usuario)), 2, created_at FROM public.abs_head_count WHERE coalesce(trim(registro),'')<>'' AND coalesce(trim(usuario),'')<>''
) s WHERE r<>'' ORDER BY r, priority, ts DESC;
CREATE OR REPLACE FUNCTION public.registrar_usuario_vigencia() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE reg text; us text; anterior text; dia date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
 reg := upper(regexp_replace(trim(coalesce(NEW.registro,'')), '[^a-zA-Z0-9]', '', 'g'));
 us := upper(trim(coalesce(NEW.usuario,'')));
 IF reg = '' OR us = '' THEN RETURN NEW; END IF;
 IF TG_OP = 'UPDATE' THEN
   IF upper(trim(coalesce(OLD.usuario,''))) = us AND upper(regexp_replace(trim(coalesce(OLD.registro,'')), '[^a-zA-Z0-9]', '', 'g')) = reg THEN RETURN NEW; END IF;
 END IF;
 SELECT usuario INTO anterior FROM public.usuario_vigencia WHERE registro = reg ORDER BY inicio DESC LIMIT 1;
 IF anterior IS NULL THEN
   IF TG_OP = 'UPDATE' AND coalesce(trim(OLD.usuario),'')<>'' THEN
     INSERT INTO public.usuario_vigencia (registro,usuario,inicio) VALUES (reg, upper(trim(OLD.usuario)), DATE '0001-01-01') ON CONFLICT DO NOTHING;
   ELSE
     INSERT INTO public.usuario_vigencia (registro,usuario,inicio) VALUES (reg,us,DATE '0001-01-01') ON CONFLICT DO NOTHING;
   END IF;
 END IF;
 IF anterior IS DISTINCT FROM us THEN
   INSERT INTO public.usuario_vigencia (registro,usuario,inicio) VALUES (reg,us,dia)
   ON CONFLICT (registro,inicio) DO UPDATE SET usuario = EXCLUDED.usuario;
 END IF;
 INSERT INTO public.usuario_historico (usuario,registro) VALUES (us,reg) ON CONFLICT DO NOTHING;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.registrar_usuario_vigencia() FROM PUBLIC;
CREATE TRIGGER user_maintenance_vigencia AFTER INSERT OR UPDATE OF usuario, registro ON public.user_maintenance FOR EACH ROW EXECUTE FUNCTION public.registrar_usuario_vigencia();
CREATE TRIGGER abs_head_count_vigencia AFTER INSERT OR UPDATE OF usuario, registro ON public.abs_head_count FOR EACH ROW EXECUTE FUNCTION public.registrar_usuario_vigencia();