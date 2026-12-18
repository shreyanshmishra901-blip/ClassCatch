import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Bell,
  BellRing,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Link2,
  ShieldCheck,
} from "lucide-react";
import { useTasks } from "../context/useTasks";
import { api } from "../lib/api";

function getUrgency(deadline) {
  if (!deadline) return null;
  const due = new Date(deadline);
  if (Number.isNaN(due.getTime())) return null;
  const diffHours = (due.getTime() - Date.now()) / (1000 * 60 * 60);
  if (diffHours < 0) return { label: "Overdue", tone: "bg-rose-100 text-rose-800" };
  if (diffHours <= 24) return { label: "Due in 24h", tone: "bg-amber-100 text-amber-800" };
  if (diffHours <= 72) return { label: "Due in 3 days", tone: "bg-sky-100 text-sky-800" };
  return { label: "Upcoming", tone: "bg-slate-100 text-slate-700" };
}

export default function CalendarPage() {
  const { tasks, approveCalendarEvent, accessToken } = useTasks();
  const [calendarStatus, setCalendarStatus] = useState({
    configured: false,
    connected: false,
    email: null,
  });
  const [statusError, setStatusError] = useState("");
  const [approvingId, setApprovingId] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [browserNotifyState, setBrowserNotifyState] = useState(
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );

  useEffect(() => {
    let active = true;
    api
      .getCalendarStatus(accessToken)
      .then((data) => {
        if (active) setCalendarStatus(data);
      })
      .catch(() => {
        // Backend may still be offline while previewing frontend
      });
    return () => {
      active = false;
    };
  }, [accessToken]);

  const awaitingApproval = useMemo(
    () => tasks.filter((t) => t.status === "pending" && t.deadline && !t.calendarApproved),
    [tasks]
  );

  const missingDeadlineTasks = useMemo(
    () => tasks.filter((t) => t.status === "pending" && !t.deadline),
    [tasks]
  );

  const approvedTasks = useMemo(
    () => tasks.filter((t) => t.calendarApproved),
    [tasks]
  );

  const upcomingReminders = useMemo(() => {
    return [...tasks]
      .filter((t) => t.status === "pending" && t.deadline)
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  }, [tasks]);

  const handleConnectGoogle = async () => {
    setStatusError("");
    try {
      const data = await api.getCalendarAuthUrl(accessToken);
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      setStatusError(err.message);
    }
  };

  const handleApprove = async (taskId) => {
    setApprovingId(taskId);
    setStatusError("");
    setActionMessage("");
    try {
      const result = await approveCalendarEvent(taskId);
      setActionMessage(
        result?.syncedToGoogle
          ? "Event approved and added to your Google Calendar."
          : "Event approved in ClassCatch. Connect Google Calendar credentials in backend .env to sync externally."
      );
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setApprovingId("");
    }
  };

  const enableBrowserNotifications = async () => {
    if (typeof Notification === "undefined") return;
    const permission = await Notification.requestPermission();
    setBrowserNotifyState(permission);
    if (permission === "granted" && upcomingReminders.length > 0) {
      const next = upcomingReminders[0];
      new Notification("ClassCatch Reminder Active", {
        body: `Next deadline: ${next.title} (${new Date(next.deadline).toLocaleString()})`,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Google Calendar &amp; Reminders
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            ClassCatch never creates external calendar events without your explicit approval.
          </p>
        </div>

        <button
          type="button"
          onClick={handleConnectGoogle}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-xs hover:bg-slate-50"
        >
          <Link2 className="h-4 w-4 text-indigo-600" />
          {calendarStatus.connected ? "Reconnect Google Calendar" : "Connect Google Calendar"}
        </button>
      </div>

      {/* Connection Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              calendarStatus.connected
                ? "bg-emerald-50 text-emerald-600"
                : "bg-indigo-50 text-indigo-600"
            }`}
          >
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {calendarStatus.connected
                ? `Connected to Google Calendar${calendarStatus.email ? ` (${calendarStatus.email})` : ""}`
                : "Approval-First Calendar Sync"}
            </p>
            <p className="text-xs text-slate-500">
              {calendarStatus.configured
                ? calendarStatus.connected
                  ? "Approved events will sync directly to your Google Calendar."
                  : "Click 'Connect Google Calendar' above to authorize OAuth2 event creation."
                : "Configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env to enable live Google Calendar sync."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={enableBrowserNotifications}
          disabled={browserNotifyState === "granted" || browserNotifyState === "unsupported"}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-70"
        >
          <BellRing className="h-4 w-4" />
          {browserNotifyState === "granted"
            ? "Browser Reminders Enabled"
            : browserNotifyState === "unsupported"
              ? "Notifications Unsupported"
              : "Enable Browser Reminders"}
        </button>
      </div>

      {statusError && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{statusError}</span>
        </div>
      )}

      {actionMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Approval Queue */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Awaiting Your Approval ({awaitingApproval.length})
              </h3>
            </div>
          </div>

          {awaitingApproval.length === 0 ? (
            <p className="text-xs text-slate-500">
              All pending tasks with confirmed deadlines have been approved.
            </p>
          ) : (
            <div className="space-y-3">
              {awaitingApproval.map((task) => (
                <div
                  key={task.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-indigo-600">
                        {task.subject}
                      </span>
                      <h4 className="text-sm font-semibold text-slate-900">{task.title}</h4>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                        <Clock className="h-3.5 w-3.5" />
                        {new Date(task.deadline).toLocaleString([], {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={approvingId === task.id}
                      onClick={() => handleApprove(task.id)}
                      className="shrink-0 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:bg-slate-400"
                    >
                      {approvingId === task.id ? "Approving..." : "Approve & Add"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {missingDeadlineTasks.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <strong>{missingDeadlineTasks.length} task(s)</strong> do not have a confirmed
              deadline yet and cannot be scheduled until you set a date on the Tasks page.
            </div>
          )}
        </section>

        {/* Reminders */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Bell className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Deadline Reminders ({upcomingReminders.length})
            </h3>
          </div>

          {upcomingReminders.length === 0 ? (
            <p className="text-xs text-slate-500">No upcoming deadlines to remind you about.</p>
          ) : (
            <div className="space-y-2.5">
              {upcomingReminders.map((task) => {
                const urgency = getUrgency(task.deadline);
                return (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{task.title}</p>
                      <p className="text-xs text-slate-500">
                        {task.subject} •{" "}
                        {new Date(task.deadline).toLocaleString([], {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                    {urgency && (
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${urgency.tone}`}
                      >
                        {urgency.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {approvedTasks.length > 0 && (
            <div className="border-t border-slate-100 pt-3">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CalendarCheck className="h-4 w-4" />
                Approved Calendar Events ({approvedTasks.length})
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                {approvedTasks.map((t) => (
                  <li key={t.id} className="flex items-center justify-between">
                    <span>{t.title}</span>
                    {t.calendarEventLink ? (
                      <a
                        href={t.calendarEventLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                      >
                        Open Event
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-emerald-600">Approved</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
