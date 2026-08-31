"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Bell,
  AlertCircle,
  Clock,
  CheckCircle2,
  ChevronRight,
  Zap,
  ArrowRight,
  RefreshCw,
  Mail,
} from "lucide-react";
import Link from "next/link";
import { notificationService } from "../../../services/notificationService";

const TYPE_CONFIG = {
  overdue_reminder: {
    icon: AlertCircle,
    iconColor: "text-red-600",
    iconBg: "bg-red-100",
    border: "border-l-red-500",
    dot: "bg-red-500",
    label: "Overdue",
    labelColor: "text-red-700 bg-red-50",
    actionLabel: "Update Status",
    actionHref: "/team-lead/review-queue",
    actionStyle: "bg-red-500 text-white hover:bg-red-600",
  },
  same_day_reminder: {
    icon: Zap,
    iconColor: "text-orange-600",
    iconBg: "bg-orange-100",
    border: "border-l-orange-500",
    dot: "bg-orange-500",
    label: "Due Today",
    labelColor: "text-orange-700 bg-orange-50",
    actionLabel: "Review",
    actionHref: "/team-lead/review-queue",
    actionStyle: "bg-orange-500 text-white hover:bg-orange-600",
  },
  "2_day_reminder": {
    icon: Clock,
    iconColor: "text-green-600",
    iconBg: "bg-green-100",
    border: "border-l-green-500",
    dot: "bg-green-500",
    label: "Reminder",
    labelColor: "text-green-700 bg-green-50",
    actionLabel: "View",
    actionHref: "/team-lead",
    actionStyle: "bg-green-100 text-green-700 hover:bg-green-200",
  },
  escalation: {
    icon: AlertCircle,
    iconColor: "text-purple-600",
    iconBg: "bg-purple-100",
    border: "border-l-purple-500",
    dot: "bg-purple-500",
    label: "Escalation",
    labelColor: "text-purple-700 bg-purple-50",
    actionLabel: "View",
    actionHref: "/team-lead/review-queue",
    actionStyle: "bg-purple-100 text-purple-700 hover:bg-purple-200",
  },
};

const DEFAULT_TYPE = {
  icon: Bell,
  iconColor: "text-gray-600",
  iconBg: "bg-gray-100",
  border: "border-l-gray-400",
  dot: "bg-gray-400",
  label: "Notification",
  labelColor: "text-gray-700 bg-gray-100",
  actionLabel: null,
};

function formatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 172800) return "Yesterday";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function notifTitle(n) {
  const t = n.task;
  if (!t) return "Notification";
  const title = t.title || "Task";
  if (n.type === "overdue_reminder")  return `${title} is overdue`;
  if (n.type === "same_day_reminder") return `Deadline today: ${title}`;
  if (n.type === "2_day_reminder")    return `Reminder: ${title} due in 2 days`;
  if (n.type === "escalation")        return `Escalation: ${title}`;
  return title;
}

