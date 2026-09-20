CREATE TABLE public.access_requests (
  email text PRIMARY KEY,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovado', 'recusado')),
  aprovado_em timestamptz,
  recusado_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.access_requests TO service_role;

ALTER TABLE public.access_requests ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER access_requests_updated_at
  BEFORE UPDATE ON public.access_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.access_requests (email, status, aprovado_em, created_at, updated_at)
SELECT lower(email),
       CASE WHEN status_acesso IN ('pendente', 'aprovado', 'recusado') THEN status_acesso ELSE 'pendente' END,
       aprovado_em,
       created_at,
       updated_at
FROM public.profiles
ON CONFLICT (email) DO UPDATE SET
  status = EXCLUDED.status,
  aprovado_em = EXCLUDED.aprovado_em,
  updated_at = EXCLUDED.updated_at;

INSERT INTO public.access_requests (email, status, aprovado_em)
VALUES
  ('isaac.silva@dhl.com', 'aprovado', now()),
  ('vinicius.alves@dhl.com', 'aprovado', now())
ON CONFLICT (email) DO UPDATE SET
  status = 'aprovado',
  aprovado_em = COALESCE(public.access_requests.aprovado_em, now()),
  recusado_em = NULL,
  updated_at = now();