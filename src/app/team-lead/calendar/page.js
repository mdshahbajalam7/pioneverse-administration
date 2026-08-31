
"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  AlertCircle,
  Clock,
  CheckCircle2,
  RefreshCw,
  Bell,
  Layers,
  ArrowRight,
  Zap,
} from "lucide-react";
import { taskService } from "../../../services/taskService";
import { notificationService } from "../../../services/notificationService";

const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MONTH_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAY_NAMES   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function computeDisplayStatus(task) {
  const now = new Date();
  if (task.status === "completed")  return "delivered";
  if (task.status === "rejected")   return "rejected";
  if (task.status === "irrelevant") return "irrelevant";
  if (task.dueDate && new Date(task.dueDate) < now) return "overdue";
  if (task.dueDate) {
    const d = Math.ceil((new Date(task.dueDate) - now) / 86400000);
    if (d <= 3) return "at-risk";
  }
  return "on-track";
}

const STATUS_STYLES = {
  overdue:   "bg-red-500 text-white",
  "at-risk": "bg-yellow-500 text-white",
  "on-track":"bg-green-500 text-white",
  delivered: "bg-emerald-500 text-white",
  rejected:  "bg-gray-400 text-white",
  pending_review: "bg-blue-400 text-white",
  irrelevant: "bg-slate-400 text-white",
};

