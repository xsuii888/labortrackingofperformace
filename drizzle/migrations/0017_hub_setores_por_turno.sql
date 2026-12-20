CREATE TABLE public.hub_setores (gestor text NOT NULL, turno text NOT NULL CHECK (turno IN ('1º TURNO','2º TURNO','3º TURNO')), setor text NOT NULL CHECK (setor IN ('','INBOUND','OUTBOUND','LR','AUTOMOTIVO')), PRIMARY KEY (gestor, turno));
GRANT ALL ON public.hub_setores TO service_role;
REVOKE ALL ON public.hub_setores FROM anon, authenticated;
ALTER TABLE public.hub_setores ENABLE ROW LEVEL SECURITY;