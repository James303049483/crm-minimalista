-- 1. Create Profiles Table (SaaS / Subscription Prep)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT,
    company_name TEXT,
    company_email TEXT,
    subscription_status TEXT DEFAULT 'trialing' CHECK (subscription_status IN ('active', 'inactive', 'past_due', 'trialing')),
    trial_ends_at TIMESTAMP WITH TIME ZONE DEFAULT (timezone('utc'::text, now()) + interval '7 days'),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Force add columns if table already existed before this update
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS company_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS company_email TEXT;

-- Note: Ensure `uuid-ossp` or `pgcrypto` is enabled if `gen_random_uuid()` gives issues, though modern Postgres has it natively.

-- 2. Update existing tables to link data to Auth Users
-- Add user_id to services
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
-- Add user_id to opportunities
ALTER TABLE public.opportunities ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- (The junction table `opportunity_services` inherits security implicitly through `opportunities`)

-- 3. Trigger to automatically create a profile when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, subscription_status, trial_ends_at)
  VALUES (new.id, new.email, 'trialing', (timezone('utc'::text, now()) + interval '7 days'));
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if it exists to replace it
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 4. Secure the Tables with robust Row Level Security (RLS) policies 
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Drop insecure anon policies if they exist from the previous minimal setup
DROP POLICY IF EXISTS "Allow anon read/write an all services" ON public.services;
DROP POLICY IF EXISTS "Allow anon read/write an all opportunities" ON public.opportunities;
DROP POLICY IF EXISTS "Allow anon read/write an all opp_services" ON public.opportunity_services;
DROP POLICY IF EXISTS "Allow anon read/write on all services" ON public.services;
DROP POLICY IF EXISTS "Allow anon read/write on all opportunities" ON public.opportunities;
DROP POLICY IF EXISTS "Allow anon read/write on all opp_services" ON public.opportunity_services;

-- Profiles: User can only see and update their own profile
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" 
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" 
ON public.profiles FOR UPDATE 
USING ( auth.uid() = id );

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" 
ON public.profiles FOR INSERT 
WITH CHECK ( auth.uid() = id );

-- Services: User can only see, insert, update, delete their own services
DROP POLICY IF EXISTS "Users can view own services" ON public.services;
CREATE POLICY "Users can view own services" ON public.services FOR SELECT USING ( auth.uid() = user_id );

DROP POLICY IF EXISTS "Users can create services" ON public.services;
CREATE POLICY "Users can create services" ON public.services FOR INSERT WITH CHECK ( auth.uid() = user_id );

DROP POLICY IF EXISTS "Users can update own services" ON public.services;
CREATE POLICY "Users can update own services" ON public.services FOR UPDATE USING ( auth.uid() = user_id );

DROP POLICY IF EXISTS "Users can delete own services" ON public.services;
CREATE POLICY "Users can delete own services" ON public.services FOR DELETE USING ( auth.uid() = user_id );

-- Opportunities: User can only see, insert, update, delete their own opportunities
DROP POLICY IF EXISTS "Users can view own opps" ON public.opportunities;
CREATE POLICY "Users can view own opps" ON public.opportunities FOR SELECT USING ( auth.uid() = user_id );

DROP POLICY IF EXISTS "Users can create opps" ON public.opportunities;
CREATE POLICY "Users can create opps" ON public.opportunities FOR INSERT WITH CHECK ( auth.uid() = user_id );

DROP POLICY IF EXISTS "Users can update own opps" ON public.opportunities;
CREATE POLICY "Users can update own opps" ON public.opportunities FOR UPDATE USING ( auth.uid() = user_id );

DROP POLICY IF EXISTS "Users can delete own opps" ON public.opportunities;
CREATE POLICY "Users can delete own opps" ON public.opportunities FOR DELETE USING ( auth.uid() = user_id );

-- Opportunity Services (Junction Table): 
-- We secure this by ensuring the user owns the `opportunity_id` related to this link.
DROP POLICY IF EXISTS "Users can view own opp_services" ON public.opportunity_services;
CREATE POLICY "Users can view own opp_services" 
ON public.opportunity_services FOR SELECT 
USING ( 
  EXISTS (
    SELECT 1 FROM public.opportunities 
    WHERE id = opportunity_services.opportunity_id AND user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Users can insert opp_services" ON public.opportunity_services;
CREATE POLICY "Users can insert opp_services" 
ON public.opportunity_services FOR INSERT 
WITH CHECK ( 
  EXISTS (
    SELECT 1 FROM public.opportunities 
    WHERE id = opportunity_services.opportunity_id AND user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Users can delete opp_services" ON public.opportunity_services;
CREATE POLICY "Users can delete opp_services" 
ON public.opportunity_services FOR DELETE 
USING ( 
  EXISTS (
    SELECT 1 FROM public.opportunities 
    WHERE id = opportunity_services.opportunity_id AND user_id = auth.uid()
  )
);
