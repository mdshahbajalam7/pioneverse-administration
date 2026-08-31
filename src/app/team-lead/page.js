"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  ListChecks,
  ArrowRight,
  Calendar,
  TrendingUp,
  Zap,
  Bell,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  CalendarClock,
  Mail,
  ExternalLink,
  FileText,
  Tag,
  Play,
  XCircle,
  MinusCircle,
} from "lucide-react";
import useAuthStore from "../../store/useAuthStore";
import { dashboardService } from "../../services/dashboardService";
import { taskService } from "../../services/taskService";

/* ─────────────────── helpers ─────────────────── */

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

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function daysRelative(iso) {
  if (!iso) return null;
  return Math.ceil((new Date(iso) - new Date()) / 86400000);
}

/* ─────────────────── config ─────────────────── */

const STATUS_BADGE = {
  "on-track":     { label: "On Track",       color: "text-green-700",   bg: "bg-green-100"   },
  "at-risk":      { label: "At Risk",        color: "text-yellow-700",  bg: "bg-yellow-100"  },
  overdue:        { label: "Overdue",        color: "text-red-700",     bg: "bg-red-100"     },
  delivered:      { label: "Delivered",      color: "text-emerald-700", bg: "bg-emerald-100" },
  rejected:       { label: "Rejected",       color: "text-gray-600",    bg: "bg-gray-100"    },
  pending_review: { label: "Pending Review", color: "text-blue-700",    bg: "bg-blue-100"    },
  irrelevant:     { label: "Irrelevant",     color: "text-slate-600",   bg: "bg-slate-100"   },
};

const TASK_STATUS_OPTIONS = [
  { value: "in_progress",    label: "In Progress"    },
  { value: "pending_review", label: "Pending Review" },
  { value: "completed",      label: "Completed"      },
  { value: "rejected",       label: "Rejected"       },
  { value: "irrelevant",     label: "Irrelevant"     },
];

// "in_progress" tab/card includes server-side `approved` tasks too — they
// represent the same "actively being worked on" state in this UI.
const FILTER_TABS = [
  { key: "all",            label: "All"            },
  { key: "in_progress",    label: "In Progress"    },
  { key: "pending_review", label: "Pending Review" },
  { key: "overdue",        label: "Overdue"        },
  { key: "completed",      label: "Completed"      },
  { key: "rejected",       label: "Rejected"       },
  { key: "irrelevant",     label: "Irrelevant"     },
];

const PAGE_SIZE = 15;

const PRIORITY_DOT = {
  critical: "bg-red-500",
  high:     "bg-orange-500",
  medium:   "bg-amber-400",
  low:      "bg-gray-300",
};
const PRIORITY_ACCENT = {
  critical: "border-red-300",
  high:     "border-orange-300",
  medium:   "border-amber-200",
  low:      "border-gray-200",
};

/* ─────────────────── skeleton ─────────────────── */

function SkeletonCard() {
  return (
    <div className="bg-white border border-gray-200/50 rounded-2xl p-6 animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="w-11 h-11 bg-gray-100 rounded-xl" />
        <div className="w-12 h-5 bg-gray-100 rounded-full" />
      </div>
      <div className="h-8 bg-gray-100 rounded w-16 mb-1" />
      <div className="h-4 bg-gray-100 rounded w-28" />
    </div>
  );
}

/* ─────────────────── page ─────────────────── */

