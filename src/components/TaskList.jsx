// src/components/TaskList.jsx
import { useEffect, useState, useRef } from "react";
import { useDispatch } from "react-redux";
import {
  addTaskFirestore,
  updateTaskFirestore,
  toggleTaskFirestore,
  deleteTaskFirestore,
} from "../redux/tasksSlice";
import { fetchTaskSubtasks, createTaskSubtask, toggleTaskSubtask, deleteTaskSubtask } from "../utils/subtasks";
import TaskDetailsModal, { priorityMeta } from "./TaskDetailsModal";
import FocusModeModal from "./FocusModeModal";
import { InfoIcon } from "./Icons";
import { Plus, Trash2, CheckSquare } from "lucide-react";
import SwipeableRow from "./SwipeableRow";
import EmptyState from "./EmptyState";
import { triggerHaptic } from "../utils/haptics";

import { formatDue, buildDueDate, parseTaskDate } from "../utils/dateUtils";
import { useLocale } from "../LocaleContext";

const createEmptyDraft = () => ({
  id: "new",
  title: "",
  note: "",
  dueDate: "",
  dueTime: "",
  dateEnabled: false,
  timeEnabled: false,
  priority: "None",
  list: "Reminders",
  repeat: "Never",
  organization: "",
  placesPeople: "",
  locationType: "none",
  locationReminder: false,
  locationName: "",
  completed: false,
});

const validateTaskFields = ({
  title,
  dateEnabled,
  dueDate,
  timeEnabled,
  dueTime,
  locationType,
  locationName,
}) => {
  const errors = {};
  const trimmedTitle = title?.trim() || "";

  if (!trimmedTitle) {
    errors.title = "Task title is required.";
  } else if (trimmedTitle.length < 2) {
    errors.title = "Task title must be at least 2 characters.";
  }

  if (dateEnabled && !dueDate) {
    errors.dueDate = "Please select a date.";
  }

  if (timeEnabled && dateEnabled && !dueTime) {
    errors.dueTime = "Please select a time.";
  }

  if (locationType === "custom" && !locationName?.trim()) {
    errors.locationName = "Please enter a custom location.";
  }

  return errors;
};

const taskToFormState = (task, timezone = null) => {
  const parsed = parseTaskDate(task.dueDate, task.timeEnabled ?? task.hasTime, timezone);

  let locationType = task.locationType || "none";
  if (!task.locationType && task.locationReminder) {
    const name = task.locationName || "";
    if (name === "Current") locationType = "current";
    else if (name === "Getting In") locationType = "gettingOut";
    else if (name === "Getting Out") locationType = "gettingOut";
    else if (name) locationType = "custom";
  }

  return {
    id: task.id || "new",
    title: task.title || "",
    note: task.note || "",
    dueDate: parsed.dateStr,
    dueTime: parsed.timeStr,
    dateEnabled: parsed.dateEnabled,
    timeEnabled: parsed.timeEnabled,
    priority: task.priority || "None",
    list: task.category || task.list || "Reminders",
    repeat: task.repeat || "Never",
    organization: task.organization || "",
    placesPeople: task.placesPeople || "",
    locationType,
    locationReminder: task.locationReminder || locationType !== "none",
    locationName: task.locationName || "",
    completed: task.completed || false,
  };
};

