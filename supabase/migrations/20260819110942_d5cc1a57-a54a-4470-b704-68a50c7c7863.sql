-- 1. Cadastro liberado: qualquer e-mail pode criar conta, mas fica pendente
DROP TRIGGER IF EXISTS on_auth_user_allowlist ON auth.users;
DROP FUNCTION IF EXISTS public.bloqueia_cadastro_nao_autorizado();

-- 2. Campos de aprovação no perfil
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS senha_definida boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS status_acesso text NOT NULL DEFAULT 'pendente',
  ADD COLUMN IF NOT EXISTS aprovado_por uuid,
  ADD COLUMN IF NOT EXISTS aprovado_em timestamptz;

UPDATE public.profiles SET status_acesso = 'aprovado'
WHERE lower(email) IN ('isaac.silva@dhl.com','vinicius.alves@dhl.com');

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_admin boolean := lower(NEW.email) IN ('isaac.silva@dhl.com','vinicius.alves@dhl.com');
BEGIN
  INSERT INTO public.profiles (id, email, nome, status_acesso, senha_definida)
  VALUES (
    NEW.id,
    lower(NEW.email),
    COALESCE(NEW.raw_user_meta_data ->> 'nome', ''),
    CASE WHEN v_admin THEN 'aprovado' ELSE 'pendente' END,
    NOT v_admin
  )
  ON CONFLICT (id) DO NOTHING;

  IF v_admin THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$function$;

-- 3. Políticas: administradores gerenciam perfis e papéis
DROP POLICY IF EXISTS profiles_select_admin ON public.profiles;
CREATE POLICY profiles_select_admin ON public.profiles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS profiles_update_admin ON public.profiles;
CREATE POLICY profiles_update_admin ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS user_roles_select_admin ON public.user_roles;
CREATE POLICY user_roles_select_admin ON public.user_roles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS user_roles_insert_admin ON public.user_roles;
CREATE POLICY user_roles_insert_admin ON public.user_roles
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS user_roles_delete_admin ON public.user_roles;
CREATE POLICY user_roles_delete_admin ON public.user_roles
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
GRANT ALL ON public.user_roles TO service_role;

-- 4. Colaboradores removidos da base
CREATE TABLE IF NOT EXISTS public.colaboradores_removidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registro text NOT NULL UNIQUE,
  nome text NOT NULL DEFAULT '',
  filial text NOT NULL DEFAULT '',
  cargo text NOT NULL DEFAULT '',
  motivo text NOT NULL DEFAULT '',
  removido_por uuid,
  removido_email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.colaboradores_removidos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.colaboradores_removidos TO authenticated;
GRANT ALL ON public.colaboradores_removidos TO service_role;

ALTER TABLE public.colaboradores_removidos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS colab_removidos_read ON public.colaboradores_removidos;
CREATE POLICY colab_removidos_read ON public.colaboradores_removidos
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS colab_removidos_write ON public.colaboradores_removidos;
CREATE POLICY colab_removidos_write ON public.colaboradores_removidos
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS colaboradores_removidos_updated_at ON public.colaboradores_removidos;
CREATE TRIGGER colaboradores_removidos_updated_at
  BEFORE UPDATE ON public.colaboradores_removidos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();