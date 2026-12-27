-- =============================================================================
-- MINDDO — SHARED DEMO CLEANUP SQL (REVIEW ONLY — DO NOT RUN BEFORE DEPLOY!)
-- =============================================================================
-- Purpose:
--   Safely removes old SHARED demo rows owned by:
--     zara.williams@demo.mindo.app
--   now that Explore Demo runs 100% local-only per browser session.
--
-- Prerequisites:
--   1. Deploy and verify the local-only Demo Mode build FIRST.
--   2. Back up / export demo rows before deleting (optional safety step):
--      - Supabase Dashboard -> Table Editor -> select each table -> Export CSV, OR
--      - pg_dump --data-only --table="public.*" "<CONNECTION_STRING>" > minddo_backup.sql
--   3. Dry-run first: change `COMMIT;` at the bottom to `ROLLBACK;`, run, inspect NOTICE counts.
--   4. Change back to `COMMIT;` and run once verified.
--
-- Safety:
--   - Strictly scoped to the exact UUID matching lower(email) = 'zara.williams@demo.mindo.app'.
--   - NEVER touches any other user's data.
--   - Guards optional tables with to_regclass(...) so missing tables never error.
--   - Does NOT delete the auth.users row (optional commented snippet at bottom).
-- =============================================================================

BEGIN;

-- Step 1: Preview demo user ID & current row counts (safe read-only SELECT)
SELECT
  u.id AS demo_user_id,
  u.email,
  (SELECT count(*) FROM public.tasks WHERE user_id = u.id) AS tasks_count,
  (SELECT count(*) FROM public.habits WHERE user_id = u.id) AS habits_count,
  (SELECT count(*) FROM public.grocery WHERE user_id = u.id) AS grocery_count,
  (SELECT count(*) FROM public.meals WHERE user_id = u.id) AS meals_count,
  (SELECT count(*) FROM public.expenses WHERE user_id = u.id) AS expenses_count,
  (SELECT count(*) FROM public.notes WHERE user_id = u.id) AS notes_count
FROM auth.users u
WHERE lower(u.email) = 'zara.williams@demo.mindo.app';

-- Step 2: Delete child & owned rows in FK-safe order for ONLY Zara's demo user_id
DO $$
DECLARE
  v_demo_user_id UUID;
  v_count BIGINT;
BEGIN
  SELECT id INTO v_demo_user_id
  FROM auth.users
  WHERE lower(email) = 'zara.williams@demo.mindo.app'
  LIMIT 1;

  IF v_demo_user_id IS NULL THEN
    RAISE NOTICE 'No shared demo user found for zara.williams@demo.mindo.app — nothing deleted.';
    RETURN;
  END IF;

  RAISE NOTICE 'Cleaning shared demo rows for user_id=% (zara.williams@demo.mindo.app)...', v_demo_user_id;

  IF to_regclass('public.task_subtasks') IS NOT NULL THEN
    DELETE FROM public.task_subtasks WHERE user_id = v_demo_user_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % rows from public.task_subtasks', v_count;
  END IF;

  IF to_regclass('public.sam_messages') IS NOT NULL THEN
    DELETE FROM public.sam_messages WHERE user_id = v_demo_user_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % rows from public.sam_messages', v_count;
  END IF;

  IF to_regclass('public.sam_conversations') IS NOT NULL THEN
    DELETE FROM public.sam_conversations WHERE user_id = v_demo_user_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % rows from public.sam_conversations', v_count;
  END IF;

  IF to_regclass('public.habit_completions') IS NOT NULL THEN
    DELETE FROM public.habit_completions WHERE user_id = v_demo_user_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % rows from public.habit_completions', v_count;
  END IF;

  IF to_regclass('public.habits') IS NOT NULL THEN
    DELETE FROM public.habits WHERE user_id = v_demo_user_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % rows from public.habits', v_count;
  END IF;

  IF to_regclass('public.tasks') IS NOT NULL THEN
    DELETE FROM public.tasks WHERE user_id = v_demo_user_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % rows from public.tasks', v_count;
  END IF;

  IF to_regclass('public.grocery') IS NOT NULL THEN
    DELETE FROM public.grocery WHERE user_id = v_demo_user_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % rows from public.grocery', v_count;
  END IF;

  IF to_regclass('public.meals') IS NOT NULL THEN
    DELETE FROM public.meals WHERE user_id = v_demo_user_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % rows from public.meals', v_count;
  END IF;

  IF to_regclass('public.expenses') IS NOT NULL THEN
    DELETE FROM public.expenses WHERE user_id = v_demo_user_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % rows from public.expenses', v_count;
  END IF;

  IF to_regclass('public.notes') IS NOT NULL THEN
    DELETE FROM public.notes WHERE user_id = v_demo_user_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % rows from public.notes', v_count;
  END IF;

  IF to_regclass('public.notifications') IS NOT NULL THEN
    DELETE FROM public.notifications WHERE user_id = v_demo_user_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % rows from public.notifications', v_count;
  END IF;

  IF to_regclass('public.reminders') IS NOT NULL THEN
    DELETE FROM public.reminders WHERE user_id = v_demo_user_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % rows from public.reminders', v_count;
  END IF;

  IF to_regclass('public.profiles') IS NOT NULL THEN
    DELETE FROM public.profiles WHERE id = v_demo_user_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % rows from public.profiles', v_count;
  END IF;

  RAISE NOTICE 'Shared demo cleanup complete. All real users are untouched.';
END $$;

-- Change COMMIT; to ROLLBACK; first if you want a dry-run!
COMMIT;

-- Optional (only if you also want to remove the unused demo auth login completely):
-- DELETE FROM auth.users WHERE lower(email) = 'zara.williams@demo.mindo.app';