export default function TaskList({ tasks }) {
  const dispatch = useDispatch();
  const { timezone } = useLocale();
  const [infoTask, setInfoTask] = useState(null);
  const [infoErrors, setInfoErrors] = useState({});
  const [infoSubtasks, setInfoSubtasks] = useState([]);
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const [subtasksByTask, setSubtasksByTask] = useState({});
  const [focusTask, setFocusTask] = useState(null);
  const [popId, setPopId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [taskToast, setTaskToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showTaskToast = (message, undoTask = null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setTaskToast({ message, undoTask });
    toastTimerRef.current = setTimeout(() => setTaskToast(null), undoTask ? 5000 : 3000);
  };

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    const onQuickAdd = () => openInfo(createEmptyDraft());
    window.addEventListener("minddo:quick-add-task", onQuickAdd);
    return () => window.removeEventListener("minddo:quick-add-task", onQuickAdd);
  }, []);

  const handleToggleWithFeedback = (task) => {
    if (!task.completed) {
      triggerHaptic([12, 20, 12]);
      setPopId(task.id);
      setTimeout(() => setPopId(null), 320);
      showTaskToast(`Completed "${task.title}"`);
    } else {
      showTaskToast(`Marked "${task.title}" active`);
    }
    dispatch(toggleTaskFirestore(task));
  };

  useEffect(() => {
    if (!tasks.length) {
      setSubtasksByTask({});
      return;
    }

    let active = true;

    const load = async () => {
      const nextState = {};
      for (const task of tasks) {
        if (!task?.id || task.id === "new") continue;
        try {
          nextState[task.id] = await fetchTaskSubtasks(task.id);
        } catch (error) {
          console.error("Failed to load subtasks:", error);
          nextState[task.id] = [];
        }
      }

      if (active) setSubtasksByTask(nextState);
    };

    load();
    return () => { active = false; };
  }, [tasks]);

  const loadSubtasksForTask = async (taskId) => {
    if (!taskId || taskId === "new") {
      setInfoSubtasks([]);
      return;
    }

    try {
      const taskSubtasks = await fetchTaskSubtasks(taskId);
      setInfoSubtasks(taskSubtasks);
      setSubtasksByTask((prev) => ({ ...prev, [taskId]: taskSubtasks }));
    } catch (error) {
      console.error("Could not load task subtasks:", error);
      setInfoSubtasks([]);
    }
  };

  const openInfo = async (task) => {
    setInfoErrors({});
    setSubtaskDraft("");
    setInfoTask(taskToFormState(task, timezone));
    await loadSubtasksForTask(task?.id);
  };

  const closeInfo = () => {
    setInfoTask(null);
    setInfoErrors({});
  };

  const handleInfoChange = (updates) => {
    setInfoTask((prev) => ({ ...prev, ...updates }));
    const cleared = {};
    Object.keys(updates).forEach((key) => {
      if (infoErrors[key]) cleared[key] = "";
    });
    if (Object.keys(cleared).length) {
      setInfoErrors((prev) => ({ ...prev, ...cleared }));
    }
  };

  const handleAddSubtask = async () => {
    if (!infoTask?.id || infoTask.id === "new") return;
    const title = subtaskDraft.trim();
    if (!title) return;

    try {
      const created = await createTaskSubtask(infoTask.id, title);
      if (!created) return;

      const next = [...infoSubtasks, created];
      setInfoSubtasks(next);
      setSubtasksByTask((prev) => ({ ...prev, [infoTask.id]: next }));
      setSubtaskDraft("");
    } catch (error) {
      console.error("Add subtask failed:", error);
      setInfoErrors({ form: "Unable to add subtask right now." });
    }
  };

  const handleToggleSubtask = async (subtaskId, nextCompleted) => {
    if (!infoTask?.id || !subtaskId) return;

    try {
      await toggleTaskSubtask(infoTask.id, subtaskId, nextCompleted);
      const next = infoSubtasks.map((subtask) =>
        subtask.id === subtaskId ? { ...subtask, completed: Boolean(nextCompleted) } : subtask
      );
      setInfoSubtasks(next);
      setSubtasksByTask((prev) => ({ ...prev, [infoTask.id]: next }));
    } catch (error) {
      console.error("Toggle subtask failed:", error);
      setInfoErrors({ form: "Unable to update this step right now." });
    }
  };

  const handleDeleteSubtask = async (subtaskId) => {
    if (!infoTask?.id || !subtaskId) return;

    try {
      await deleteTaskSubtask(infoTask.id, subtaskId);
      const next = infoSubtasks.filter((subtask) => subtask.id !== subtaskId);
      setInfoSubtasks(next);
      setSubtasksByTask((prev) => ({ ...prev, [infoTask.id]: next }));
    } catch (error) {
      console.error("Delete subtask failed:", error);
      setInfoErrors({ form: "Unable to remove this step right now." });
    }
  };

  const saveInfo = async () => {
    const errors = validateTaskFields(infoTask);
    if (Object.keys(errors).length > 0) {
      setInfoErrors(errors);
      return;
    }

    const dueDate = buildDueDate(
      infoTask.dateEnabled,
      infoTask.dueDate,
      infoTask.timeEnabled,
      infoTask.dueTime,
      timezone
    );

    const cleaned = {
      title: infoTask.title.trim(),
      note: infoTask.note || "",
      dueDate,
      priority: infoTask.priority || "None",
      category: infoTask.list || "Reminders",
      repeat: infoTask.repeat || "Never",
      organization: infoTask.organization?.trim() || "",
      placesPeople: infoTask.placesPeople?.trim() || "",
      locationType: infoTask.locationType || "none",
      locationReminder: infoTask.locationType !== "none",
      locationName: infoTask.locationName?.trim() || "",
      completed: infoTask.completed || false,
    };

    try {
      if (!infoTask.id || infoTask.id === "new") {
        await dispatch(addTaskFirestore(cleaned));
        showTaskToast(`Added task "${cleaned.title}"`);
      } else {
        await dispatch(updateTaskFirestore({ id: infoTask.id, ...cleaned }));
        showTaskToast(`Updated "${cleaned.title}"`);
      }
      closeInfo();
    } catch (err) {
      console.error(`Save failed: ${err && err.stack ? err.stack : err}`);
      setInfoErrors({ form: err?.message || "Failed to save task. Please try again." });
    }
  };

  const getPriorityDot = (p) => {
    const val = (p || "").toLowerCase();
    if (val === "high") return "bg-rose-500 shadow-xs shadow-rose-500/50";
    if (val === "medium") return "bg-amber-500 shadow-xs shadow-amber-500/50";
    if (val === "low") return "bg-blue-400 shadow-xs shadow-blue-400/50";
    return "bg-slate-300 dark:bg-slate-700 opacity-40";
  };

  const renderTaskRow = (task) => {
    if (!task || typeof task !== "object") return null;
    const rawSubtasks = subtasksByTask[task.id];
    const taskSubtasks = Array.isArray(rawSubtasks) ? rawSubtasks : [];
    const completedSubtasks = taskSubtasks.filter((subtask) => Boolean(subtask?.completed)).length;
    const priorityText = String(task.priority || "None");
    const priorityBadge =
      priorityText.toLowerCase() === "high"
        ? "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300"
        : priorityText.toLowerCase() === "medium"
        ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
        : priorityText.toLowerCase() === "low"
        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
        : "";

    return (
      <SwipeableRow
        key={task.id}
        isCompleted={Boolean(task.completed)}
        onComplete={() => handleToggleWithFeedback(task)}
        onEdit={() => openInfo(task)}
        onDelete={() => dispatch(deleteTaskFirestore(task.id))}
      >
        <div
          className="group flex items-center justify-between gap-2 border border-slate-200/80 dark:border-slate-800/80 rounded-xl px-3 py-2.5 sm:py-2 bg-slate-50/90 hover:bg-slate-100/90 dark:bg-[#1a1a22] dark:hover:bg-[#23232e] transition-all duration-150 max-w-full overflow-hidden min-h-[52px]"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {/* Checkbox with 44px touch target on mobile */}
            <button
              type="button"
              onClick={() => handleToggleWithFeedback(task)}
              className={`flex items-center justify-center min-h-[44px] min-w-[44px] -ml-2 sm:min-h-0 sm:min-w-0 sm:ml-0 cursor-pointer shrink-0 ${
                popId === task.id ? "animate-check-pop" : ""
              }`}
              aria-label={task.completed ? `Mark ${task.title} as incomplete` : `Mark ${task.title} as complete`}
            >
              <input
                type="checkbox"
                checked={Boolean(task.completed)}
                onChange={() => {}}
                tabIndex={-1}
                aria-hidden="true"
                className="h-5 w-5 sm:h-4.5 sm:w-4.5 accent-[#703ceb] rounded pointer-events-none shrink-0"
              />
            </button>

            <div className="min-w-0 flex-1" onClick={() => openInfo(task)}>
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`h-2 w-2 rounded-full shrink-0 ${getPriorityDot(task.priority)}`}
                  aria-hidden="true"
                />
                <span
                  className={`text-sm font-semibold truncate cursor-pointer hover:text-[#703ceb] dark:hover:text-[#b794ff] transition-colors flex-1 min-w-0 ${
                    task.completed ? "text-slate-500 dark:text-slate-400 line-through" : "text-slate-900 dark:text-white"
                  }`}
                >
                  {task.title || "(Untitled)"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-0.5 pl-3.5">
                {priorityBadge && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${priorityBadge}`}>
                    {priorityText}
                  </span>
                )}
                {task.dueDate && (
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {formatDue(task.dueDate, task.hasTime, timezone)}
                  </span>
                )}
                {taskSubtasks.length > 0 && (
                  <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-200/70 dark:bg-slate-800 px-1.5 py-0.2 rounded-md shrink-0">
                    {completedSubtasks}/{taskSubtasks.length} steps
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-0.5 opacity-100 transition-opacity shrink-0">
            <button
              type="button"
              onClick={() => openInfo(task)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-[#703ceb] hover:bg-indigo-50 dark:text-slate-300 dark:hover:bg-indigo-500/15 transition-colors min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 flex items-center justify-center cursor-pointer"
              aria-label={`Details for ${task.title}`}
            >
              <InfoIcon />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(task)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-300 dark:hover:bg-rose-500/15 transition-colors min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 flex items-center justify-center cursor-pointer"
              aria-label={`Delete ${task.title}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </SwipeableRow>
    );
  };

  return (
    <div className="lg:flex-1 flex flex-col lg:min-h-0 lg:overflow-hidden max-w-full">
      {/* Header Row with Task List title & Add task button */}
      <div className="flex items-center justify-between gap-3 mb-2 shrink-0">
        <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
          Task List
          <span className="rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 px-2 py-0.5 text-[10px] sm:text-xs font-bold">
            {tasks.length}
          </span>
        </h2>

        <button
          type="button"
          onClick={() => openInfo(createEmptyDraft())}
          className="inline-flex min-h-[36px] sm:min-h-0 items-center justify-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1.5 sm:px-3 sm:py-1.5 text-xs font-bold text-white shadow-2xs transition-all active:scale-95 shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add task</span>
        </button>
      </div>

      {/* Task list area */}
      <div className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto pr-0 sm:pr-1 space-y-1.5 max-w-full">
        {tasks.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title="No tasks match this view"
            description="Create a task or clear your active filters to see everything on your plate."
            actionLabel="Add task"
            onAction={() => openInfo(createEmptyDraft())}
          />
        ) : (
          tasks.map((task) => renderTaskRow(task))
        )}
      </div>

      {deleteTarget && (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#16161d]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete task?</h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Remove &ldquo;{deleteTarget.title}&rdquo; permanently?
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const snapshot = { ...deleteTarget };
                  dispatch(deleteTaskFirestore(deleteTarget.id));
                  setDeleteTarget(null);
                  showTaskToast(`Deleted "${snapshot.title}"`, snapshot);
                }}
                className="min-h-[44px] rounded-xl bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {taskToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-2xl bg-slate-900 text-white px-4 py-2.5 text-xs font-semibold shadow-xl border border-slate-700/80 max-w-[calc(100vw-32px)]"
        >
          <span className="truncate">{taskToast.message}</span>
          {taskToast.undoTask && (
            <button
              type="button"
              onClick={() => {
                const restore = taskToast.undoTask;
                setTaskToast(null);
                dispatch(addTaskFirestore(restore));
                showTaskToast(`Restored "${restore.title}"`);
              }}
              className="shrink-0 rounded-lg bg-[#703ceb] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#5f2fd0] cursor-pointer"
            >
              Undo
            </button>
          )}
        </div>
      )}

      {infoTask && (
        <TaskDetailsModal
          task={infoTask}
          errors={infoErrors}
          subtasks={infoSubtasks}
          subtaskDraft={subtaskDraft}
          onChange={handleInfoChange}
          onClose={closeInfo}
          onSave={saveInfo}
          onSubtaskDraftChange={setSubtaskDraft}
          onAddSubtask={handleAddSubtask}
          onToggleSubtask={handleToggleSubtask}
          onDeleteSubtask={handleDeleteSubtask}
          onOpenFocusMode={() => setFocusTask(infoTask)}
        />
      )}

      {focusTask && (
        <FocusModeModal
          task={focusTask}
          onClose={() => setFocusTask(null)}
          subtasks={infoSubtasks}
          onCompleteTask={() => {
            dispatch(updateTaskFirestore({ ...focusTask, completed: true, status: "completed" }));
            setFocusTask(null);
            closeInfo();
          }}
        />
      )}
    </div>
  );
}
