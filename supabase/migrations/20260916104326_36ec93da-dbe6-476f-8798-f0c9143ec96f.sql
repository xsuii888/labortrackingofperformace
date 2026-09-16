ALTER TABLE public.abs_head_count
ADD COLUMN data_inicio date DEFAULT CURRENT_DATE;

COMMENT ON COLUMN public.abs_head_count.data_inicio IS
'Data a partir da qual o colaborador passa a integrar os cálculos; NULL preserva todo o histórico anterior.';