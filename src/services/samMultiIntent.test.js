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
  assert.deepEqual(t3.map((x) => x.type), ["task", "grocery", "task"]);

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

test("live fail 1: Book dentist tomorrow 10, cook biryani tomorrow lunch, track yoga every morning, paid AED25 taxi", async () => {
  const input =
    "Book dentist tomorrow 10, cook biryani tomorrow lunch, track yoga every morning, paid AED25 taxi";
  const res = await processSamQuery({ message: input, contextData: ctx });
  assert.equal(res.actions.length, 4, `Got ${JSON.stringify(res.actions)}`);
  const task = res.actions.find((a) => a.type === "CREATE_TASK");
  const meal = res.actions.find((a) => a.type === "CREATE_MEAL");
  const habit = res.actions.find((a) => a.type === "CREATE_HABIT");
  const exp = res.actions.find((a) => a.type === "CREATE_EXPENSE");

  assert.ok(task && /dentist/i.test(task.entities.title) && !/\b10\b/.test(task.entities.title));
  assert.equal(task.entities.dueDate, "2026-12-29");
  assert.equal(task.entities.time, "10:00");
  assert.ok(meal && /biryani/i.test(meal.entities.mealName) && meal.entities.mealType === "lunch" && meal.entities.dateStr === "2026-12-29");
  assert.ok(habit && /yoga/i.test(habit.entities.habitName) && habit.entities.frequency === "daily");
  assert.ok(exp && Number(exp.entities.amount) === 25 && /taxi/i.test(exp.entities.title) && exp.entities.category === "Transport");
});

test("live fail 2: Buy milk tomorrow, add note call landlord, remind call bank tomorrow 11, track stretching daily", async () => {
  const input =
    "Buy milk tomorrow, add note call landlord, remind call bank tomorrow 11, track stretching daily";
  const res = await processSamQuery({ message: input, contextData: ctx });
  assert.equal(res.actions.length, 4, `Got ${JSON.stringify(res.actions)}`);
  const groc = res.actions.find((a) => a.type === "CREATE_GROCERY");
  const note = res.actions.find((a) => a.type === "CREATE_NOTE");
  const task = res.actions.find((a) => a.type === "CREATE_TASK");
  const habit = res.actions.find((a) => a.type === "CREATE_HABIT");

  assert.ok(groc && groc.entities.items.some((i) => /milk/i.test(i)), `Expected Grocery Milk, got ${JSON.stringify(res.actions)}`);
  assert.ok(note && /call landlord/i.test(note.entities.heading), `Expected Note Call landlord, got ${JSON.stringify(res.actions)}`);
  assert.ok(task && /call bank/i.test(task.entities.title) && task.entities.dueDate === "2026-12-29" && task.entities.time === "11:00", `Expected Task Call bank 11:00, got ${JSON.stringify(res.actions)}`);
  assert.ok(habit && /stretching/i.test(habit.entities.habitName) && habit.entities.frequency === "daily");
});

test("random order: expense first, meal second, unseen grocery, habit last", async () => {
  const input = "spent AED42 coffee today, cook ramen Friday dinner, need soap, track meditation every evening";
  const res = await processSamQuery({ message: input, contextData: ctx });
  assert.equal(res.actions.length, 4, `Got ${JSON.stringify(res.actions)}`);
  assert.equal(res.actions[0].type, "CREATE_EXPENSE");
  assert.equal(res.actions[1].type, "CREATE_MEAL");
  assert.equal(res.actions[2].type, "CREATE_GROCERY");
  assert.equal(res.actions[3].type, "CREATE_HABIT");
  assert.equal(res.actions[0].entities.amount, 42);
  assert.equal(res.actions[0].entities.category, "Food & Dining");
});

