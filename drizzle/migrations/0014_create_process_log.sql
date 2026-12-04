CREATE TABLE public.process_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  arquivo text NOT NULL,
  arquivo_hash text NOT NULL,
  linha integer NOT NULL,
  classificacao text NOT NULL CHECK (classificacao IN ('Jobcode mapping erro', 'User erro', 'Schedule erro')),
  erro text NOT NULL,
  informacao text NOT NULL DEFAULT '',
  usuario text NOT NULL DEFAULT '',
  codigo_filial text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.process_log TO service_role;

ALTER TABLE public.process_log ENABLE ROW LEVEL SECURITY;

CREATE INDEX process_log_created_at_idx ON public.process_log (created_at DESC);
CREATE INDEX process_log_classificacao_idx ON public.process_log (classificacao);
CREATE INDEX process_log_codigo_filial_idx ON public.process_log (codigo_filial);

CREATE TABLE public.process_log_filiais (
  codigo text PRIMARY KEY,
  filial text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.process_log_filiais TO service_role;

ALTER TABLE public.process_log_filiais ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.process_log IS 'Erros reconhecidos do Process log, importados das colunas H, K e L. Acesso somente pela sessão ADM.';
COMMENT ON TABLE public.process_log_filiais IS 'Conversão dos códigos BR_ do Process log para as filiais. Acesso somente pela sessão ADM.';