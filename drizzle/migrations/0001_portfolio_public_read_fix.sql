DROP POLICY "Public reads published" ON public.portfolio_projects;
CREATE POLICY "Visitors read published" ON public.portfolio_projects FOR SELECT TO anon USING (is_published);
CREATE POLICY "Signed-in read" ON public.portfolio_projects FOR SELECT TO authenticated USING (is_published OR public.has_role(auth.uid(), 'admin'));