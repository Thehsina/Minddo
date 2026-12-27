-- Safe, idempotent migration to persist Minddo regional preferences on public.profiles
-- Run this in Supabase SQL Editor. No existing rows or columns are removed.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'AE',
  ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT 'Asia/Dubai',
  ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'AED',
  ADD COLUMN IF NOT EXISTS date_format TEXT DEFAULT 'DD MMM YYYY',
  ADD COLUMN IF NOT EXISTS time_format TEXT DEFAULT '12h';

-- Optional check constraints (commented out so custom IANA/ISO codes remain flexible)
-- ALTER TABLE public.profiles ADD CONSTRAINT profiles_time_format_chk CHECK (time_format IN ('12h', '24h'));

-- Refresh PostgREST schema cache so the API immediately recognizes the new columns
NOTIFY pgrst, 'reload schema';
