
-- User Maintenance
DROP POLICY IF EXISTS user_maintenance_write ON public.user_maintenance;
CREATE POLICY user_maintenance_write ON public.user_maintenance FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_maintenance TO anon, authenticated;
GRANT ALL ON public.user_maintenance TO service_role;

-- Report Summary
DROP POLICY IF EXISTS report_summary_write ON public.report_summary;
CREATE POLICY report_summary_write ON public.report_summary FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.report_summary TO anon, authenticated;
GRANT ALL ON public.report_summary TO service_role;

-- ABS Head Count
DROP POLICY IF EXISTS abs_head_count_write ON public.abs_head_count;
CREATE POLICY abs_head_count_write ON public.abs_head_count FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.abs_head_count TO anon, authenticated;
GRANT ALL ON public.abs_head_count TO service_role;

-- ABS Ausencia
DROP POLICY IF EXISTS abs_ausencia_write ON public.abs_ausencia;
CREATE POLICY abs_ausencia_write ON public.abs_ausencia FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.abs_ausencia TO anon, authenticated;
GRANT ALL ON public.abs_ausencia TO service_role;

-- Historico de importacoes
DROP POLICY IF EXISTS importacoes_adm_write ON public.importacoes_adm;
CREATE POLICY importacoes_adm_write ON public.importacoes_adm FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.importacoes_adm TO anon, authenticated;
GRANT ALL ON public.importacoes_adm TO service_role;
