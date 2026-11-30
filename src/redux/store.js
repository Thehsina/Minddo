// src/redux/store.js
import { configureStore } from "@reduxjs/toolkit";
import tasksReducer from "./tasksSlice.js";
import notesReducer from "./notesSlice.js";
import groceryReducer from "./grocerySlice.js";
import habitsReducer from "./habitsSlice.js";
import mealsReducer from "./mealsSlice.js";
import expensesReducer from "./expensesSlice.js";
import profileReducer from "./profileSlice.js";

export const store = configureStore({
  reducer: {
    tasks: tasksReducer,
    notes: notesReducer,
    grocery: groceryReducer,
    habits: habitsReducer,
    meals: mealsReducer,
    expenses: expensesReducer,
    profile: profileReducer,
  },
});