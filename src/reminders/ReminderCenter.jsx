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

function safeParseDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export default function ReminderCenter() {
  const tasks = useSelector((state) => state.tasks);
  const location = useLocation();
  const [activeToast, setActiveToast] = useState("");
  const queueRef = useRef([]);
  const seenKeysRef = useRef(new Set());
  const toastTimerRef = useRef(null);

  const showNextFromQueue = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }

    const next = queueRef.current.shift();
    if (!next) {
      setActiveToast("");
      return;
    }

    setActiveToast(next);
    // Strict 4-second auto-dismiss, then advance queue
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      showNextFromQueue();
    }, 4000);
  }, []);

  const enqueueToast = useCallback(
    (uniqueKey, msg) => {
      if (!msg || seenKeysRef.current.has(uniqueKey)) return;
      seenKeysRef.current.add(uniqueKey);
      queueRef.current.push(msg);

      // Only start timer if nothing is currently displayed (max 1 toast at a time)
      if (!toastTimerRef.current) {
        showNextFromQueue();
      }
    },
    [showNextFromQueue]
  );

  const dismissCurrent = useCallback(() => {
    showNextFromQueue();
  }, [showNextFromQueue]);

  // Never keep a reminder toast lingering across page navigation
  useEffect(() => {
    queueRef.current = [];
    setActiveToast("");
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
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
    const publicPaths = [
      "/",
      "/login",
      "/signin",
      "/signup",
      "/reset-password",
      "/privacy",
      "/delete-account",
      "/splash",
    ];
    if (publicPaths.includes(location.pathname)) return;

    const tick = () => {
      const now = Date.now();
      const fired = readFiredMap();
      const settings = readNotificationSettings();
      if (!settings.enabled) return;

      for (const { task } of pendingReminders) {
        const dueDay = String(task.remindAt || task.reminderAt || task.dueDate || "").slice(0, 10);
        const key = `task:${task.id}:${dueDay}`;
        if (fired[key]) continue;

        fired[key] = now;
        writeFiredMap(fired);

        const message =
          task.priority?.toLowerCase() === "high"
            ? `High priority: ${task.title}`
            : `Reminder: ${task.title}`;

        addNotification({
          id: `task-reminder-${task.id}-${dueDay}`,
          type: "task",
          title: "Task reminder",
          message,
          scheduledAt: new Date(task.remindAt || task.reminderAt || task.dueDate || Date.now()).toISOString(),
          relatedItemId: task.id,
          relatedItemType: "task",
          route: "/tasks",
          read: false,
          dismissed: false,
        });

        enqueueToast(key, message);
        triggerBrowserNotification("Minddo Task Reminder", message);
        // Process only 1 new reminder per tick so the user is never spammed
        return;
      }

      const savedNotifications = readNotifications();
      const reminderRecords = readReminders();
      for (const record of reminderRecords) {
        const scheduled = new Date(record.scheduledAt || record.createdAt || 0).getTime();
        const key = `saved-reminder:${record.id}`;
        if (scheduled > now || savedNotifications.some((item) => item.id === record.id)) continue;
        if (fired[key]) continue;

        fired[key] = now;
        writeFiredMap(fired);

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

        triggerBrowserNotification("Minddo Reminder", reminderBody);
        enqueueToast(key, `Reminder: ${record.title}`);
        return;
      }
    };

    tick();
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, [pendingReminders, location.pathname, enqueueToast]);

  return <Toast message={activeToast} onClose={dismissCurrent} />;
}
