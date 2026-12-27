import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import Toast from "../components/Notification";
import {
  addNotification,
  createReminderRecord,
  readNotificationSettings,
  readNotifications,
  readReminders,
  triggerBrowserNotification,
  writeFiredMap,
  readFiredMap,
} from "../utils/notifications";

const SESSION_SHOWN_KEY = "minddo.reminderToast.shownKeys";

function readSessionShown() {
  try {
    const raw = sessionStorage.getItem(SESSION_SHOWN_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function writeSessionShown(setObj) {
  try {
    sessionStorage.setItem(SESSION_SHOWN_KEY, JSON.stringify(Array.from(setObj)));
  } catch {
    // ignore storage errors
  }
}

function safeParseDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export default function ReminderCenter() {
  const tasks = useSelector((state) => state.tasks);
  const location = useLocation();
  const [activeToast, setActiveToast] = useState("");
  const toastTimerRef = useRef(null);
  const activeKeyRef = useRef(null);
  const shownOnEntryRef = useRef(false);

  const dismissCurrent = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    if (activeKeyRef.current) {
      const setObj = readSessionShown();
      setObj.add(activeKeyRef.current);
      writeSessionShown(setObj);
      activeKeyRef.current = null;
    }
    setActiveToast("");
  }, []);

  // Hide toast cleanly when switching pages; never loop across routes
  useEffect(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setActiveToast("");
    activeKeyRef.current = null;
  }, [location.pathname]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const pendingReminders = useMemo(() => {
    const now = new Date();
    return (tasks || [])
      .filter((t) => !t.completed)
      .map((t) => ({
        task: t,
        remindAt: safeParseDate(t.remindAt || t.reminderAt || t.dueDate),
      }))
      .filter(({ remindAt }) => remindAt && remindAt <= now)
      .sort((a, b) => a.remindAt - b.remindAt);
  }, [tasks]);

  useEffect(() => {
    // Show maximum 1 reminder toast ONLY on /dashboard entry (other reminders stay in Notifications bell!)
    if (location.pathname !== "/dashboard") return;
    if (shownOnEntryRef.current) return;

    const settings = readNotificationSettings();
    if (!settings.enabled) return;

    const sessionShown = readSessionShown();
    const fired = readFiredMap();
    const now = Date.now();

    // First log any unfired due items into the Notifications panel silently (badge count!)
    let toastCandidate = null;

    for (const { task } of pendingReminders) {
      const dueDay = String(task.remindAt || task.reminderAt || task.dueDate || "").slice(0, 10);
      const key = `task:${task.id}:${dueDay}`;
      const message =
        task.priority?.toLowerCase() === "high"
          ? `High priority: ${task.title}`
          : `Reminder: ${task.title}`;

      if (!fired[key]) {
        fired[key] = now;
        addNotification({
          id: `task-reminder-${task.id}-${dueDay}`,
          type: "task",
          title: "Task reminder",
          message,
          scheduledAt: new Date(task.remindAt || task.reminderAt || task.dueDate || now).toISOString(),
          relatedItemId: task.id,
          relatedItemType: "task",
          route: "/tasks",
          read: false,
          dismissed: false,
        });
      }

      if (!toastCandidate && !sessionShown.has(key)) {
        toastCandidate = { key, message };
      }
    }

    const savedNotifications = readNotifications();
    const reminderRecords = readReminders();
    for (const record of reminderRecords) {
      const scheduled = new Date(record.scheduledAt || record.createdAt || 0).getTime();
      const key = `saved-reminder:${record.id}`;
      if (scheduled > now || savedNotifications.some((item) => item.id === record.id)) continue;

      if (!fired[key]) {
        fired[key] = now;
        const reminderBody = record.message || record.notes || record.title;
        const notification = createReminderRecord({
          title: record.title,
          date: new Date(record.scheduledAt).toISOString().slice(0, 10),
          time: new Date(record.scheduledAt).toTimeString().slice(0, 5),
          notes: reminderBody,
          relatedType: record.relatedItemType || "reminder",
          relatedId: record.relatedItemId || null,
          route: record.route || "/tasks",
        });
        addNotification({
          id: record.id,
          type: "reminder",
          title: notification.title,
          message: reminderBody,
          scheduledAt: notification.scheduledAt,
          relatedItemId: notification.relatedItemId,
          relatedItemType: notification.relatedItemType,
          route: record.route || "/tasks",
          read: false,
          dismissed: false,
        });
      }

      if (!toastCandidate && !sessionShown.has(key)) {
        toastCandidate = { key, message: `Reminder: ${record.title}` };
      }
    }

    writeFiredMap(fired);

    if (toastCandidate) {
      shownOnEntryRef.current = true;
      sessionShown.add(toastCandidate.key);
      writeSessionShown(sessionShown);
      activeKeyRef.current = toastCandidate.key;
      setActiveToast(toastCandidate.message);
      triggerBrowserNotification("Minddo Reminder", toastCandidate.message);

      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        toastTimerRef.current = null;
        activeKeyRef.current = null;
        setActiveToast("");
      }, 4000);
    }
  }, [pendingReminders, location.pathname]);

  return <Toast message={activeToast} onClose={dismissCurrent} />;
}
