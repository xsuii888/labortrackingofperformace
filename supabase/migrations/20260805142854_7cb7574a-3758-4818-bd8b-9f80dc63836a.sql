
CREATE TABLE public.head_count (
  id uuid primary key default gen_random_uuid(),
  matricula text not null,
  user_lms text not null unique,
  nome text not null,
  gestor text not null default '',
  cargo text not null default '',
  filial text not null,
  regiao text not null,
  turno text not null default '',
  status text not null default 'Ativo',
  created_at timestamptz not null default now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.head_count TO anon, authenticated;
GRANT ALL ON public.head_count TO service_role;
ALTER TABLE public.head_count ENABLE ROW LEVEL SECURITY;
CREATE POLICY "head_count_all" ON public.head_count FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.lms_entries (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  user_lms text not null,
  atividade text not null,
  total_seg integer,
  jnpdbrk_seg integer,
  created_at timestamptz not null default now()
);
CREATE INDEX lms_entries_data_idx ON public.lms_entries (data);
CREATE INDEX lms_entries_data_user_idx ON public.lms_entries (data, user_lms);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lms_entries TO anon, authenticated;
GRANT ALL ON public.lms_entries TO service_role;
ALTER TABLE public.lms_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lms_entries_all" ON public.lms_entries FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.abs_plus (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  user_lms text not null,
  presente boolean not null default true,
  motivo text,
  created_at timestamptz not null default now(),
  unique (data, user_lms)
);
CREATE INDEX abs_plus_data_idx ON public.abs_plus (data);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.abs_plus TO anon, authenticated;
GRANT ALL ON public.abs_plus TO service_role;
ALTER TABLE public.abs_plus ENABLE ROW LEVEL SECURITY;
CREATE POLICY "abs_plus_all" ON public.abs_plus FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.importacoes (
  id uuid primary key default gen_random_uuid(),
  base text not null,
  data date,
  linhas integer not null default 0,
  arquivo text,
  created_at timestamptz not null default now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.importacoes TO anon, authenticated;
GRANT ALL ON public.importacoes TO service_role;
ALTER TABLE public.importacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "importacoes_all" ON public.importacoes FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
