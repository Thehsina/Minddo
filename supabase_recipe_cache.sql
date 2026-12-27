-- Shared global recipe cache table for Minddo (free, unlimited cached recipes across all users).
-- Run this once in Supabase SQL Editor. Idempotent and safe.

CREATE TABLE IF NOT EXISTS public.recipe_cache (
  slug TEXT PRIMARY KEY,
  dish_name TEXT NOT NULL,
  cuisine TEXT DEFAULT 'Global',
  prep_time TEXT DEFAULT '15 mins',
  cook_time TEXT DEFAULT '25 mins',
  servings INTEGER DEFAULT 2,
  difficulty TEXT DEFAULT 'Easy',
  calories_approx INTEGER DEFAULT 400,
  ingredients JSONB NOT NULL DEFAULT '[]'::jsonb,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  provider TEXT DEFAULT 'seed',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.recipe_cache ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated (incl. demo) can read shared recipes
DROP POLICY IF EXISTS "Allow read recipe_cache" ON public.recipe_cache;
CREATE POLICY "Allow read recipe_cache"
  ON public.recipe_cache FOR SELECT
  USING (auth.role() = 'authenticated' OR auth.role() = 'anon');

-- Authenticated users can insert newly generated recipes into the shared cache
DROP POLICY IF EXISTS "Allow insert recipe_cache" ON public.recipe_cache;
CREATE POLICY "Allow insert recipe_cache"
  ON public.recipe_cache FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Optional: per-user fair AI usage log (if tracking quota in DB across serverless cold starts)
CREATE TABLE IF NOT EXISTS public.ai_usage_daily (
  user_id UUID NOT NULL,
  usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, usage_date)
);

ALTER TABLE public.ai_usage_daily ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own ai_usage_daily" ON public.ai_usage_daily;
CREATE POLICY "Users read own ai_usage_daily"
  ON public.ai_usage_daily FOR SELECT
  USING (auth.uid() = user_id);

NOTIFY pgrst, 'reload schema';
