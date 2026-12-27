-- Safe cleanup strictly for the Minddo DEMO account (zara.williams@demo.mindo.app).
-- Removes leftover QA/test records ONLY from Zara's account. Never touches real users.
-- Run in Supabase SQL Editor if demo has leftover test records from earlier testing.

DO $$
DECLARE
  v_demo_user_id UUID;
BEGIN
  SELECT id INTO v_demo_user_id
  FROM auth.users
  WHERE lower(email) = 'zara.williams@demo.mindo.app'
  LIMIT 1;

  IF v_demo_user_id IS NULL THEN
    RAISE NOTICE 'Demo user not found — nothing deleted.';
    RETURN;
  END IF;

  -- Remove bad leftover test tasks (Quick Task from Sam, test duplicates)
  DELETE FROM public.tasks
  WHERE user_id = v_demo_user_id
    AND lower(title) IN (
      'quick task from sam',
      'buy milk',
      'call parents',
      'doctor appointment'
    );

  -- Remove malformed meal titles from earlier parser tests
  DELETE FROM public.meals
  WHERE user_id = v_demo_user_id
    AND (
      name ILIKE '% For'
      OR name ILIKE '% Tomorow%'
      OR name = 'Planned Meal'
    );

  -- Clear demo Sam chat history
  DELETE FROM public.sam_messages WHERE user_id = v_demo_user_id;

  -- Remove duplicate habits keeping earliest row per name
  DELETE FROM public.habits h
  USING public.habits h2
  WHERE h.user_id = v_demo_user_id
    AND h2.user_id = v_demo_user_id
    AND lower(trim(h.name)) = lower(trim(h2.name))
    AND h.ctid > h2.ctid;

  RAISE NOTICE 'Demo account cleanup complete.';
END $$;
