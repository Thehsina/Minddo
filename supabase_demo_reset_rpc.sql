-- Run this ONCE in Supabase SQL Editor to enable instant 1-click clean demo resets
-- when any tester clicks "Explore Demo" or "Exit Demo".
-- Strictly hard-scoped to Zara's demo account ONLY (zara.williams@demo.mindo.app).
-- Real user accounts can NEVER be affected.

CREATE OR REPLACE FUNCTION public.reset_demo_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_demo_user_id UUID;
  v_today DATE := CURRENT_DATE;
  v_today_ts TIMESTAMPTZ := (CURRENT_DATE::timestamp AT TIME ZONE 'UTC');
BEGIN
  -- Security guard: only execute when caller IS the demo user (or service role in SQL Editor)
  SELECT id INTO v_demo_user_id
  FROM auth.users
  WHERE lower(email) = 'zara.williams@demo.mindo.app'
  LIMIT 1;

  IF v_demo_user_id IS NULL THEN
    RETURN;
  END IF;

  IF auth.uid() IS NOT NULL AND auth.uid() <> v_demo_user_id THEN
    RAISE EXCEPTION 'Forbidden: reset_demo_account is restricted to the demo account.';
  END IF;

  -- Wipe previous demo modifications cleanly
  DELETE FROM public.sam_messages WHERE user_id = v_demo_user_id;
  DELETE FROM public.tasks WHERE user_id = v_demo_user_id;
  DELETE FROM public.habit_completions WHERE user_id = v_demo_user_id;
  DELETE FROM public.habits WHERE user_id = v_demo_user_id;
  DELETE FROM public.grocery WHERE user_id = v_demo_user_id;
  DELETE FROM public.meals WHERE user_id = v_demo_user_id;
  DELETE FROM public.expenses WHERE user_id = v_demo_user_id;
  DELETE FROM public.notes WHERE user_id = v_demo_user_id;

  -- Deterministic clean seed relative to CURRENT_DATE
  INSERT INTO public.tasks (user_id, title, note, due_date, priority, category, repeat, completed, status, created_at) VALUES
    (v_demo_user_id, 'Review weekly goals', 'Prepare top 3 priorities for the week.', v_today_ts, 'High', 'Work', 'Weekly', false, 'todo', now() - interval '2 days'),
    (v_demo_user_id, 'Pick up groceries', 'Milk, eggs, spinach, oats.', v_today_ts, 'Medium', 'Shopping', 'Never', false, 'todo', now() - interval '1 day'),
    (v_demo_user_id, 'Morning stretch routine', '15 minutes mobility work.', v_today_ts, 'Low', 'Health', 'Daily', true, 'completed', now() - interval '3 days'),
    (v_demo_user_id, 'Send client update email', 'Share milestone screenshots.', v_today_ts + interval '1 day', 'High', 'Work', 'Never', false, 'todo', now() - interval '1 day'),
    (v_demo_user_id, 'Book car service', 'Check brake pads & oil.', v_today_ts + interval '3 days', 'Medium', 'Personal', 'Never', false, 'todo', now() - interval '2 days'),
    (v_demo_user_id, 'Pay electricity bill', 'Due before end of week.', v_today_ts - interval '1 day', 'High', 'Finance', 'Monthly', false, 'todo', now() - interval '4 days');

  INSERT INTO public.habits (id, user_id, name, icon, frequency, target, paused, created_at) VALUES
    ('demo-habit-water', v_demo_user_id, 'Drink 2L Water', '💧', 'daily', '2L', false, now() - interval '10 days'),
    ('demo-habit-walk', v_demo_user_id, 'Morning Walk', '🚶', 'daily', '30 min', false, now() - interval '9 days'),
    ('demo-habit-read', v_demo_user_id, 'Read 20 Pages', '📖', 'daily', '20 pages', false, now() - interval '8 days'),
    ('demo-habit-gym', v_demo_user_id, 'Strength Workout', '💪', 'weekdays', '45 min', false, now() - interval '7 days'),
    ('demo-habit-stretch', v_demo_user_id, 'Stretch & Mobility', '🧘', 'daily', '15 min', false, now() - interval '6 days'),
    ('demo-habit-screen', v_demo_user_id, 'No Screens After 10 PM', '🌙', 'daily', '10 PM', false, now() - interval '5 days');

  INSERT INTO public.habit_completions (user_id, habit_id, date, completed, progress_value) VALUES
    (v_demo_user_id, 'demo-habit-water', v_today, true, 1),
    (v_demo_user_id, 'demo-habit-walk', v_today, true, 1),
    (v_demo_user_id, 'demo-habit-water', v_today - 1, true, 1),
    (v_demo_user_id, 'demo-habit-read', v_today - 1, true, 1);

  INSERT INTO public.grocery (user_id, name, quantity, list_type, bucket_label, completed) VALUES
    (v_demo_user_id, 'Fresh Spinach', '1 bunch', 'weekly', 'Produce', false),
    (v_demo_user_id, 'Greek Yogurt', '500g', 'weekly', 'Dairy', false),
    (v_demo_user_id, 'Basmati Rice', '2 kg', 'monthly', 'Pantry', true);

  INSERT INTO public.expenses (user_id, type, amount, currency, description, category, payment_method, date, note, source, ai_extracted) VALUES
    (v_demo_user_id, 'income', 8500.00, 'AED', 'Monthly Salary', 'Salary', 'Bank Transfer', date_trunc('month', v_today)::date, 'Direct deposit', 'manual', false),
    (v_demo_user_id, 'expense', 186.50, 'AED', 'Weekly Groceries', 'Groceries', 'Card', v_today - 1, 'Fresh produce & dairy', 'manual', false),
    (v_demo_user_id, 'expense', 64.00, 'AED', 'Coffee & Lunch', 'Dining Out', 'Card', v_today - 3, 'Team lunch', 'manual', false);

  INSERT INTO public.notes (user_id, heading, description, created_at) VALUES
    (v_demo_user_id, 'Weekly Priorities', 'Focus on shipping mobile updates and keeping evening walks consistent.', now() - interval '2 hours'),
    (v_demo_user_id, 'Meal Prep Ideas', 'Try Vegetable Stir Fry, Dosa, and Grilled Salmon this week.', now() - interval '1 day 4 hours');
END $$;

GRANT EXECUTE ON FUNCTION public.reset_demo_account() TO authenticated;
NOTIFY pgrst, 'reload schema';
