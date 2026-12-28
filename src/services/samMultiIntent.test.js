import test from "node:test";
import assert from "node:assert/strict";
import { splitMultiCommands, parseUniversalCommand } from "./commandParserService.js";
import { processSamQuery } from "./samService.js";

const ctx = {
  timezone: "Asia/Dubai",
  currency: "AED",
  today: "2026-12-28",
  nowTime: "17:00",
  tasks: [],
  grocery: [],
  meals: [],
  expenses: [],
  notes: [],
  habits: { habits: [], completions: [] },
  reminders: [],
};

test("segments exact 4-intent comma+and message into 4 clauses", () => {
  const input =
    "Add ZZ doctor appointment Jan 16 10am, add ZZ quinoa recipe tomorrow dinner, add ZZ breathing habit daily, and add ZZ expense AED 3 test tea";
  const clauses = splitMultiCommands(input);
  assert.equal(clauses.length, 4, `Got ${JSON.stringify(clauses)}`);
});

test("processSamQuery returns 4 previews (Task/Meal/Habit/Expense) for exact comma+and prompt", async () => {
  const input =
    "Add ZZ doctor appointment Jan 16 10am, add ZZ quinoa recipe tomorrow dinner, add ZZ breathing habit daily, and add ZZ expense AED 3 test tea";
  const res = await processSamQuery({ message: input, contextData: ctx });
  assert.equal(res.actions.length, 4, `Got ${JSON.stringify(res.actions)}`);

  const task = res.actions.find((a) => a.type === "CREATE_TASK");
  const meal = res.actions.find((a) => a.type === "CREATE_MEAL");
  const habit = res.actions.find((a) => a.type === "CREATE_HABIT");
  const expense = res.actions.find((a) => a.type === "CREATE_EXPENSE");

  assert.ok(task && /doctor appointment/i.test(task.entities.title));
  assert.equal(task.entities.dueDate, "2027-01-16");
  assert.equal(task.entities.time, "10:00");

  assert.ok(meal && /quinoa/i.test(meal.entities.mealName));
  assert.equal(meal.entities.mealType, "dinner");
  assert.equal(meal.entities.dateStr, "2026-12-29");

  assert.ok(habit && /breathing/i.test(habit.entities.habitName));
  assert.equal(habit.entities.frequency, "daily");

  assert.ok(expense && Number(expense.entities.amount) === 3 && expense.entities.currency === "AED");
});

test("processSamQuery returns 4 previews for separate sentences and semicolons", async () => {
  const sentences =
    "Add ZZ doctor appointment Jan 16 10am. Add ZZ quinoa recipe tomorrow dinner. Add ZZ breathing habit daily. Add ZZ expense AED 3 test tea.";
  const rSent = await processSamQuery({ message: sentences, contextData: ctx });
  assert.equal(rSent.actions.length, 4, `Sentences got ${JSON.stringify(rSent.actions)}`);

  const semis =
    "Add ZZ doctor appointment Jan 16 10am; add ZZ quinoa recipe tomorrow dinner; add ZZ breathing habit daily; add ZZ expense AED 3 test tea";
  const rSemi = await processSamQuery({ message: semis, contextData: ctx });
  assert.equal(rSemi.actions.length, 4, `Semicolons got ${JSON.stringify(rSemi.actions)}`);
});

test("unseen 4-intent: call mom Friday; Sadya lunch tomorrow; drink 2L daily; spent AED50 groceries yesterday", async () => {
  const input = "call mom Friday; Sadya lunch tomorrow; drink 2L daily; spent AED50 groceries yesterday";
  const res = await processSamQuery({ message: input, contextData: ctx });
  assert.equal(res.actions.length, 4, `Got ${JSON.stringify(res.actions)}`);
  assert.ok(res.actions.find((a) => a.type === "CREATE_TASK" && /call mom/i.test(a.entities.title)));
  assert.ok(res.actions.find((a) => a.type === "CREATE_MEAL" && /sadya/i.test(a.entities.mealName) && a.entities.mealType === "lunch" && a.entities.dateStr === "2026-12-29"));
  assert.ok(res.actions.find((a) => a.type === "CREATE_HABIT" && a.entities.target === "2L"));
  assert.ok(res.actions.find((a) => a.type === "CREATE_EXPENSE" && Number(a.entities.amount) === 50 && a.entities.date === "2026-12-27"));
});

