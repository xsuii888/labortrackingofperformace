DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['abs_ausencia','abs_head_count','abs_plus','gestores_base','head_count','lms_entries','report_summary','user_maintenance','colaboradores_removidos','importacoes','importacoes_adm']
  LOOP
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name=t) THEN
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO anon, authenticated', t);
      EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t||'_open_all', t);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true)', t||'_open_all', t);
    END IF;
  END LOOP;
END $$;