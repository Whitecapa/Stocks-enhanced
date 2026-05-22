-- =============================================
-- PREDISTOX — Supabase Setup SQL
-- Run this in: supabase.com/dashboard/project/txwdwsrumqclwvnbtdta/sql/new
-- =============================================

-- 1. TABLES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  role TEXT DEFAULT 'user',
  stoks INTEGER DEFAULT 3,
  plan TEXT DEFAULT 'free',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  ticker TEXT NOT NULL,
  action TEXT,
  confidence REAL,
  result JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ROW LEVEL SECURITY
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;

-- Profiles: users read/update own
CREATE POLICY "users_read_own_profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "users_update_own_profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Analyses: users read/insert own
CREATE POLICY "users_read_own_analyses" ON public.analyses
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users_insert_analyses" ON public.analyses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 3. AUTO-CREATE PROFILE ON SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role, stoks, plan)
  VALUES (
    NEW.id,
    NEW.email,
    CASE WHEN NEW.email = 'whitecap@gmail.com' THEN 'admin' ELSE 'user' END,
    CASE WHEN NEW.email = 'whitecap@gmail.com' THEN 999999 ELSE 3 END,
    CASE WHEN NEW.email = 'whitecap@gmail.com' THEN 'enterprise' ELSE 'free' END
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Done! Now go to Authentication > Users and create:
-- Admin: whitecap@gmail.com / capa1234$$$
-- User:  user@gmail.com / user1234$$$
-- Or just register through the Predistox website.
