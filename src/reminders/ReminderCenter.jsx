import { useEffect, useMemo, useRef, useState } from "react";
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
  const [toast, setToast] = useState("");
  const toastTimerRef = useRef(null);

  // Never keep a reminder toast lingering across page navigation
  useEffect(() => {
    setToast("");
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, [location.pathname]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showAutoToast = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    // Strict 4-second auto-dismiss
    toastTimerRef.current = window.setTimeout(() => {
      setToast("");
      toastTimerRef.current = null;
    }, 4000);
  };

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
    // Do not fire reminder toasts on public login / legal screens
    const publicPaths = ["/", "/login", "/signin", "/signup", "/privacy", "/delete-account", "/splash"];
    if (publicPaths.includes(location.pathname)) return;

    const tick = () => {
      const now = Date.now();
      const fired = readFiredMap();
      const settings = readNotificationSettings();
      if (!settings.enabled) return;

      for (const { task } of pendingReminders) {
        const key = `${task.id}:${task.remindAt || task.reminderAt || task.dueDate || ""}`;
        if (fired[key]) continue;

        fired[key] = now;
        writeFiredMap(fired);

        const message =
          task.priority?.toLowerCase() === "high"
            ? `High priority: ${task.title}`
            : `Reminder: ${task.title}`;

        addNotification({
          id: `task-reminder-${task.id}`,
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

        showAutoToast(message);
        triggerBrowserNotification("Minddo Task Reminder", message);
        break;
      }

      const savedNotifications = readNotifications();
      const reminderRecords = readReminders();
      for (const record of reminderRecords) {
        const scheduled = new Date(record.scheduledAt || record.createdAt || 0).getTime();
        const key = `saved-reminder-${record.id}`;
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
        showAutoToast(`Reminder: ${record.title}`);
        break;
      }
    };

    tick();
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, [pendingReminders, location.pathname]);

  return (
    <Toast
      message={toast}
      onClose={() => {
        setToast("");
        if (toastTimerRef.current) {
          window.clearTimeout(toastTimerRef.current);
          toastTimerRef.current = null;
        }
      }}
    />
  );
}