const STATUS_CONFIG = {
  overdue:   { label: "Overdue",    color: "text-red-700",     bg: "bg-red-50",     border: "border-red-200",     dot: "bg-red-500"     },
  "at-risk": { label: "At Risk",    color: "text-yellow-700",  bg: "bg-yellow-50",  border: "border-yellow-200",  dot: "bg-yellow-500"  },
  "on-track":{ label: "On Track",   color: "text-green-700",   bg: "bg-green-50",   border: "border-green-200",   dot: "bg-green-500"   },
  delivered: { label: "Delivered",  color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200", dot: "bg-emerald-500" },
  rejected:  { label: "Rejected",   color: "text-gray-600",    bg: "bg-gray-100",   border: "border-gray-200",    dot: "bg-gray-400"    },
  pending_review: { label: "Pending Review", color: "text-blue-700", bg: "bg-blue-50", border: "border-blue-200", dot: "bg-blue-400" },
  irrelevant:{ label: "Irrelevant", color: "text-slate-600",   bg: "bg-slate-100",  border: "border-slate-200",   dot: "bg-slate-400"   },
};

const NOTIF_CONFIG = {
  overdue_reminder:  { icon: AlertCircle, color: "text-red-600",    bg: "bg-red-50",    label: "Overdue"   },
  same_day_reminder: { icon: Zap,         color: "text-orange-600", bg: "bg-orange-50", label: "Due Today" },
  "2_day_reminder":  { icon: Clock,       color: "text-green-600",  bg: "bg-green-50",  label: "Reminder"  },
  escalation:        { icon: AlertCircle, color: "text-purple-600", bg: "bg-purple-50", label: "Escalation"},
};

function formatRelTime(iso) {
  if (!iso) return "";
  const diff = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (diff < 3600)  return `${Math.max(1, Math.floor(diff / 60))}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 172800) return "Yesterday";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function notifTitle(n) {
  const d = n.commitment?.deliverable || "Task";
  if (n.type === "overdue_reminder")  return `${d} is overdue`;
  if (n.type === "same_day_reminder") return `Due today: ${d}`;
  if (n.type === "2_day_reminder")    return `Reminder: ${d} due soon`;
  if (n.type === "escalation")        return `Escalation: ${d}`;
  return d;
}

export default function CalendarPage() {
  const today = useMemo(() => new Date(), []);

  const [year,         setYear]         = useState(today.getFullYear());
  const [month,        setMonth]        = useState(today.getMonth());
  const [selectedDay,  setSelectedDay]  = useState(today.getDate());
  const [tasks,        setTasks]        = useState([]);
  const [notifications,setNotifications]= useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState(null);

  useEffect(() => {
    setLoading(true); setError(null);
    Promise.all([
      taskService.getTasks({ limit: 200 }),
      notificationService.getNotifications({ limit: 30 }),
    ])
      .then(([tRes, nRes]) => {
        setTasks(tRes?.data    || []);
        setNotifications(nRes?.data || []);
      })
      .catch(() => setError("Failed to load calendar data"))
      .finally(() => setLoading(false));
  }, []);

  // Group tasks by day for the viewed month
  const eventsByDay = useMemo(() => {
    const map = {};
    tasks.forEach(task => {
      if (!task.dueDate) return;
      const d = new Date(task.dueDate);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const day = d.getDate();
        if (!map[day]) map[day] = [];
        map[day].push({ ...task, _ds: computeDisplayStatus(task) });
      }
    });
    return map;
  }, [tasks, year, month]);

  // Selected day tasks
  const selectedTasks = selectedDay ? (eventsByDay[selectedDay] || []) : [];

  // Upcoming: tasks with dueDate in the future (or overdue), sorted
  const upcomingTasks = useMemo(() => {
    return [...tasks]
      .filter(t => t.dueDate && !["completed","rejected","irrelevant"].includes(t.status))
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 10);
  }, [tasks]);

  // Unread notifications
  const unreadNotifs = notifications.filter(n => !n.readAt).slice(0, 5);

  // Stats
  const stats = useMemo(() => {
    const active   = tasks.filter(t => !["completed","rejected","irrelevant"].includes(t.status));
    const overdue  = active.filter(t => t.dueDate && new Date(t.dueDate) < today);
    const onTrack  = active.filter(t => !overdue.includes(t));
    return { overdue: overdue.length, onTrack: onTrack.length };
  }, [tasks, today]);

  // Calendar grid
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay    = new Date(year, month, 1).getDay();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
    setSelectedDay(null);
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
    setSelectedDay(null);
  }
  function goToday() {
    setYear(today.getFullYear());
    setMonth(today.getMonth());
    setSelectedDay(today.getDate());
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Calendar</h1>
          <p className="text-sm text-gray-500 mt-1">
            {loading ? "Loading…" : `${tasks.filter(t => !["completed","rejected","irrelevant"].includes(t.status)).length} active tasks with deadlines`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={goToday}
            className="px-3.5 py-2 text-xs font-semibold border border-gray-200 rounded-xl hover:bg-gray-50 transition-all text-slate-700"
          >
            Today
          </button>
          <button
            onClick={() => {
              setLoading(true);
              Promise.all([taskService.getTasks({ limit: 200 }), notificationService.getNotifications({ limit: 30 })])
                .then(([t, n]) => { setTasks(t?.data || []); setNotifications(n?.data || []); })
                .catch(() => {})
                .finally(() => setLoading(false));
            }}
            className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all"
          >
            <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Calendar ── */}
        <div className="lg:col-span-2 space-y-3">
          <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
            {/* Month nav */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <button onClick={prevMonth} className="p-2 rounded-xl hover:bg-gray-100 transition-all">
                <ChevronLeft className="w-5 h-5 text-gray-600" />
              </button>
              <h2 className="text-base font-bold text-slate-900">{MONTH_NAMES[month]} {year}</h2>
              <button onClick={nextMonth} className="p-2 rounded-xl hover:bg-gray-100 transition-all">
                <ChevronRight className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            {/* Day headers */}
            <div className="grid grid-cols-7 border-b border-gray-100">
              {DAY_NAMES.map(d => (
                <div key={d} className="py-3 text-center text-[11px] font-bold text-gray-400 uppercase tracking-wider">{d}</div>
              ))}
            </div>

            {/* Cells */}
            <div className="grid grid-cols-7">
              {loading ? (
                <div className="col-span-7 flex items-center justify-center py-24">
                  <RefreshCw className="w-6 h-6 text-gray-300 animate-spin" />
                </div>
              ) : (
                cells.map((day, i) => {
                  if (!day) return <div key={`e-${i}`} className="h-20 border-b border-r border-gray-50/80 last:border-r-0" />;
                  const dayTasks = eventsByDay[day] || [];
                  const isToday    = year === today.getFullYear() && month === today.getMonth() && day === today.getDate();
                  const isSelected = selectedDay === day;
                  return (
                    <div
                      key={day}
                      onClick={() => setSelectedDay(isSelected ? null : day)}
                      className={`h-20 p-1.5 border-b border-r border-gray-50 cursor-pointer transition-all last:border-r-0
                        ${isSelected ? "bg-green-50 border-green-200" : "hover:bg-green-50/40"}`}
                    >
                      <div className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold mb-1 mx-auto
                        ${isToday ? "bg-green-600 text-white" : isSelected ? "bg-green-100 text-green-800" : "text-slate-700"}`}>
                        {day}
                      </div>
                      <div className="space-y-0.5">
                        {dayTasks.slice(0, 2).map(t => (
                          <div key={t._id} className={`text-[9px] font-semibold px-1 py-0.5 rounded truncate ${STATUS_STYLES[t._ds] || STATUS_STYLES["on-track"]}`}>
                            {t.title}
                          </div>
                        ))}
                        {dayTasks.length > 2 && (
                          <div className="text-[9px] text-gray-400 font-medium px-1">+{dayTasks.length - 2} more</div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 px-1 flex-wrap">
            {["overdue","at-risk","on-track","pending_review","delivered"].map(k => {
              const s = STATUS_CONFIG[k];
              return (
                <div key={k} className="flex items-center gap-1.5">
                  <div className={`w-2.5 h-2.5 rounded-full ${s.dot}`} />
                  <span className="text-xs text-gray-500">{s.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Right Panel ── */}
        <div className="space-y-4">

          {/* Selected day */}
          {selectedDay && (
            <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {MONTH_NAMES[month]} {selectedDay}
                  </h3>
                  <p className="text-xs text-gray-400">{selectedTasks.length} task{selectedTasks.length !== 1 ? "s" : ""} due</p>
                </div>
                {selectedTasks.length > 0 && (
                  <Link href="/team-lead/review-queue" className="text-xs font-semibold text-green-700 hover:underline">
                    Review →
                  </Link>
                )}
              </div>
              {selectedTasks.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs text-gray-400">No tasks due on this day</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {selectedTasks.map(t => {
                    const s = STATUS_CONFIG[t._ds] || STATUS_CONFIG["on-track"];
                    return (
                      <div key={t._id} className="px-5 py-3.5 flex items-start gap-3">
                        <div className={`w-2 h-2 mt-1.5 rounded-full flex-shrink-0 ${s.dot}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{t.title}</p>
                          {t.assignedUsers?.length > 0 && (
                            <p className="text-[11px] text-gray-400 truncate">{t.assignedUsers.map((u) => u.name || u.email).join(", ")}</p>
                          )}
                          {t.projectName && (
                            <p className="text-[11px] text-gray-400 flex items-center gap-1">
                              <Layers className="w-3 h-3" /> {t.projectName}
                            </p>
                          )}
                          <span className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${s.color} ${s.bg}`}>
                            {s.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Upcoming deadlines */}
          <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="text-sm font-bold text-slate-900">Upcoming Deadlines</h3>
            </div>
            {loading ? (
              <div className="divide-y divide-gray-100">
                {[1,2,3].map(i => (
                  <div key={i} className="flex items-center gap-3 px-5 py-3.5 animate-pulse">
                    <div className="w-10 h-10 bg-gray-100 rounded-xl flex-shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 bg-gray-100 rounded w-3/4" />
                      <div className="h-2.5 bg-gray-100 rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : upcomingTasks.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <CheckCircle2 className="w-8 h-8 text-green-300 mx-auto mb-2" />
                <p className="text-xs text-gray-400">No upcoming deadlines</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 max-h-64 overflow-y-auto">
                {upcomingTasks.map(t => {
                  const ds = computeDisplayStatus(t);
                  const s  = STATUS_CONFIG[ds] || STATUS_CONFIG["on-track"];
                  const d  = new Date(t.dueDate);
                  const isViewedMonth = d.getFullYear() === year && d.getMonth() === month;
                  return (
                    <div
                      key={t._id}
                      onClick={() => {
                        if (isViewedMonth) {
                          setYear(d.getFullYear());
                          setMonth(d.getMonth());
                          setSelectedDay(d.getDate());
                        }
                      }}
                      className="flex items-center gap-3 px-5 py-3.5 hover:bg-green-50/40 cursor-pointer transition-all"
                    >
                      <div className={`flex-shrink-0 w-10 h-10 ${s.bg} border ${s.border} rounded-xl flex flex-col items-center justify-center`}>
                        <span className="text-[9px] font-bold text-gray-400 uppercase leading-none">{MONTH_SHORT[d.getMonth()]}</span>
                        <span className={`text-sm font-bold ${s.color} leading-tight`}>{d.getDate()}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{t.title}</p>
                        <p className="text-[11px] text-gray-400 truncate">{t.assignedUsers?.length ? t.assignedUsers.map((u) => u.name || u.email).join(", ") : "—"}</p>
                      </div>
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${s.dot}`} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
                {unreadNotifs.length > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-red-100 text-red-700 rounded-full">
                    {unreadNotifs.length}
                  </span>
                )}
              </div>
              <Link href="/team-lead/notifications" className="text-xs font-semibold text-green-700 hover:underline flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <div className="divide-y divide-gray-100">
                {[1,2].map(i => (
                  <div key={i} className="flex items-start gap-3 p-4 animate-pulse">
                    <div className="w-8 h-8 bg-gray-100 rounded-xl flex-shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 bg-gray-100 rounded w-3/4" />
                      <div className="h-2.5 bg-gray-100 rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : unreadNotifs.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <Bell className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-gray-400">No unread notifications</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {unreadNotifs.map(n => {
                  const cfg  = NOTIF_CONFIG[n.type] || { icon: Bell, color: "text-gray-500", bg: "bg-gray-100", label: "Notification" };
                  const Icon = cfg.icon;
                  return (
                    <div key={n._id} className="flex items-start gap-3 px-5 py-3.5">
                      <div className={`w-8 h-8 ${cfg.bg} rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5`}>
                        <Icon className={`w-3.5 h-3.5 ${cfg.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-900 leading-snug truncate">{notifTitle(n)}</p>
                        <p className="text-[11px] text-gray-400 mt-0.5">{formatRelTime(n.createdAt)}</p>
                      </div>
                      <div className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0 mt-1.5" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-green-50 border border-green-100 rounded-2xl p-4 text-center">
              <CheckCircle2 className="w-5 h-5 text-green-600 mx-auto mb-1" />
              <div className="text-xl font-bold text-green-700">{loading ? "—" : stats.onTrack}</div>
              <div className="text-[11px] text-green-600">On Track</div>
            </div>
            <div className="bg-red-50 border border-red-100 rounded-2xl p-4 text-center">
              <AlertCircle className="w-5 h-5 text-red-600 mx-auto mb-1" />
              <div className="text-xl font-bold text-red-700">{loading ? "—" : stats.overdue}</div>
              <div className="text-[11px] text-red-600">Overdue</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