export default function TeamLeadDashboard() {
  const { user, checkAuth } = useAuthStore();

  const [summary,   setSummary]   = useState(null);
  const [tasks,     setTasks]     = useState([]);
  const [loading,   setLoading]   = useState(true);

  // filters
  const [search,         setSearch]         = useState("");
  const [statusFilter,   setStatusFilter]   = useState("all");
  const [projectFilter,  setProjectFilter]  = useState("all");

  // pagination
  const [page, setPage] = useState(1);

  // inline editing
  const [editingStatusId, setEditingStatusId] = useState(null);
  const [extendingId,     setExtendingId]     = useState(null);
  const [extendDate,      setExtendDate]      = useState("");
  const [saving,          setSaving]          = useState(null);

  // Details drawer (right side, slides in on row click)
  const [drawerTask, setDrawerTask] = useState(null);
  const [emailBody, setEmailBody] = useState(null);
  const [emailBodyLoading, setEmailBodyLoading] = useState(false);
  const [emailBodyError, setEmailBodyError] = useState(null);
  useEffect(() => {
    if (!drawerTask) return;
    const onKey = (e) => { if (e.key === "Escape") setDrawerTask(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerTask]);

  // Lazy-fetch the source email body when the drawer opens for a user who
  // is NOT the syncedBy account.
  useEffect(() => {
    if (!drawerTask?.source?.documentId) {
      setEmailBody(null);
      setEmailBodyError(null);
      return;
    }
    const isSyncedByUser =
      user?.email &&
      drawerTask.source.syncedByEmail &&
      user.email.toLowerCase() ===
        drawerTask.source.syncedByEmail.toLowerCase();
    if (isSyncedByUser) {
      setEmailBody(null);
      setEmailBodyError(null);
      return;
    }
    let cancelled = false;
    setEmailBodyLoading(true);
    setEmailBodyError(null);
    taskService
      .getEmailBody(drawerTask._id)
      .then((r) => {
        if (cancelled) return;
        setEmailBody(r?.data || null);
      })
      .catch((e) => {
        if (cancelled) return;
        setEmailBodyError(
          e.response?.data?.message || "Failed to load email content"
        );
      })
      .finally(() => {
        if (!cancelled) setEmailBodyLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [drawerTask, user]);

  useEffect(() => { checkAuth(); }, []);

  const fetchData = useCallback(() => {
    setLoading(true);
    Promise.all([
      dashboardService.getSummary().catch(() => null),
      taskService.getTasks({ limit: 1000 }).catch(() => ({ data: [] })),
    ]).then(([sRes, tRes]) => {
      setSummary(sRes?.data ?? null);
      setTasks(tRes?.data ?? []);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // reset page when filters change
  useEffect(() => { setPage(1); }, [statusFilter, projectFilter, search]);

  // distinct project names from loaded tasks
  const projectNames = useMemo(() => {
    const names = [...new Set(tasks.map(t => t.projectName).filter(Boolean))].sort();
    return names;
  }, [tasks]);

  /* ── filtered list ── */
  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      if (statusFilter !== "all") {
        if (statusFilter === "overdue") {
          if (computeDisplayStatus(t) !== "overdue") return false;
        } else {
          // Buckets are mutually exclusive: an overdue task belongs only to the
          // Overdue filter, so it's pulled out of In Progress / Pending Review.
          if (computeDisplayStatus(t) === "overdue") return false;
          if (statusFilter === "in_progress") {
            // Active work bucket — server-side `approved` rolls up here too.
            if (t.status !== "in_progress" && t.status !== "approved") return false;
          } else if (t.status !== statusFilter) {
            return false;
          }
        }
      }
      if (projectFilter !== "all" && t.projectName !== projectFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesAssignee = (t.assignedUsers || []).some((u) =>
          (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
        );
        if (
          !t.title?.toLowerCase().includes(q) &&
          !matchesAssignee &&
          !t.projectName?.toLowerCase().includes(q)
        ) return false;
      }
      return true;
    });
  }, [tasks, statusFilter, projectFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedTasks  = filteredTasks.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  /* ── actions ── */
  async function handleStatusChange(taskId, newStatus) {
    setSaving(taskId);
    setTasks(prev => prev.map(t => t._id === taskId ? { ...t, status: newStatus } : t));
    setEditingStatusId(null);
    try { await taskService.updateStatus(taskId, newStatus); } catch {}
    setSaving(null);
  }

  async function handleExtend(taskId) {
    if (!extendDate) return;
    setSaving(taskId);
    setTasks(prev => prev.map(t => t._id === taskId ? { ...t, dueDate: new Date(extendDate).toISOString() } : t));
    setExtendingId(null);
    try { await taskService.updateTask(taskId, { dueDate: extendDate }); } catch {}
    setSaving(null);
  }

  /* ── derived stats — all counts come from the server summary API so the
       cards and filter chips reflect the full dataset, not just what's
       loaded into the current page of the list. ── */
  const byStatus = summary?.byStatus ?? {};
  const totalCount         = summary?.total          ?? 0;
  // Overdue is its own exclusive bucket, so In Progress and Pending Review are
  // shown net of overdue. That keeps every status card mutually exclusive so
  // they sum exactly to the total.
  // `active` from the server = in_progress + approved; `activeOnTime` = active minus overdue.
  const overdueCount       = byStatus.overdue        ?? 0;
  const inProgressCount    = byStatus.activeOnTime   ?? ((byStatus.active ?? ((byStatus.inProgress ?? 0) + (byStatus.approved ?? 0))) - (byStatus.overdueActive ?? 0));
  const pendingReviewCount = byStatus.pendingOnTime  ?? ((byStatus.pendingReview ?? 0) - (byStatus.overduePending ?? 0));
  const completedCount     = byStatus.completed      ?? 0;
  const rejectedCount      = byStatus.rejected       ?? 0;
  const irrelevantCount    = byStatus.irrelevant     ?? 0;
  // Irrelevant is a rolling window — the server drops records older than
  // irrelevantWindowDays from the stats. The status chips below keep the plain
  // label: they filter records, and records are not windowed.
  const irrelevantDays     = summary?.irrelevantWindowDays ?? 15;
  const liveOverdue        = overdueCount;

  const greetingHour = new Date().getHours();
  const greeting = greetingHour < 12 ? "Good morning" : greetingHour < 17 ? "Good afternoon" : "Good evening";
  const firstName = user?.name?.split(" ")[0] || "there";

  const STAT_CARDS = [
    { key: "all",            label: "Total Tasks",    value: totalCount,         icon: ListChecks,  iconBg: "bg-white/20",   iconColor: "text-white",      variant: "primary" },
    { key: "in_progress",    label: "In Progress",    value: inProgressCount,    icon: Play,        iconBg: "bg-blue-100",   iconColor: "text-blue-600",   variant: "default", bar: "bg-blue-500" },
    { key: "pending_review", label: "Pending Review", value: pendingReviewCount, icon: Clock,       iconBg: "bg-yellow-100", iconColor: "text-yellow-600", variant: "default", bar: "bg-yellow-500" },
    { key: "overdue",        label: "Overdue",        value: overdueCount,       icon: AlertCircle, iconBg: "bg-red-100",    iconColor: "text-red-600",    variant: "default", bar: "bg-red-500" },
    { key: "completed",      label: "Completed",      value: completedCount,     icon: CheckCircle2,iconBg: "bg-green-100",  iconColor: "text-green-600",  variant: "default", bar: "bg-green-500" },
    { key: "rejected",       label: "Rejected",       value: rejectedCount,      icon: XCircle,     iconBg: "bg-gray-100",   iconColor: "text-gray-600",   variant: "default", bar: "bg-gray-400"  },
    { key: "irrelevant",     label: `Irrelevant (${irrelevantDays}d)`,     value: irrelevantCount,    icon: MinusCircle, iconBg: "bg-slate-100",  iconColor: "text-slate-500",  variant: "default", bar: "bg-slate-400" },
  ];

  // Chips filter RECORDS — the `tasks` list this table renders, which is not
  // windowed — so their counts must come from that same list, not from the
  // windowed `/dashboard/summary` stats STAT_CARDS uses above. A stale-irrelevant
  // task can only ever land in the `irrelevant` bucket (never the four middle
  // buckets), so `all` and `irrelevant` are the only counts recomputed here;
  // the rest stay wired to the summary since they're already exact.
  const CHIP_COUNTS = {
    all:            tasks.length,
    in_progress:    inProgressCount,
    pending_review: pendingReviewCount,
    overdue:        overdueCount,
    completed:      completedCount,
    rejected:       rejectedCount,
    irrelevant:     tasks.filter(t => t.status === "irrelevant").length,
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{greeting}, {firstName}</h1>
          <p className="text-sm text-gray-500 mt-1">Here's the status of tasks assigned to you</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all"
          >
            <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
          </button>
          <Link
            href="/team-lead/calendar"
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm transition-all"
          >
            <Calendar className="w-4 h-4" />
            Calendar
          </Link>
          <Link
            href="/team-lead/review-queue"
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-green-700 to-green-600 hover:from-green-600 hover:to-green-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-green-900/20 transition-all"
          >
            <Zap className="w-4 h-4" />
            Review Queue
          </Link>
        </div>
      </div>

      {/* Stats — counts come from /dashboard/summary so cards and chips
          stay accurate even when the visible list is paginated. Click a
          card to apply its filter. */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7 gap-3">
        {loading
          ? Array.from({ length: 7 }).map((_, i) => <SkeletonCard key={i} />)
          : STAT_CARDS.map((card) => {
              const Icon = card.icon;
              const isActive = statusFilter === card.key;
              const pct = totalCount
                ? Math.round((card.value / totalCount) * 100)
                : 0;

              if (card.variant === "primary") {
                return (
                  <button
                    key={card.key}
                    onClick={() => setStatusFilter(card.key)}
                    className={`relative overflow-hidden bg-gradient-to-br from-green-600 to-green-700 rounded-2xl p-5 text-white shadow-xl shadow-green-700/20 text-left transition-all ${
                      isActive ? "ring-2 ring-green-400 ring-offset-2" : "hover:shadow-2xl"
                    }`}
                  >
                    <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mr-12 -mt-12" />
                    <div className="relative z-10">
                      <div className={`w-10 h-10 ${card.iconBg} rounded-xl flex items-center justify-center mb-3`}>
                        <Icon className={`w-5 h-5 ${card.iconColor}`} />
                      </div>
                      <div className="text-3xl font-bold mb-0.5">{card.value}</div>
                      <div className="text-green-100 text-xs font-medium">{card.label}</div>
                    </div>
                  </button>
                );
              }

              return (
                <button
                  key={card.key}
                  onClick={() => setStatusFilter(card.key)}
                  className={`bg-white border rounded-2xl p-5 shadow-sm text-left transition-all ${
                    isActive
                      ? "border-green-400 ring-2 ring-green-100"
                      : "border-gray-200/50 hover:shadow-md hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 ${card.iconBg} rounded-xl flex items-center justify-center`}>
                      <Icon className={`w-5 h-5 ${card.iconColor}`} />
                    </div>
                    <span className={`text-sm font-bold ${card.iconColor}`}>
                      {totalCount ? `${pct}%` : "—"}
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 mb-0.5">{card.value}</div>
                  <div className="text-gray-500 text-xs font-medium">{card.label}</div>
                  <div className="mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full ${card.bar} rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                </button>
              );
            })}
      </div>

      {/* Overdue banner */}
      {!loading && liveOverdue > 0 && (
        <div className="bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200/60 rounded-2xl p-5 flex items-start gap-4 shadow-sm">
          <div className="w-11 h-11 bg-orange-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-orange-500/30">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-slate-900 mb-1">
              {liveOverdue} task{liveOverdue > 1 ? "s are" : " is"} overdue
            </h3>
            <p className="text-sm text-gray-600">Update delivery status or extend time before end of day.</p>
          </div>
          <button
            onClick={() => setStatusFilter("overdue")}
            className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl shadow-md transition-all"
          >
            View Overdue <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Tasks Table */}
      <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">

        {/* Toolbar */}
        <div className="px-5 py-4 border-b border-gray-100 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-base font-bold text-slate-900">
              Team Tasks
              {!loading && (() => {
                const hasLocalFilter = projectFilter !== "all" || search.trim() !== "";
                const displayCount = hasLocalFilter
                  ? filteredTasks.length
                  : (CHIP_COUNTS[statusFilter] ?? filteredTasks.length);
                return (
                  <span className="ml-2 text-xs font-medium text-gray-400">
                    {displayCount} result{displayCount !== 1 ? "s" : ""}
                  </span>
                );
              })()}
            </h2>
            <div className="flex items-center gap-2 flex-wrap">
              {/* Project filter */}
              {projectNames.length > 0 && (
                <select
                  value={projectFilter}
                  onChange={e => setProjectFilter(e.target.value)}
                  className={`text-xs border rounded-xl px-3 py-2 focus:outline-none focus:border-green-400 bg-gray-50 transition-all ${
                    projectFilter !== "all"
                      ? "border-green-400 text-green-700 bg-green-50"
                      : "border-gray-200 text-gray-600"
                  }`}
                >
                  <option value="all">All Projects</option>
                  {projectNames.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              )}
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search tasks, people…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-green-400 focus:ring-1 focus:ring-green-100 w-48 bg-gray-50"
                />
                {search && (
                  <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2">
                    <X className="w-3 h-3 text-gray-400 hover:text-gray-600" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Filter chips */}
          <div className="flex items-center gap-1.5 flex-wrap justify-between">
            <div className="flex items-center gap-1.5 flex-wrap">
            {FILTER_TABS.map(f => {
              const count = CHIP_COUNTS[f.key] ?? 0;
              return (
                <button
                  key={f.key}
                  onClick={() => setStatusFilter(f.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all flex items-center gap-1 ${
                    statusFilter === f.key
                      ? "bg-green-700 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {f.label}
                  {count > 0 && (
                    <span className={`text-[10px] font-bold ${statusFilter === f.key ? "text-green-200" : "text-gray-400"}`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
            </div>
            {(statusFilter !== "all" || projectFilter !== "all" || search) && (
              <button
                onClick={() => { setStatusFilter("all"); setProjectFilter("all"); setSearch(""); }}
                className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-600 transition-colors ml-1"
              >
                <X className="w-3 h-3" /> Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="divide-y divide-gray-50">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4 animate-pulse">
                <div className="w-6 h-3 bg-gray-100 rounded flex-shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 bg-gray-100 rounded w-2/3" />
                  <div className="h-2.5 bg-gray-100 rounded w-1/3" />
                </div>
                <div className="w-20 h-3 bg-gray-100 rounded" />
                <div className="w-24 h-3 bg-gray-100 rounded" />
                <div className="w-20 h-5 bg-gray-100 rounded-full" />
                <div className="w-16 h-7 bg-gray-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : pagedTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center mb-3">
              <ListChecks className="w-5 h-5 text-gray-400" />
            </div>
            <p className="text-sm font-semibold text-slate-700">No tasks found</p>
            <p className="text-xs text-gray-400 mt-1">
              {statusFilter !== "all" || search ? "Try adjusting filters or search" : "Tasks will appear after MoM sync"}
            </p>
          </div>
        ) : (
          <>
            {/* Table header */}
            <div className="hidden md:grid grid-cols-[2rem_1fr_9rem_8rem_8rem_8rem] gap-3 px-5 py-2.5 bg-gray-50/80 border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              <div>#</div>
              <div>Task</div>
              <div>Project</div>
              <div>Due Date</div>
              <div>Status</div>
              <div>Actions</div>
            </div>

            <div className="divide-y divide-gray-50">
              {pagedTasks.map((task, idx) => {
                const ds  = computeDisplayStatus(task);
                const sb  = STATUS_BADGE[ds] || STATUS_BADGE["on-track"];
                const rel = daysRelative(task.dueDate);
                const isEditingStatus  = editingStatusId === task._id;
                const isExtending      = extendingId === task._id;
                const isSaving         = saving === task._id;

                const stop = (e) => e.stopPropagation();
                return (
                  <div
                    key={task._id}
                    onClick={() => setDrawerTask(task)}
                    className="group grid grid-cols-1 md:grid-cols-[2rem_1fr_9rem_8rem_8rem_8rem] gap-3 items-center px-5 py-3 hover:bg-slate-50/70 cursor-pointer transition-colors"
                  >
                    {/* # */}
                    <div className="hidden md:block text-xs text-gray-300 font-medium">
                      {(currentPage - 1) * PAGE_SIZE + idx + 1}
                    </div>

                    {/* Task — single line title with priority dot + open-drawer chevron */}
                    <div className="min-w-0 flex items-center gap-2">
                      <span
                        className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${PRIORITY_DOT[task.priority] || "bg-gray-300"}`}
                        title={`Priority: ${task.priority || "medium"}`}
                      />
                      <p className="text-sm font-medium text-slate-800 truncate min-w-0" title={task.title}>
                        {task.title}
                      </p>
                      <ChevronRight
                        className="w-3.5 h-3.5 text-gray-300 group-hover:text-green-600 group-hover:translate-x-0.5 flex-shrink-0 transition-all"
                        aria-label="Open task details"
                      />
                    </div>

                    {/* Project */}
                    <div className="min-w-0">
                      {task.projectName ? (
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md max-w-full"
                          title={task.projectName}
                        >
                          <Tag className="w-2.5 h-2.5 flex-shrink-0" />
                          <span className="truncate min-w-0">{task.projectName}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </div>

                    {/* Due Date + Extend */}
                    <div onClick={stop}>
                      {isExtending ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="date"
                            value={extendDate}
                            min={new Date().toISOString().split("T")[0]}
                            onChange={e => setExtendDate(e.target.value)}
                            className="text-xs border border-green-300 rounded-lg px-2 py-1 focus:outline-none focus:border-green-500 w-32"
                          />
                          <button
                            onClick={() => handleExtend(task._id)}
                            disabled={!extendDate || isSaving}
                            className="p-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:opacity-50 transition-all"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => setExtendingId(null)}
                            className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition-all"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 group/date">
                          <div>
                            <p className={`text-xs font-medium ${ds === "overdue" ? "text-red-600" : "text-slate-600"}`}>
                              {formatDate(task.dueDate)}
                            </p>
                            {ds === "overdue" && rel !== null && (
                              <p className="text-[10px] text-red-500 font-semibold">{Math.abs(rel)}d overdue</p>
                            )}
                            {ds === "at-risk" && rel !== null && (
                              <p className="text-[10px] text-yellow-600 font-semibold">{rel}d left</p>
                            )}
                          </div>
                          <button
                            onClick={() => {
                              setExtendingId(task._id);
                              setExtendDate(task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "");
                            }}
                            title="Extend deadline"
                            className="opacity-0 group-hover/date:opacity-100 p-1 rounded-lg hover:bg-green-50 text-gray-400 hover:text-green-600 transition-all"
                          >
                            <CalendarClock className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Status */}
                    <div onClick={stop}>
                      {isEditingStatus ? (
                        <div className="flex items-center gap-1">
                          <select
                            defaultValue={task.status}
                            onChange={e => handleStatusChange(task._id, e.target.value)}
                            disabled={isSaving}
                            autoFocus
                            className="text-xs border border-green-300 rounded-lg px-2 py-1.5 focus:outline-none focus:border-green-500 bg-white max-w-[130px]"
                          >
                            {TASK_STATUS_OPTIONS.map(o => (
                              <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                          </select>
                          <button
                            onClick={() => setEditingStatusId(null)}
                            className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-500 rounded-lg transition-all"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setEditingStatusId(task._id)}
                          title="Click to change status"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer hover:opacity-80 transition-all ${sb.color} ${sb.bg}`}
                        >
                          {isSaving ? <RefreshCw className="w-2.5 h-2.5 animate-spin" /> : null}
                          {sb.label}
                        </button>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5" onClick={stop}>
                      <button
                        onClick={() => {
                          setExtendingId(task._id);
                          setExtendDate(task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "");
                        }}
                        title="Extend deadline"
                        className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all"
                      >
                        <CalendarClock className="w-3.5 h-3.5" />
                        Extend
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100 bg-gray-50/50">
                <p className="text-xs text-gray-500">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredTasks.length)} of {filteredTasks.length}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronLeft className="w-4 h-4 text-gray-600" />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                    .reduce((acc, p, i, arr) => {
                      if (i > 0 && p - arr[i - 1] > 1) acc.push("…");
                      acc.push(p);
                      return acc;
                    }, [])
                    .map((p, i) =>
                      p === "…" ? (
                        <span key={`ellipsis-${i}`} className="px-1 text-xs text-gray-400">…</span>
                      ) : (
                        <button
                          key={p}
                          onClick={() => setPage(p)}
                          className={`w-8 h-8 text-xs font-semibold rounded-lg transition-all ${
                            currentPage === p
                              ? "bg-green-700 text-white"
                              : "text-gray-600 hover:bg-gray-200"
                          }`}
                        >
                          {p}
                        </button>
                      )
                    )}
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronRight className="w-4 h-4 text-gray-600" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link href="/team-lead/notifications" className="flex items-center gap-4 p-5 bg-white border border-gray-200/50 rounded-2xl shadow-sm hover:shadow-md hover:border-gray-300 transition-all group">
          <div className="w-11 h-11 bg-green-100 rounded-xl flex items-center justify-center">
            <Bell className="w-5 h-5 text-green-700" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-slate-900">Notifications</p>
            <p className="text-xs text-gray-500">Reminders & overdue alerts</p>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link href="/team-lead/calendar" className="flex items-center gap-4 p-5 bg-white border border-gray-200/50 rounded-2xl shadow-sm hover:shadow-md hover:border-gray-300 transition-all group">
          <div className="w-11 h-11 bg-green-50 rounded-xl flex items-center justify-center">
            <Calendar className="w-5 h-5 text-green-700" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-slate-900">Calendar View</p>
            <p className="text-xs text-gray-500">Deadlines this month</p>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <div className="flex items-center gap-4 p-5 bg-gradient-to-br from-green-950 via-green-900 to-green-950 rounded-2xl shadow-xl">
          <div className="w-11 h-11 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-white">On-Time Rate</p>
            {loading ? (
              <div className="h-7 bg-white/10 rounded w-16 mt-1 animate-pulse" />
            ) : (
              <p className="text-2xl font-bold text-green-400">
                {summary?.onTimeDeliveryRate != null
                  ? `${summary.onTimeDeliveryRate}%`
                  : "—"}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── Task Details Drawer (right side) ─────────────────────────────── */}
      {drawerTask && (() => {
        const t = drawerTask;
        const ds = computeDisplayStatus(t);
        const sb = STATUS_BADGE[ds] || STATUS_BADGE["on-track"];
        const assignees = t.assignedUsers || [];
        const accent = PRIORITY_ACCENT[t.priority] || "border-gray-200";
        return (
          <div
            className="fixed inset-0 z-40 flex justify-end bg-black/30 backdrop-blur-sm"
            onClick={() => setDrawerTask(null)}
          >
            <aside
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md sm:max-w-lg h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
            >
              <div className="flex items-start gap-3 px-5 py-4 border-b border-gray-100">
                <span
                  className={`mt-2 w-2 h-2 rounded-full flex-shrink-0 ${PRIORITY_DOT[t.priority] || "bg-gray-300"}`}
                  title={`Priority: ${t.priority || "medium"}`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-1">Task</p>
                  <h2 className="text-base font-bold text-slate-900 leading-snug">{t.title}</h2>
                </div>
                <button
                  onClick={() => setDrawerTask(null)}
                  className="p-1.5 hover:bg-gray-100 rounded-lg transition-all flex-shrink-0"
                  title="Close (Esc)"
                >
                  <X className="w-4 h-4 text-gray-500" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto">
                <div className="grid grid-cols-3 border-b border-gray-100 divide-x divide-gray-100">
                  <div className="px-4 py-3">
                    <p className="text-[9px] uppercase tracking-widest font-bold text-gray-400 mb-1">Status</p>
                    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${sb.color} ${sb.bg}`}>
                      {sb.label}
                    </span>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-[9px] uppercase tracking-widest font-bold text-gray-400 mb-1">Due</p>
                    {!t.dueDate && t.taskType === 'meeting' ? (
                      <p className="text-xs italic text-gray-400">Meeting</p>
                    ) : t.dueDate ? (
                      <p className={`text-xs font-semibold ${ds === "overdue" ? "text-red-600" : "text-slate-700"}`}>
                        {formatDate(t.dueDate)}
                      </p>
                    ) : (
                      <p className="text-xs text-gray-300">—</p>
                    )}
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-[9px] uppercase tracking-widest font-bold text-gray-400 mb-1">Priority</p>
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wide text-slate-700">
                      {t.priority || "—"}
                    </span>
                  </div>
                </div>

                {t.description && (
                  <section className="px-5 py-4 border-b border-gray-100">
                    <div className="flex items-center gap-1.5 mb-2">
                      <FileText className="w-3 h-3 text-slate-400" />
                      <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">Description</span>
                    </div>
                    <div className={`pl-3 py-1`}>
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                        {t.description}
                      </p>
                    </div>
                  </section>
                )}

                {(t.projectName || (t.tags && t.tags.length > 0)) && (
                  <section className="px-5 py-4 border-b border-gray-100">
                    <div className="flex items-center gap-1.5 mb-2">
                      <Tag className="w-3 h-3 text-slate-400" />
                      <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">Project &amp; tags</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {t.projectName && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-md">
                          <Tag className="w-2.5 h-2.5" />{t.projectName}
                        </span>
                      )}
                      {t.tags?.map((tag) => (
                        <span key={tag} className="text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </section>
                )}

                <section className="px-5 py-4 border-b border-gray-100">
                  <div className="flex items-center gap-1.5 mb-3">
                    <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                      Assignees ({assignees.length})
                    </span>
                  </div>
                  {assignees.length === 0 ? (
                    <p className="text-xs italic text-gray-400">Unassigned</p>
                  ) : (
                    <div className="space-y-2">
                      {assignees.map((u) => {
                        const initials = (u.name || u.email || "?").split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
                        return (
                          <div key={u._id} className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-slate-500 to-slate-700 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                              {initials}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-slate-800 truncate">{u.name || u.email}</p>
                              {u.email && u.name && <p className="text-[10px] text-gray-400 truncate">{u.email}</p>}
                            </div>
                            {u.role && (
                              <span className="text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                                {u.role.replace(/_/g, " ")}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {(t.source?.emailFrom || t.source?.emailSubject || t.source?.documentUrl) && (() => {
                  const isSyncedByUser =
                    user?.email &&
                    t.source?.syncedByEmail &&
                    user.email.toLowerCase() === t.source.syncedByEmail.toLowerCase();
                  return (
                    <section className="px-5 py-4 border-b border-gray-100">
                      <div className="flex items-center gap-1.5 mb-2">
                        <Mail className="w-3 h-3 text-slate-400" />
                        <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">Source email</span>
                      </div>
                      <div className="rounded-lg border border-blue-100 bg-gradient-to-r from-blue-50/80 to-indigo-50/30 overflow-hidden">
                        <div className="px-3 py-2.5 space-y-1.5">
                          {t.source.emailSubject && (
                            <p className="text-sm font-semibold text-slate-800 leading-snug">
                              {t.source.emailSubject}
                            </p>
                          )}
                          <div className="grid grid-cols-[80px_1fr] gap-x-2 gap-y-1 text-xs">
                            {t.source.emailFrom && (
                              <>
                                <span className="text-gray-400">From</span>
                                <span className="font-medium text-slate-700 truncate">{t.source.emailFrom}</span>
                              </>
                            )}
                            {t.source.emailDate && (
                              <>
                                <span className="text-gray-400">Date</span>
                                <span className="text-slate-600">
                                  {new Date(t.source.emailDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                </span>
                              </>
                            )}
                            {(t.source.syncedByName || t.source.syncedByEmail) && (
                              <>
                                <span className="text-gray-400">Read from</span>
                                <span className="text-slate-600 truncate">
                                  {t.source.syncedByName || t.source.syncedByEmail}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        {isSyncedByUser && t.source.documentUrl ? (
                          <a
                            href={t.source.documentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-1.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                          >
                            Open in Outlook <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <div className="border-t border-blue-100 bg-white/60">
                            <div className="px-3 py-2 text-[10px] uppercase tracking-widest font-bold text-slate-400">
                              Email content
                            </div>
                            {emailBodyLoading ? (
                              <div className="px-3 pb-3 flex items-center gap-1.5 text-xs text-gray-500">
                                <RefreshCw className="w-3 h-3 animate-spin" /> Loading…
                              </div>
                            ) : emailBodyError ? (
                              <div className="px-3 pb-3 text-xs text-red-600">{emailBodyError}</div>
                            ) : emailBody?.body ? (
                              <pre className="px-3 pb-3 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap break-words font-sans max-h-72 overflow-y-auto">
                                {emailBody.body}
                              </pre>
                            ) : (
                              <div className="px-3 pb-3 text-xs text-gray-400 italic">No content available.</div>
                            )}
                          </div>
                        )}
                      </div>
                    </section>
                  );
                })()}

                <section className="px-5 py-4">
                  <div className="mb-2">
                    <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">Details</span>
                  </div>
                  <div className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-2 text-xs">
                    <span className="text-gray-400">Group head</span>
                    <span className="text-slate-700 font-medium">{t.groupHead?.name || "—"}</span>

                    <span className="text-gray-400">Task type</span>
                    <span className="text-slate-700">{t.taskType || "—"}</span>

                    {typeof t.confidence === "number" && (
                      <>
                        <span className="text-gray-400">Confidence</span>
                        <span className="text-slate-700">{t.confidence} / 100</span>
                      </>
                    )}

                    {t.createdAt && (
                      <>
                        <span className="text-gray-400">Created</span>
                        <span className="text-slate-600">
                          {new Date(t.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                      </>
                    )}
                  </div>
                </section>
              </div>

              <div className="flex items-center gap-2 px-5 py-3 border-t border-gray-100 bg-slate-50/50">
                <button
                  onClick={() => setDrawerTask(null)}
                  className="flex-1 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-gray-100 border border-gray-200 rounded-lg transition-all"
                >
                  Close
                </button>
              </div>
            </aside>
          </div>
        );
      })()}

    </div>
  );
}
