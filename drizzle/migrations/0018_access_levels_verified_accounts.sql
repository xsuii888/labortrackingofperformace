CREATE TABLE public.access_levels (email text PRIMARY KEY REFERENCES public.access_requests(email) ON DELETE CASCADE, role public.app_role NOT NULL DEFAULT 'user');
GRANT ALL ON public.access_levels TO service_role;
REVOKE ALL ON public.access_levels FROM anon, authenticated;
ALTER TABLE public.access_levels ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.sync_access_role_for_email(target_email text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 DELETE FROM public.user_roles r USING auth.users u WHERE r.user_id=u.id AND lower(u.email)=lower(target_email) AND r.role='admin';
 INSERT INTO public.user_roles(user_id,role)
 SELECT u.id,'admin'::public.app_role FROM auth.users u JOIN public.access_requests a ON a.email=lower(u.email) JOIN public.access_levels l ON l.email=a.email
 WHERE a.email=lower(target_email) AND a.status='aprovado' AND l.role='admin' AND u.email_confirmed_at IS NOT NULL
 ON CONFLICT(user_id,role) DO NOTHING;
END; $$;
REVOKE ALL ON FUNCTION public.sync_access_role_for_email(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sync_access_role_for_email(text) TO service_role;
CREATE OR REPLACE FUNCTION public.sync_access_role_trigger() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN PERFORM public.sync_access_role_for_email(NEW.email); RETURN NEW; END; $$;
REVOKE ALL ON FUNCTION public.sync_access_role_trigger() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER access_levels_sync AFTER INSERT OR UPDATE ON public.access_levels FOR EACH ROW EXECUTE FUNCTION public.sync_access_role_trigger();
CREATE TRIGGER access_status_sync AFTER UPDATE OF status ON public.access_requests FOR EACH ROW EXECUTE FUNCTION public.sync_access_role_trigger();
CREATE TRIGGER auth_verified_access_insert AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.sync_access_role_trigger();
CREATE TRIGGER auth_verified_access_update AFTER UPDATE OF email_confirmed_at,email ON auth.users FOR EACH ROW EXECUTE FUNCTION public.sync_access_role_trigger();
INSERT INTO public.access_levels(email,role) SELECT email,'user'::public.app_role FROM public.access_requests;
INSERT INTO public.access_requests(email,status,aprovado_em) VALUES ('isaac.almeidasilva@dhl.com','aprovado',now()),('vinicius.alves@dhl.com','aprovado',now()),('cecilia.rocha1@dhl.com','aprovado',now()) ON CONFLICT(email) DO UPDATE SET status='aprovado',aprovado_em=coalesce(public.access_requests.aprovado_em,now());
INSERT INTO public.access_levels(email,role) VALUES ('isaac.almeidasilva@dhl.com','admin'),('vinicius.alves@dhl.com','admin'),('cecilia.rocha1@dhl.com','admin') ON CONFLICT(email) DO UPDATE SET role='admin';