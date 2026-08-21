-- abs_ausencia
DROP POLICY IF EXISTS abs_ausencia_read ON public.abs_ausencia;
DROP POLICY IF EXISTS abs_ausencia_write ON public.abs_ausencia;
REVOKE ALL ON public.abs_ausencia FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.abs_ausencia TO authenticated;
GRANT ALL ON public.abs_ausencia TO service_role;
CREATE POLICY abs_ausencia_auth_all ON public.abs_ausencia FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- abs_head_count
DROP POLICY IF EXISTS abs_head_count_read ON public.abs_head_count;
DROP POLICY IF EXISTS abs_head_count_write ON public.abs_head_count;
REVOKE ALL ON public.abs_head_count FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.abs_head_count TO authenticated;
GRANT ALL ON public.abs_head_count TO service_role;
CREATE POLICY abs_head_count_auth_all ON public.abs_head_count FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- abs_plus
DROP POLICY IF EXISTS abs_plus_all ON public.abs_plus;
REVOKE ALL ON public.abs_plus FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.abs_plus TO authenticated;
GRANT ALL ON public.abs_plus TO service_role;
CREATE POLICY abs_plus_auth_all ON public.abs_plus FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- colaboradores_removidos (admin only)
DROP POLICY IF EXISTS colab_removidos_read ON public.colaboradores_removidos;
REVOKE ALL ON public.colaboradores_removidos FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.colaboradores_removidos TO authenticated;
GRANT ALL ON public.colaboradores_removidos TO service_role;
CREATE POLICY colab_removidos_read_admin ON public.colaboradores_removidos FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- gestores_base
DROP POLICY IF EXISTS gestores_base_all ON public.gestores_base;
REVOKE ALL ON public.gestores_base FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gestores_base TO authenticated;
GRANT ALL ON public.gestores_base TO service_role;
CREATE POLICY gestores_base_auth_all ON public.gestores_base FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- head_count
DROP POLICY IF EXISTS head_count_all ON public.head_count;
REVOKE ALL ON public.head_count FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.head_count TO authenticated;
GRANT ALL ON public.head_count TO service_role;
CREATE POLICY head_count_auth_all ON public.head_count FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- lms_entries
DROP POLICY IF EXISTS lms_entries_all ON public.lms_entries;
REVOKE ALL ON public.lms_entries FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lms_entries TO authenticated;
GRANT ALL ON public.lms_entries TO service_role;
CREATE POLICY lms_entries_auth_all ON public.lms_entries FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- report_summary
DROP POLICY IF EXISTS report_summary_read ON public.report_summary;
DROP POLICY IF EXISTS report_summary_write ON public.report_summary;
REVOKE ALL ON public.report_summary FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.report_summary TO authenticated;
GRANT ALL ON public.report_summary TO service_role;
CREATE POLICY report_summary_auth_all ON public.report_summary FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- user_maintenance
DROP POLICY IF EXISTS user_maintenance_read ON public.user_maintenance;
DROP POLICY IF EXISTS user_maintenance_write ON public.user_maintenance;
REVOKE ALL ON public.user_maintenance FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_maintenance TO authenticated;
GRANT ALL ON public.user_maintenance TO service_role;
CREATE POLICY user_maintenance_auth_all ON public.user_maintenance FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- importacoes (admin only)
DROP POLICY IF EXISTS importacoes_all ON public.importacoes;
REVOKE ALL ON public.importacoes FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.importacoes TO authenticated;
GRANT ALL ON public.importacoes TO service_role;
CREATE POLICY importacoes_admin_all ON public.importacoes FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- importacoes_adm (admin only)
DROP POLICY IF EXISTS importacoes_adm_read ON public.importacoes_adm;
DROP POLICY IF EXISTS importacoes_adm_write ON public.importacoes_adm;
REVOKE ALL ON public.importacoes_adm FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.importacoes_adm TO authenticated;
GRANT ALL ON public.importacoes_adm TO service_role;
CREATE POLICY importacoes_adm_admin_all ON public.importacoes_adm FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));