import test from "node:test";
import assert from "node:assert/strict";
import {
  DEMO_ACTIVE_KEY,
  getDemoCredentials,
  isDemoMode,
  isDemoUser,
  resetReduxStoreForExit,
  setDemoActive,
} from "./demoSession.js";
import { store } from "../redux/store.js";
import { setTasks } from "../redux/tasksSlice.js";

function createMockLocalStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(index) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
  };
}

test("demo session flag and demo user matching work across refresh", () => {
  globalThis.localStorage = createMockLocalStorage();
  const { email } = getDemoCredentials();

  assert.equal(isDemoMode(), false);
  setDemoActive(true);
  assert.equal(isDemoMode(), true);
  assert.equal(localStorage.getItem(DEMO_ACTIVE_KEY), "true");
  assert.equal(isDemoUser({ id: "u1", email }), true);
  assert.equal(isDemoUser({ id: "u2", email: "other@example.com" }), true);

  setDemoActive(false);
  assert.equal(isDemoMode(), false);
  assert.equal(isDemoUser({ id: "u2", email: "other@example.com" }), false);
  assert.equal(isDemoUser({ id: "u1", email }), true);

  delete globalThis.localStorage;
});

test("resetReduxStoreForExit clears store state and demo flag", () => {
  globalThis.localStorage = createMockLocalStorage({
    [DEMO_ACTIVE_KEY]: "true",
    "tm.weekly_grocery_budget": "240",
  });
  store.dispatch(setTasks([{ id: "t1", title: "Demo Task" }]));
  assert.equal(store.getState().tasks.length, 1);

  resetReduxStoreForExit(store.dispatch);

  assert.equal(isDemoMode(), false);
  assert.equal(store.getState().tasks.length, 0);
  assert.equal(store.getState().profile.weekly_grocery_budget, 240);

  delete globalThis.localStorage;
});
