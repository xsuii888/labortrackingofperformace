ALTER TABLE public.cultura_base
  ADD COLUMN IF NOT EXISTS usuario_lms text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS user_norm text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS semana_dados text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS valido text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS completed_on text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS completed_by text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS gestor text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS cultura_base_base_semana_idx ON public.cultura_base (base, semana_dados);