-- Minddo Supabase Demo Data Seed Script
-- Run in: Supabase Dashboard -> SQL Editor -> New query
-- Safe to re-run anytime. Deletes and recreates data ONLY for v_demo_email.

DO $$
DECLARE
  v_demo_email   CONSTANT TEXT := 'zara.williams@demo.mindo.app';
  v_demo_user_id UUID;
  v_today        DATE := CURRENT_DATE;
  v_today_ts     TIMESTAMPTZ := (CURRENT_DATE::timestamp AT TIME ZONE 'UTC');
  v_week_start   DATE := date_trunc('week', CURRENT_DATE)::date;
  v_day          DATE;
  v_day_name     TEXT;
  v_day_idx      INT;
  v_habit_rec    RECORD;
  v_is_sched     BOOLEAN;
  v_is_done      BOOLEAN;
BEGIN
  SELECT id INTO v_demo_user_id
  FROM auth.users
  WHERE lower(email) = lower(v_demo_email)
  LIMIT 1;

  IF v_demo_user_id IS NULL THEN
    RAISE EXCEPTION 'Demo user % not found in auth.users.', v_demo_email;
  END IF;

  DELETE FROM public.task_subtasks     WHERE user_id = v_demo_user_id;
  DELETE FROM public.habit_completions WHERE user_id = v_demo_user_id;
  DELETE FROM public.tasks             WHERE user_id = v_demo_user_id;
  DELETE FROM public.habits            WHERE user_id = v_demo_user_id;
  DELETE FROM public.grocery           WHERE user_id = v_demo_user_id;
  DELETE FROM public.meals             WHERE user_id = v_demo_user_id;
  DELETE FROM public.expenses          WHERE user_id = v_demo_user_id;
  DELETE FROM public.notes             WHERE user_id = v_demo_user_id;
  DELETE FROM public.sam_messages      WHERE user_id = v_demo_user_id;

  INSERT INTO public.profiles (id, email, full_name, avatar_url, weekly_grocery_budget, updated_at)
  VALUES (v_demo_user_id, v_demo_email, 'Zara Williams', 'fox', 250, now())
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    avatar_url = EXCLUDED.avatar_url,
    weekly_grocery_budget = EXCLUDED.weekly_grocery_budget,
    updated_at = now();

  -- Tasks: 3 due today, 2 tomorrow, 2 later this week, 2 overdue max, 2 completed
  INSERT INTO public.tasks (user_id, title, note, due_date, priority, category, repeat, completed, status, created_at)
  VALUES (v_demo_user_id, 'Review weekly goals with team', 'Prepare 3 key highlights and next week priorities.', v_today_ts, 'High', 'Work', 'Weekly', false, 'todo', now() - interval '3 days');

  INSERT INTO public.tasks (user_id, title, note, due_date, priority, category, repeat, completed, status, created_at)
  VALUES (v_demo_user_id, 'Pick up fresh vegetables & milk', 'Check pantry before leaving.', v_today_ts, 'Medium', 'Personal', 'Never', false, 'todo', now() - interval '1 day');

  INSERT INTO public.tasks (user_id, title, note, due_date, priority, category, repeat, completed, status, created_at)
  VALUES (v_demo_user_id, 'Book dentist checkup', 'Prefer morning slot next week.', v_today_ts, 'Low', 'Personal', 'Never', false, 'todo', now() - interval '2 days');

  INSERT INTO public.tasks (user_id, title, note, due_date, priority, category, repeat, completed, status, created_at)
  VALUES (v_demo_user_id, 'Submit monthly expense summary', 'Export receipts and verify categories.', v_today_ts + interval '1 day', 'High', 'Work', 'Monthly', false, 'todo', now() - interval '4 days');

  INSERT INTO public.tasks (user_id, title, note, due_date, priority, category, repeat, completed, status, created_at)
  VALUES (v_demo_user_id, 'Call mom for weekend dinner', 'Confirm time and dish to bring.', v_today_ts + interval '1 day', 'Low', 'Personal', 'Never', false, 'todo', now());

  INSERT INTO public.tasks (user_id, title, note, due_date, priority, category, repeat, completed, status, created_at)
  VALUES (v_demo_user_id, 'Deep clean kitchen & fridge', 'Wipe shelves and check expiry dates.', v_today_ts + interval '2 days', 'Medium', 'Personal', 'Monthly', false, 'todo', now() - interval '2 days');

  INSERT INTO public.tasks (user_id, title, note, due_date, priority, category, repeat, completed, status, created_at)
  VALUES (v_demo_user_id, 'Finalize Q1 project roadmap', 'Share draft with stakeholders for feedback.', v_today_ts + interval '4 days', 'High', 'Work', 'Never', false, 'in-progress', now() - interval '5 days');

  INSERT INTO public.tasks (user_id, title, note, due_date, priority, category, repeat, completed, status, created_at)
  VALUES (v_demo_user_id, 'Pay internet & utility bill', 'Check auto-pay confirmation.', v_today_ts - interval '1 day', 'High', 'Reminders', 'Monthly', false, 'todo', now() - interval '6 days');

  INSERT INTO public.tasks (user_id, title, note, due_date, priority, category, repeat, completed, status, created_at)
  VALUES (v_demo_user_id, 'Return library books', '2 books due at central branch.', v_today_ts - interval '2 days', 'Low', 'Personal', 'Never', false, 'todo', now() - interval '7 days');

  INSERT INTO public.tasks (user_id, title, note, due_date, priority, category, repeat, completed, status, created_at)
  VALUES (v_demo_user_id, 'Morning 30-min jog at park', 'Completed 4 km pace.', v_today_ts - interval '1 day', 'Medium', 'Personal', 'Never', true, 'completed', now() - interval '2 days');

  INSERT INTO public.tasks (user_id, title, note, due_date, priority, category, repeat, completed, status, created_at)
  VALUES (v_demo_user_id, 'Order coffee beans online', 'Medium roast 500g bag.', v_today_ts, 'Low', 'Personal', 'Never', true, 'completed', now() - interval '3 days');

  -- Subtasks (uses SELECT id so it works whether tasks.id is BIGINT, INT, TEXT, or UUID)
  INSERT INTO public.task_subtasks (user_id, task_id, title, completed)
  SELECT v_demo_user_id, id, 'Collect metrics from dashboard', true
  FROM public.tasks WHERE user_id = v_demo_user_id AND title = 'Review weekly goals with team' LIMIT 1;

  INSERT INTO public.task_subtasks (user_id, task_id, title, completed)
  SELECT v_demo_user_id, id, 'Draft 3 talking points', false
  FROM public.tasks WHERE user_id = v_demo_user_id AND title = 'Review weekly goals with team' LIMIT 1;

  INSERT INTO public.task_subtasks (user_id, task_id, title, completed)
  SELECT v_demo_user_id, id, 'Check grocery receipts', true
  FROM public.tasks WHERE user_id = v_demo_user_id AND title = 'Submit monthly expense summary' LIMIT 1;

  INSERT INTO public.task_subtasks (user_id, task_id, title, completed)
  SELECT v_demo_user_id, id, 'Export CSV summary', false
  FROM public.tasks WHERE user_id = v_demo_user_id AND title = 'Submit monthly expense summary' LIMIT 1;

  -- Habits (7 unique — single Drink 2L Water)
  INSERT INTO public.habits (id, user_id, name, icon, frequency, custom_days, target, reminder_time, paused, created_at)
  VALUES ('demo-habit-water', v_demo_user_id, 'Drink 2L Water', '💧', 'daily', '["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]'::jsonb, '8 glasses', '09:00', false, now() - interval '20 days');
  INSERT INTO public.habits (id, user_id, name, icon, frequency, custom_days, target, reminder_time, paused, created_at)
  VALUES ('demo-habit-walk', v_demo_user_id, 'Morning Walk', '🚶', 'daily', '["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]'::jsonb, '30 mins', '07:00', false, now() - interval '18 days');
  INSERT INTO public.habits (id, user_id, name, icon, frequency, custom_days, target, reminder_time, paused, created_at)
  VALUES ('demo-habit-read', v_demo_user_id, 'Read 20 Pages', '📖', 'daily', '["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]'::jsonb, '20 pages', '21:00', false, now() - interval '15 days');
  INSERT INTO public.habits (id, user_id, name, icon, frequency, custom_days, target, reminder_time, paused, created_at)
  VALUES ('demo-habit-stretch', v_demo_user_id, 'Stretch & Mobility', '🧘', 'weekdays', '["Mon","Tue","Wed","Thu","Fri"]'::jsonb, '10 mins', '08:00', false, now() - interval '14 days');
  INSERT INTO public.habits (id, user_id, name, icon, frequency, custom_days, target, reminder_time, paused, created_at)
  VALUES ('demo-habit-journal', v_demo_user_id, 'Journal Reflection', '✍️', 'daily', '["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]'::jsonb, '3 lines', '22:00', false, now() - interval '12 days');
  INSERT INTO public.habits (id, user_id, name, icon, frequency, custom_days, target, reminder_time, paused, created_at)
  VALUES ('demo-habit-workout', v_demo_user_id, 'Strength Training', '💪', 'custom', '["Mon","Wed","Fri"]'::jsonb, '45 mins', '18:00', false, now() - interval '10 days');
  INSERT INTO public.habits (id, user_id, name, icon, frequency, custom_days, target, reminder_time, paused, created_at)
  VALUES ('demo-habit-noscr', v_demo_user_id, 'No Screens Before Bed', '🌙', 'daily', '["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]'::jsonb, '30 mins', '22:30', false, now() - interval '9 days');

  -- Habit completions for current week up to today
  FOR v_day_idx IN 0..6 LOOP
    v_day := v_week_start + v_day_idx;
    EXIT WHEN v_day > v_today;

    v_day_name := CASE v_day_idx
      WHEN 0 THEN 'Mon'
      WHEN 1 THEN 'Tue'
      WHEN 2 THEN 'Wed'
      WHEN 3 THEN 'Thu'
      WHEN 4 THEN 'Fri'
      WHEN 5 THEN 'Sat'
      ELSE 'Sun'
    END;

    FOR v_habit_rec IN
      SELECT id, frequency, custom_days, row_number() OVER (ORDER BY created_at ASC) AS rn
      FROM public.habits
      WHERE user_id = v_demo_user_id AND paused = false
    LOOP
      v_is_sched := CASE
        WHEN v_habit_rec.frequency = 'weekdays' THEN v_day_name NOT IN ('Sat', 'Sun')
        WHEN v_habit_rec.frequency = 'weekends' THEN v_day_name IN ('Sat', 'Sun')
        WHEN v_habit_rec.frequency = 'custom' THEN (v_habit_rec.custom_days ? v_day_name)
        ELSE true
      END;

      IF v_is_sched THEN
        v_is_done := CASE
          WHEN v_day = v_today THEN v_habit_rec.rn <= 3
          ELSE ((v_day_idx + v_habit_rec.rn) % 3) <> 0
        END;

        IF v_is_done THEN
          INSERT INTO public.habit_completions (id, user_id, habit_id, date, completed, progress_value)
          VALUES ('demo-comp-' || v_habit_rec.id || '-' || to_char(v_day, 'YYYY-MM-DD'), v_demo_user_id, v_habit_rec.id, to_char(v_day, 'YYYY-MM-DD'), true, 1);
        END IF;
      END IF;
    END LOOP;
  END LOOP;

  -- Grocery (unique weekly & monthly items)
  INSERT INTO public.grocery (user_id, name, quantity, category, bucket_label, list_type, completed, created_at)
  VALUES (v_demo_user_id, 'Fresh spinach', '1 bag', 'Produce', 'Produce', 'weekly', false, now());
  INSERT INTO public.grocery (user_id, name, quantity, category, bucket_label, list_type, completed, created_at)
  VALUES (v_demo_user_id, 'Avocados', '3 pcs', 'Produce', 'Produce', 'weekly', false, now());
  INSERT INTO public.grocery (user_id, name, quantity, category, bucket_label, list_type, completed, created_at)
  VALUES (v_demo_user_id, 'Cherry tomatoes', '1 pack', 'Produce', 'Produce', 'weekly', true, now() - interval '1 day');
  INSERT INTO public.grocery (user_id, name, quantity, category, bucket_label, list_type, completed, created_at)
  VALUES (v_demo_user_id, 'Bananas', '6 pcs', 'Produce', 'Produce', 'weekly', false, now());
  INSERT INTO public.grocery (user_id, name, quantity, category, bucket_label, list_type, completed, created_at)
  VALUES (v_demo_user_id, 'Greek yogurt', '500g', 'Dairy', 'Dairy', 'weekly', false, now());
  INSERT INTO public.grocery (user_id, name, quantity, category, bucket_label, list_type, completed, created_at)
  VALUES (v_demo_user_id, 'Whole milk', '2 L', 'Dairy', 'Dairy', 'weekly', true, now() - interval '1 day');
  INSERT INTO public.grocery (user_id, name, quantity, category, bucket_label, list_type, completed, created_at)
  VALUES (v_demo_user_id, 'Eggs', '12 pcs', 'Dairy', 'Dairy', 'weekly', false, now());
  INSERT INTO public.grocery (user_id, name, quantity, category, bucket_label, list_type, completed, created_at)
  VALUES (v_demo_user_id, 'Rolled oats', '1 kg', 'Pantry', 'Pantry', 'monthly', false, now() - interval '2 days');
  INSERT INTO public.grocery (user_id, name, quantity, category, bucket_label, list_type, completed, created_at)
  VALUES (v_demo_user_id, 'Extra virgin olive oil', '750 ml', 'Pantry', 'Pantry', 'monthly', false, now() - interval '3 days');
  INSERT INTO public.grocery (user_id, name, quantity, category, bucket_label, list_type, completed, created_at)
  VALUES (v_demo_user_id, 'Basmati rice', '5 kg', 'Pantry', 'Pantry', 'monthly', true, now() - interval '4 days');

  -- Meals (every day Mon–Sun of current week so Meal Planner feels complete)
  INSERT INTO public.meals (id, user_id, name, type, day, date_str, notes, ingredients, favorite, tags, created_at)
  VALUES ('demo-meal-mon-b', v_demo_user_id, 'Oatmeal & Berries', 'breakfast', 'Monday', to_char(v_week_start, 'YYYY-MM-DD'), 'Warm quick start', '[{"name":"Rolled oats","quantity":"1","unit":"cup"},{"name":"Milk","quantity":"1","unit":"cup"},{"name":"Fresh berries","quantity":"0.5","unit":"cup"}]'::jsonb, true, '["Quick"]'::jsonb, now());
  INSERT INTO public.meals (id, user_id, name, type, day, date_str, notes, ingredients, favorite, tags, created_at)
  VALUES ('demo-meal-mon-d', v_demo_user_id, 'Grilled Chicken Salad', 'dinner', 'Monday', to_char(v_week_start, 'YYYY-MM-DD'), 'High-protein bowl', '[{"name":"Chicken breast","quantity":"250","unit":"g"},{"name":"Fresh spinach","quantity":"2","unit":"cups"},{"name":"Cherry tomatoes","quantity":"1","unit":"cup"}]'::jsonb, false, '["High Protein"]'::jsonb, now());
  INSERT INTO public.meals (id, user_id, name, type, day, date_str, notes, ingredients, favorite, tags, created_at)
  VALUES ('demo-meal-tue-l', v_demo_user_id, 'Vegetable Wrap', 'lunch', 'Tuesday', to_char(v_week_start + 1, 'YYYY-MM-DD'), 'With hummus & greens', '[{"name":"Tortilla wraps","quantity":"2","unit":"pcs"},{"name":"Hummus","quantity":"3","unit":"tbsp"},{"name":"Mixed greens","quantity":"1","unit":"cup"}]'::jsonb, false, '["Quick"]'::jsonb, now());
  INSERT INTO public.meals (id, user_id, name, type, day, date_str, notes, ingredients, favorite, tags, created_at)
  VALUES ('demo-meal-wed-d', v_demo_user_id, 'Vegetable Stir Fry', 'dinner', 'Wednesday', to_char(v_week_start + 2, 'YYYY-MM-DD'), 'Serve with basmati rice', '[{"name":"Mixed vegetables","quantity":"2","unit":"cups"},{"name":"Soy sauce","quantity":"2","unit":"tbsp"},{"name":"Basmati rice","quantity":"1","unit":"cup"}]'::jsonb, false, '["Healthy"]'::jsonb, now());
  INSERT INTO public.meals (id, user_id, name, type, day, date_str, notes, ingredients, favorite, tags, created_at)
  VALUES ('demo-meal-thu-b', v_demo_user_id, 'Avocado Toast', 'breakfast', 'Thursday', to_char(v_week_start + 3, 'YYYY-MM-DD'), 'With soft-boiled eggs', '[{"name":"Sourdough bread","quantity":"2","unit":"slices"},{"name":"Avocado","quantity":"1","unit":"piece"},{"name":"Eggs","quantity":"2","unit":"pieces"}]'::jsonb, true, '["Quick"]'::jsonb, now());
  INSERT INTO public.meals (id, user_id, name, type, day, date_str, notes, ingredients, favorite, tags, created_at)
  VALUES ('demo-meal-fri-d', v_demo_user_id, 'Grilled Salmon & Veggies', 'dinner', 'Friday', to_char(v_week_start + 4, 'YYYY-MM-DD'), 'Lemon herb seasoning', '[{"name":"Salmon fillet","quantity":"2","unit":"fillets"},{"name":"Broccoli","quantity":"1","unit":"head"},{"name":"Olive oil","quantity":"1","unit":"tbsp"}]'::jsonb, true, '["Dinner"]'::jsonb, now());
  INSERT INTO public.meals (id, user_id, name, type, day, date_str, notes, ingredients, favorite, tags, created_at)
  VALUES ('demo-meal-sat-l', v_demo_user_id, 'Chicken Pasta', 'lunch', 'Saturday', to_char(v_week_start + 5, 'YYYY-MM-DD'), 'Light tomato basil sauce', '[{"name":"Pasta","quantity":"250","unit":"g"},{"name":"Chicken breast","quantity":"200","unit":"g"},{"name":"Cherry tomatoes","quantity":"1","unit":"cup"}]'::jsonb, false, '["Family"]'::jsonb, now());
  INSERT INTO public.meals (id, user_id, name, type, day, date_str, notes, ingredients, favorite, tags, created_at)
  VALUES ('demo-meal-sun-d', v_demo_user_id, 'Rice & Curry', 'dinner', 'Sunday', to_char(v_week_start + 6, 'YYYY-MM-DD'), 'Sunday comfort meal', '[{"name":"Basmati rice","quantity":"1.5","unit":"cups"},{"name":"Coconut milk","quantity":"1","unit":"cup"},{"name":"Spices","quantity":"1","unit":"tbsp"}]'::jsonb, true, '["Sunday"]'::jsonb, now());

  -- Expenses (current month in AED)
  INSERT INTO public.expenses (user_id, type, amount, currency, description, category, payment_method, date, note, source, ai_extracted)
  VALUES (v_demo_user_id, 'income', 8500.00, 'AED', 'Monthly Salary', 'Salary', 'Bank Transfer', date_trunc('month', v_today)::date, 'Direct deposit', 'manual', false);
  INSERT INTO public.expenses (user_id, type, amount, currency, description, category, payment_method, date, note, source, ai_extracted)
  VALUES (v_demo_user_id, 'expense', 185.50, 'AED', 'Carrefour Weekly Groceries', 'Groceries', 'Card', v_today, 'Produce and dairy', 'manual', false);
  INSERT INTO public.expenses (user_id, type, amount, currency, description, category, payment_method, date, note, source, ai_extracted)
  VALUES (v_demo_user_id, 'expense', 42.00, 'AED', 'Specialty Coffee & Pastry', 'Food & Dining', 'Card', GREATEST(date_trunc('month', v_today)::date, v_today - 1), 'Morning catchup', 'manual', false);
  INSERT INTO public.expenses (user_id, type, amount, currency, description, category, payment_method, date, note, source, ai_extracted)
  VALUES (v_demo_user_id, 'expense', 240.00, 'AED', 'DEWA Electricity & Water', 'Bills', 'Bank Transfer', GREATEST(date_trunc('month', v_today)::date, v_today - 2), 'Monthly bill', 'manual', false);
  INSERT INTO public.expenses (user_id, type, amount, currency, description, category, payment_method, date, note, source, ai_extracted)
  VALUES (v_demo_user_id, 'expense', 95.00, 'AED', 'Fuel Refill', 'Transport', 'Card', GREATEST(date_trunc('month', v_today)::date, v_today - 3), 'Full tank', 'manual', false);
  INSERT INTO public.expenses (user_id, type, amount, currency, description, category, payment_method, date, note, source, ai_extracted)
  VALUES (v_demo_user_id, 'income', 1200.00, 'AED', 'Freelance Design Review', 'Freelance', 'Bank Transfer', GREATEST(date_trunc('month', v_today)::date, v_today - 5), 'Landing page feedback', 'manual', false);

  -- Notes (3 unique notes with distinct realistic dates/times, newest first)
  INSERT INTO public.notes (user_id, heading, description, attachments, created_at)
  VALUES (v_demo_user_id, 'Weekend Reset Checklist', E'1. Review overdue tasks\n2. Plan 4-5 easy weeknight meals\n3. Refresh grocery list before Sunday evening\n4. Check monthly budget balance', '[]'::jsonb, now() - interval '2 hours');
  INSERT INTO public.notes (user_id, heading, description, attachments, created_at)
  VALUES (v_demo_user_id, 'Books to Read Next', E'- Atomic Habits\n- Deep Work\n- The Psychology of Money\n- Make Time', '[]'::jsonb, now() - interval '1 day 6 hours');
  INSERT INTO public.notes (user_id, heading, description, attachments, created_at)
  VALUES (v_demo_user_id, 'Quick Dinner Ideas', 'Chicken stir-fry with rice, salmon bowl with avocado, veggie wrap with hummus, lentil soup with toasted sourdough.', '[]'::jsonb, now() - interval '4 days 10 hours');

  RAISE NOTICE 'Minddo demo data refreshed cleanly for % (%) using CURRENT_DATE = %.', v_demo_email, v_demo_user_id, v_today;
END $$;