test("minor defects: clean expense title/category, preserve full habit name, keep grocery date, no duplicate note body", async () => {
  const input =
    "I paid AED25 ZZ ember taxi, track ZZ ember yoga every morning, buy milk tomorrow, add note call landlord";
  const res = await processSamQuery({ message: input, contextData: ctx });
  assert.equal(res.actions.length, 4, `Got ${JSON.stringify(res.actions)}`);

  const exp = res.actions.find((a) => a.type === "CREATE_EXPENSE");
  assert.ok(exp, "Expected expense");
  assert.equal(/\bI\b/.test(exp.entities.title), false, `Expense title still has leading I: "${exp.entities.title}"`);
  assert.equal(exp.entities.category, "Transport", `Expected Transport, got ${exp.entities.category}`);

  const habit = res.actions.find((a) => a.type === "CREATE_HABIT");
  assert.ok(habit && /ZZ/i.test(habit.entities.habitName) && /yoga/i.test(habit.entities.habitName), `Habit lost custom name: ${JSON.stringify(habit?.entities)}`);

  const groc = res.actions.find((a) => a.type === "CREATE_GROCERY");
  assert.ok(groc && groc.entities.date === "2026-12-29" && groc.entities.dateLabel === "Tomorrow", `Grocery dropped tomorrow date: ${JSON.stringify(groc?.entities)}`);

  const note = res.actions.find((a) => a.type === "CREATE_NOTE");
  assert.ok(note && note.entities.heading === "Call landlord" && note.entities.description === "", `Note duplicated heading into description: ${JSON.stringify(note?.entities)}`);
});

test("expense boundary lock: buy milk tomorrow, I paid AED32 taxi & Remind call bank, I paid AED20 taxi", async () => {
  const r1 = await processSamQuery({ message: "buy milk tomorrow, I paid AED32 taxi", contextData: ctx });
  assert.equal(r1.actions.length, 2, `Got ${JSON.stringify(r1.actions)}`);
  assert.equal(r1.actions[0].type, "CREATE_GROCERY");
  assert.equal(r1.actions[0].entities.date, "2026-12-29");
  assert.equal(r1.actions[1].type, "CREATE_EXPENSE");
  assert.equal(r1.actions[1].entities.title, "Taxi");
  assert.equal(r1.actions[1].entities.amount, 32);
  assert.equal(r1.actions[1].entities.category, "Transport");
  assert.equal(r1.actions[1].entities.date, "2026-12-28");

  const r2 = await processSamQuery({ message: "Remind call bank, I paid AED20 taxi", contextData: ctx });
  assert.equal(r2.actions.length, 2, `Got ${JSON.stringify(r2.actions)}`);
  assert.equal(r2.actions[0].type, "CREATE_TASK");
  assert.match(r2.actions[0].entities.title, /call bank/i);
  assert.equal(r2.actions[1].type, "CREATE_EXPENSE");
  assert.equal(r2.actions[1].entities.title, "Taxi");
  assert.equal(r2.actions[1].entities.amount, 20);
  assert.equal(r2.actions[1].entities.category, "Transport");
});

test("expense clause boundary holds across ALL 8 positions in an 8-intent shuffle", async () => {
  const expenseClause = "I paid AED32 taxi";
  const others = [
    "buy milk tomorrow",
    "add note call landlord",
    "Book dentist Friday 10",
    "cook biryani Sunday lunch",
    "track ZZ ember yoga every morning",
    "need soap",
    "remind call bank tomorrow 11",
  ];

  for (let pos = 0; pos < 8; pos += 1) {
    const ordered = [...others];
    ordered.splice(pos, 0, expenseClause);
    const msg = ordered.join(", ");
    const res = await processSamQuery({ message: msg, contextData: ctx });
    assert.equal(res.actions.length, 8, `Pos ${pos + 1} expected 8 actions, got ${res.actions.length}: ${JSON.stringify(res.actions.map((a) => a.type))}`);

    const exp = res.actions[pos];
    assert.equal(exp.type, "CREATE_EXPENSE", `Pos ${pos + 1} expense shifted`);
    assert.equal(exp.entities.title, "Taxi", `Pos ${pos + 1} title leaked: "${exp.entities.title}"`);
    assert.equal(exp.entities.amount, 32);
    assert.equal(exp.entities.category, "Transport", `Pos ${pos + 1} category leaked: "${exp.entities.category}"`);
    assert.equal(exp.entities.date, "2026-12-28", `Pos ${pos + 1} date leaked: "${exp.entities.date}"`);
  }
});
