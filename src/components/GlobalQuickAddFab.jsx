import { useLocation, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";

const FAB_CONFIG = {
  "/dashboard": { label: "New Task", navigateTo: "/tasks", event: "minddo:quick-add-task" },
  "/tasks": { label: "New Task", event: "minddo:quick-add-task" },
  "/habits": { label: "New Habit", event: "minddo:quick-add-habit" },
  "/expenses": { label: "Add Expense", event: "minddo:quick-add-expense" },
  "/money": { label: "Add Expense", event: "minddo:quick-add-expense" },
  "/grocery": { label: "Add Grocery Item", event: "minddo:quick-add-grocery" },
  "/meal-planner": { label: "Add Meal", event: "minddo:quick-add-meal" },
  "/notes": { label: "New Note", event: "minddo:quick-add-note" },
  "/calendar": { label: "New Event", event: "minddo:quick-add-event" },
};

/**
 * One clear, thumb-friendly primary "+" FAB on the bottom-right (mobile & tablet).
 * Always positioned opposite Sam AI (bottom-left on mobile) so they never overlap.
 */
export default function GlobalQuickAddFab() {
  const location = useLocation();
  const navigate = useNavigate();

  const config = FAB_CONFIG[location.pathname];
  if (!config) return null;

  const handleClick = () => {
    if (config.navigateTo && config.navigateTo !== location.pathname) {
      navigate(config.navigateTo, { state: { openQuickAdd: true } });
      return;
    }
    window.dispatchEvent(new CustomEvent(config.event));
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={config.label}
      title={config.label}
      className="lg:hidden fixed right-3.5 bottom-[calc(4.6rem+env(safe-area-inset-bottom))] z-40 flex h-13 w-13 items-center justify-center rounded-full bg-gradient-to-br from-[#703ceb] to-teal-500 text-white shadow-xl shadow-[#703ceb]/30 ring-2 ring-white dark:ring-[#121216] transition-transform hover:scale-105 active:scale-95 focus:outline-none focus:ring-4 focus:ring-[#703ceb]/40 cursor-pointer"
    >
      <Plus className="h-6 w-6 stroke-[2.5]" aria-hidden="true" />
    </button>
  );
}
