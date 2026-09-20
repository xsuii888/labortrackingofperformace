CREATE POLICY access_requests_service_role_all ON public.access_requests
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);