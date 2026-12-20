DROP POLICY IF EXISTS job_type_open_all ON public.job_type;
DROP POLICY IF EXISTS report_summary_open_all ON public.report_summary;
DROP POLICY IF EXISTS head_count_open_all ON public.head_count;
DROP POLICY IF EXISTS user_maintenance_open_all ON public.user_maintenance;
DROP POLICY IF EXISTS importacoes_open_all ON public.importacoes;
DROP POLICY IF EXISTS importacoes_adm_open_all ON public.importacoes_adm;
DROP POLICY IF EXISTS abs_plus_open_all ON public.abs_plus;
DROP POLICY IF EXISTS colaboradores_removidos_open_all ON public.colaboradores_removidos;
DROP POLICY IF EXISTS abonos_open_all ON public.abonos;
DROP POLICY IF EXISTS gestores_base_open_all ON public.gestores_base;
DROP POLICY IF EXISTS cultura_base_open_all ON public.cultura_base;
DROP POLICY IF EXISTS usuario_historico_read ON public.usuario_historico;
DROP POLICY IF EXISTS usuario_historico_write ON public.usuario_historico;
DROP POLICY IF EXISTS abs_ausencia_open_all ON public.abs_ausencia;
DROP POLICY IF EXISTS usuario_vigencia_read ON public.usuario_vigencia;
DROP POLICY IF EXISTS lms_entries_open_all ON public.lms_entries;
DROP POLICY IF EXISTS abs_head_count_open_all ON public.abs_head_count;

REVOKE ALL ON TABLE
  public.job_type,
  public.report_summary,
  public.head_count,
  public.user_maintenance,
  public.importacoes,
  public.importacoes_adm,
  public.abs_plus,
  public.colaboradores_removidos,
  public.abonos,
  public.gestores_base,
  public.cultura_base,
  public.usuario_historico,
  public.abs_ausencia,
  public.usuario_vigencia,
  public.lms_entries,
  public.abs_head_count
FROM anon, authenticated;

GRANT ALL ON TABLE
  public.job_type,
  public.report_summary,
  public.head_count,
  public.user_maintenance,
  public.importacoes,
  public.importacoes_adm,
  public.abs_plus,
  public.colaboradores_removidos,
  public.abonos,
  public.gestores_base,
  public.cultura_base,
  public.usuario_historico,
  public.abs_ausencia,
  public.usuario_vigencia,
  public.lms_entries,
  public.abs_head_count
TO service_role;

REVOKE ALL ON FUNCTION public.primeiro_lancamento_por_usuario() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.primeiro_lancamento_por_usuario() TO service_role;