function notifBody(n) {
  const t = n.task;
  if (!t) return "";
  const due = t.dueDate ? new Date(t.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
  if (n.type === "overdue_reminder")  return `This task was due on ${due}. Update your delivery status immediately.`;
  if (n.type === "same_day_reminder") return `You committed to delivering this by end of today (${due}).`;
  if (n.type === "2_day_reminder")    return `This task is due on ${due}. Ensure it's on track.`;
  if (n.type === "escalation")        return `This task has been escalated due to being overdue since ${due}.`;
  return `Due: ${due}`;
}

function SkeletonNotif() {
  return (
    <div className="flex items-start gap-4 p-5 bg-white rounded-2xl border border-gray-200/50 animate-pulse">
      <div className="w-10 h-10 bg-gray-100 rounded-xl flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-gray-100 rounded w-3/4" />
        <div className="h-3 bg-gray-100 rounded w-full" />
        <div className="h-2.5 bg-gray-100 rounded w-1/4" />
      </div>
    </div>
  );
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState(null);
  const [filter,        setFilter]        = useState("all");
  const [unreadCount,   setUnreadCount]   = useState(0);

  const fetchNotifications = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const resp = await notificationService.getNotifications({ limit: 50 });
      if (resp.success) {
        setNotifications(resp.data);
        setUnreadCount(resp.unreadCount ?? 0);
      }
    } catch (e) {
      setError(e.response?.data?.message || "Failed to load notifications");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  async function markRead(id) {
    setNotifications(prev => prev.map(n => n._id === id ? { ...n, readAt: new Date().toISOString() } : n));
    setUnreadCount(c => Math.max(0, c - 1));
    try { await notificationService.markAsRead(id); } catch {}
  }

  async function markAllRead() {
    setNotifications(prev => prev.map(n => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
    setUnreadCount(0);
    try { await notificationService.markAllRead(); } catch {}
  }

  const filtered = filter === "unread"
    ? notifications.filter(n => !n.readAt)
    : filter === "action"
    ? notifications.filter(n => !n.readAt && n.type !== "acknowledged")
    : notifications;

  const hasOverdue = notifications.some(n => n.type === "overdue_reminder" && !n.readAt);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-gray-500 mt-1">
            {loading ? "Loading…" : `${unreadCount} unread · reminders, overdue alerts & escalations`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && !loading && (
            <button
              onClick={markAllRead}
              className="text-xs font-semibold text-green-700 hover:text-green-800 hover:underline"
            >
              Mark all read
            </button>
          )}
          <button
            onClick={fetchNotifications}
            className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all"
          >
            <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Overdue banner */}
      {!loading && hasOverdue && (
        <div className="flex items-start gap-4 p-5 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-2xl shadow-sm">
          <div className="w-11 h-11 bg-red-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-red-500/30">
            <AlertCircle className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-red-800 mb-1">Immediate action required</p>
            <p className="text-xs text-red-700">You have overdue tasks. Update your delivery status now.</p>
          </div>
          <Link
            href="/team-lead/review-queue"
            className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-semibold rounded-xl transition-all"
          >
            Act Now <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex items-center gap-2">
        {[
          { key: "all",    label: "All" },
          { key: "unread", label: `Unread (${unreadCount})` },
          { key: "action", label: "Action Required" },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 text-xs font-medium rounded-full transition-all ${
              filter === f.key ? "bg-green-800 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between p-4 bg-red-50 border border-red-100 rounded-2xl">
          <div className="flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
          <button onClick={fetchNotifications} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 rounded-lg">
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* List */}
      <div className="space-y-2">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonNotif key={i} />)
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-500">No notifications here</p>
          </div>
        ) : (
          filtered.map(n => {
            const t    = TYPE_CONFIG[n.type] || DEFAULT_TYPE;
            const Icon = t.icon;
            const isRead = !!n.readAt;
            return (
              <div
                key={n._id}
                onClick={() => !isRead && markRead(n._id)}
                className={`flex items-start gap-4 p-5 bg-white rounded-2xl border border-l-4 ${t.border} ${
                  isRead ? "border-gray-200/50 opacity-70" : "border-gray-200 shadow-sm"
                } ${!isRead ? "cursor-pointer hover:bg-slate-50/60" : ""} transition-all`}
              >
                <div className={`w-10 h-10 ${t.iconBg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                  <Icon className={`w-5 h-5 ${t.iconColor}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${t.labelColor}`}>
                      {t.label}
                    </span>
                    {n.task?.projectName && (
                      <span className="text-xs text-gray-400">{n.task.projectName}</span>
                    )}
                    {!isRead && <div className={`w-2 h-2 rounded-full ${t.dot}`} />}
                  </div>
                  <p className={`text-sm font-semibold mb-0.5 ${isRead ? "text-gray-600" : "text-slate-900"}`}>
                    {notifTitle(n)}
                  </p>
                  <p className="text-xs text-gray-500 leading-relaxed">{notifBody(n)}</p>
                  <p className="text-[11px] text-gray-400 mt-1.5">{formatTime(n.createdAt)}</p>
                </div>
                {t.actionLabel && !isRead && (
                  <Link
                    href={t.actionHref}
                    onClick={e => e.stopPropagation()}
                    className={`flex-shrink-0 flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl transition-all ${t.actionStyle}`}
                  >
                    {t.actionLabel}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Empty state for no notifications at all */}
      {!loading && notifications.length === 0 && !error && (
        <div className="flex flex-col items-center text-center py-8 space-y-3">
          <div className="w-14 h-14 bg-green-50 border border-green-100 rounded-2xl flex items-center justify-center">
            <Mail className="w-6 h-6 text-green-600" />
          </div>
          <p className="text-sm font-bold text-slate-800">All caught up</p>
          <p className="text-xs text-gray-500">No notifications yet. They&apos;ll appear here when reminders are sent.</p>
        </div>
      )}
    </div>
  );
}
