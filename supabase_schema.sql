-- 1. Create Services Table
CREATE TABLE IF NOT EXISTS public.services (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    price NUMERIC NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create Opportunities Table
CREATE TABLE IF NOT EXISTS public.opportunities (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client TEXT NOT NULL,
    amount NUMERIC NOT NULL DEFAULT 0,
    status TEXT NOT NULL CHECK (status IN ('NUEVA', 'SEGUIMIENTO', 'CERRADA', 'PERDIDA')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create junction table for Opportunities and Services
CREATE TABLE IF NOT EXISTS public.opportunity_services (
    opportunity_id UUID REFERENCES public.opportunities(id) ON DELETE CASCADE,
    service_id UUID REFERENCES public.services(id) ON DELETE CASCADE,
    PRIMARY KEY (opportunity_id, service_id)
);

-- 4. Enable Row Level Security (RLS) but allow anonymous access for this minimalist CRM
-- Note: In a production app with users, you'd want actual auth rules here.
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_services ENABLE ROW LEVEL SECURITY;

-- Allow all operations for anon (since there's no auth yet)
CREATE POLICY "Allow anon read/write an all services" ON public.services FOR ALL USING (true);
CREATE POLICY "Allow anon read/write an all opportunities" ON public.opportunities FOR ALL USING (true);
CREATE POLICY "Allow anon read/write an all opp_services" ON public.opportunity_services FOR ALL USING (true);
