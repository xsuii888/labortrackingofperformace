-- 1. Perfis
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  nome text NOT NULL DEFAULT '',
  must_change_password boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Papéis
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user_roles_select_own" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

-- 3. Allowlist: apenas dois e-mails podem se cadastrar
CREATE OR REPLACE FUNCTION public.bloqueia_cadastro_nao_autorizado()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF lower(NEW.email) NOT IN ('isaac.silva@dhl.com', 'vinicius.alves@dhl.com') THEN
    RAISE EXCEPTION 'E-mail nao autorizado para este sistema';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_allowlist
  BEFORE INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.bloqueia_cadastro_nao_autorizado();

-- 4. Perfil + papel admin automáticos
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, nome)
  VALUES (NEW.id, lower(NEW.email), COALESCE(NEW.raw_user_meta_data ->> 'nome', ''))
  ON CONFLICT (id) DO NOTHING;

  IF lower(NEW.email) IN ('isaac.silva@dhl.com', 'vinicius.alves@dhl.com') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5. User Maintenance: coluna A vira Nome
ALTER TABLE public.user_maintenance ADD COLUMN IF NOT EXISTS nome text NOT NULL DEFAULT '';
ALTER TABLE public.user_maintenance ADD COLUMN IF NOT EXISTS nome_norm text NOT NULL DEFAULT '';

-- 6. Histórico das importações
ALTER TABLE public.importacoes_adm ADD COLUMN IF NOT EXISTS data_dados date;
ALTER TABLE public.importacoes_adm ADD COLUMN IF NOT EXISTS importado_por uuid;
ALTER TABLE public.importacoes_adm ADD COLUMN IF NOT EXISTS importado_email text NOT NULL DEFAULT '';

-- 7. Leitura pública, escrita apenas autenticada nas bases
DROP POLICY IF EXISTS user_maintenance_all ON public.user_maintenance;
DROP POLICY IF EXISTS report_summary_all ON public.report_summary;
DROP POLICY IF EXISTS abs_head_count_all ON public.abs_head_count;
DROP POLICY IF EXISTS abs_ausencia_all ON public.abs_ausencia;
DROP POLICY IF EXISTS importacoes_adm_all ON public.importacoes_adm;

CREATE POLICY "user_maintenance_read" ON public.user_maintenance FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "user_maintenance_write" ON public.user_maintenance FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "report_summary_read" ON public.report_summary FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "report_summary_write" ON public.report_summary FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "abs_head_count_read" ON public.abs_head_count FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "abs_head_count_write" ON public.abs_head_count FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "abs_ausencia_read" ON public.abs_ausencia FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "abs_ausencia_write" ON public.abs_ausencia FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "importacoes_adm_read" ON public.importacoes_adm FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "importacoes_adm_write" ON public.importacoes_adm FOR ALL TO authenticated USING (true) WITH CHECK (true);