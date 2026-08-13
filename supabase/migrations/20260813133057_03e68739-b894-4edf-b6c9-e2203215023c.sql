ALTER TABLE public.user_maintenance ADD COLUMN IF NOT EXISTS registro text NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS user_maintenance_registro_idx ON public.user_maintenance (registro);