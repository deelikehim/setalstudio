CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  display_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own profile read" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Own profile update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.restrict_signup_emails()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF lower(NEW.email) NOT IN ('divineagbonkhina@gmail.com','agbonkhinadivine@gmail.com') THEN
    RAISE EXCEPTION 'Sign-up is not allowed for this email';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER restrict_signup_emails BEFORE INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.restrict_signup_emails();

CREATE OR REPLACE FUNCTION public.handle_new_admin_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email) VALUES (NEW.id, NEW.email) ON CONFLICT DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created_admin AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_admin_user();

GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

CREATE TABLE public.portfolio_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  client text NOT NULL,
  title text NOT NULL DEFAULT '',
  project_type text NOT NULL DEFAULT 'Website',
  category text NOT NULL DEFAULT '',
  year text NOT NULL DEFAULT '',
  image_url text,
  url text,
  span text NOT NULL DEFAULT 'md:col-span-5',
  home_position integer,
  work_position integer,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.portfolio_projects TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.portfolio_projects TO authenticated;
GRANT ALL ON public.portfolio_projects TO service_role;
ALTER TABLE public.portfolio_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads published" ON public.portfolio_projects FOR SELECT TO anon, authenticated USING (is_published OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins insert" ON public.portfolio_projects FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update" ON public.portfolio_projects FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete" ON public.portfolio_projects FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.portfolio_projects (slug, client, title, project_type, category, year, url, span, home_position, work_position) VALUES
('ojb-architects','OJB Architects','Architecture shaped around people and place','Website','Website / Architecture','2026','https://ojbarchitects.pages.dev/','md:col-span-7 md:row-span-2',1,1),
('barkyardspot','Barkyard Spot','A standout lounge experience','Website','Website / Lifestyle','2025','https://barkyardspot.lovable.app','md:col-span-7 md:row-span-2',2,2),
('climaxclub','Climax Club','A private members experience','Website','Website / Lifestyle','2025','https://climaxclub-zdvqacav.manus.space','md:col-span-5',3,3),
('westfield','Westfield Business School','Educating Principled Leaders','Website','Website / Education','2026','https://westfield.lovable.app','md:col-span-5',4,4),
('nbtiblog','NBTI Journal','Field notes from Nigeria''s incubation network','Website','Website / Blog','2026','https://nbtiblog.lovable.app','md:col-span-4',5,5),
('technology-incubation-centre','Technology Incubation Centre Lagos','Innovate. Connect. Grow.','Website','Website / Innovation','2026','https://technologyincubationcenter.lovable.app/','md:col-span-3',6,6),
('setal-studio','SETAL Studio','A digital home for the studio','Website','Website / Studio','2026','https://setalstudio.pages.dev/','md:col-span-5',NULL,7);

CREATE POLICY "Anyone views portfolio images" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'portfolio');
CREATE POLICY "Admins upload portfolio images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'portfolio' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete portfolio images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'portfolio' AND public.has_role(auth.uid(), 'admin'));