test("multi-task 3 items and single-intent regressions", async () => {
  const t3 = parseUniversalCommand("doctor, buy milk, and call parents", ctx);
  assert.equal(t3.length, 3);
  assert.deepEqual(t3.map((x) => x.type), ["task", "task", "task"]);

  assert.equal(parseUniversalCommand("Doctor appointment January 7", ctx)[0].entities.dueDate, "2027-01-07");
  assert.equal(parseUniversalCommand("drink 2L water daily", ctx)[0].entities.target, "2L");
  assert.equal(parseUniversalCommand("Add expense 50 AED groceries today", ctx)[0].entities.amount, 50);
  const comp = await processSamQuery({
    message: "Give me a chicken pasta recipe for dinner tomorrow and add its ingredients to my grocery list",
    contextData: ctx,
  });
  assert.ok(comp.recipe && comp.recipe.ingredients.length >= 4);
  assert.ok(comp.actions.find((a) => a.type === "CREATE_GROCERY")?.entities.items.length >= 4);
});

test("natural multi-intent: Remind me to call clinic tomorrow 9am, put soup on tomorrow dinner plan, track reading every day, log AED13 spent nuts", async () => {
  const input =
    "Remind me to call clinic tomorrow 9am, put soup on tomorrow dinner plan, track reading every day, log AED13 spent nuts";
  const res = await processSamQuery({ message: input, contextData: ctx });
  assert.equal(res.actions.length, 4, `Got ${JSON.stringify(res.actions)}`);
  const task = res.actions.find((a) => a.type === "CREATE_TASK");
  const meal = res.actions.find((a) => a.type === "CREATE_MEAL");
  const habit = res.actions.find((a) => a.type === "CREATE_HABIT");
  const exp = res.actions.find((a) => a.type === "CREATE_EXPENSE");

  assert.ok(task && /call clinic/i.test(task.entities.title));
  assert.equal(task.entities.dueDate, "2026-12-29");
  assert.equal(task.entities.time, "09:00");
  assert.ok(meal && /soup/i.test(meal.entities.mealName) && meal.entities.mealType === "dinner" && meal.entities.dateStr === "2026-12-29");
  assert.ok(habit && /reading/i.test(habit.entities.habitName) && habit.entities.frequency === "daily");
  assert.ok(exp && Number(exp.entities.amount) === 13 && /nuts/i.test(exp.entities.title));
});

test("unseen natural 1: book dentist Friday 10, cook biryani Sunday lunch, yoga every morning, paid AED80 taxi yesterday", async () => {
  const input =
    "book dentist Friday 10, cook biryani Sunday lunch, yoga every morning, paid AED80 taxi yesterday";
  const res = await processSamQuery({ message: input, contextData: ctx });
  assert.equal(res.actions.length, 4, `Got ${JSON.stringify(res.actions)}`);
  assert.ok(res.actions.find((a) => a.type === "CREATE_TASK" && /dentist/i.test(a.entities.title) && a.entities.dueDate === "2027-01-01"));
  assert.ok(res.actions.find((a) => a.type === "CREATE_MEAL" && /biryani/i.test(a.entities.mealName) && a.entities.mealType === "lunch" && a.entities.dateStr === "2027-01-03"));
  assert.ok(res.actions.find((a) => a.type === "CREATE_HABIT" && /yoga/i.test(a.entities.habitName)));
  assert.ok(res.actions.find((a) => a.type === "CREATE_EXPENSE" && Number(a.entities.amount) === 80 && /taxi/i.test(a.entities.title) && a.entities.date === "2026-12-27"));
});

test("unseen natural 2: buy milk eggs, note wifi password idea, call mom tomorrow 6pm, track water 2L daily", async () => {
  const input =
    "buy milk eggs, note wifi password idea, call mom tomorrow 6pm, track water 2L daily";
  const res = await processSamQuery({ message: input, contextData: ctx });
  assert.equal(res.actions.length, 4, `Got ${JSON.stringify(res.actions)}`);
  assert.ok(res.actions.find((a) => a.type === "CREATE_GROCERY" && a.entities.items.length >= 2));
  assert.ok(res.actions.find((a) => a.type === "CREATE_NOTE" && /wifi password/i.test(a.entities.heading)));
  assert.ok(res.actions.find((a) => a.type === "CREATE_TASK" && /call mom/i.test(a.entities.title) && a.entities.dueDate === "2026-12-29" && a.entities.time === "18:00"));
  assert.ok(res.actions.find((a) => a.type === "CREATE_HABIT" && a.entities.target === "2L"));
});
