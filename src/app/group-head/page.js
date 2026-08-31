"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  CheckCircle2, Clock, AlertCircle, Users, ChevronRight,
  BarChart3, Layers, RefreshCw, Zap, Play, XCircle, MinusCircle,
} from "lucide-react";
import { dashboardService } from "../../services/dashboardService";
import { taskService } from "../../services/taskService";

function initials(name = "") {
  return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

const GRADIENTS = [
  "from-green-500 to-green-700", "from-blue-500 to-blue-700",
  "from-purple-500 to-purple-700", "from-orange-500 to-orange-700",
  "from-teal-500 to-teal-700", "from-rose-500 to-rose-700",
];

export default function GroupDashboard() {
  const [view, setView] = useState("team");

  const [summary,   setSummary]   = useState(null);
  const [byTeam,    setByTeam]    = useState([]);
  const [byProject, setByProject] = useState([]);
  const [pending,   setPending]   = useState([]);
  const [loading,   setLoading]   = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [s, t, p, tasks] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getByTeam(),
        dashboardService.getByClient(),
        taskService.getTasks({ status: "pending_review", limit: 5 }),
      ]);
      setSummary(s.data);
      setByTeam(t.data || []);
      setByProject(p.data || []);
      setPending(tasks.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const byStatus      = summary?.byStatus ?? {};
  const total         = summary?.total           ?? 0;
  // Overdue is its own exclusive bucket, so In Progress and Pending Review are
  // shown net of overdue, keeping every status card mutually exclusive so they
  // sum exactly to total.
  // `active` = in_progress + approved; `activeOnTime` = active minus overdue.
  const overdue       = byStatus.overdue         ?? 0;
  const active        = byStatus.activeOnTime    ?? ((byStatus.active ?? ((byStatus.inProgress ?? 0) + (byStatus.approved ?? 0))) - (byStatus.overdueActive ?? 0));
  const pendingReview = byStatus.pendingOnTime   ?? ((byStatus.pendingReview ?? 0) - (byStatus.overduePending ?? 0));
  const completed     = byStatus.completed       ?? 0;
  const rejected      = byStatus.rejected        ?? 0;
  const irrelevant    = byStatus.irrelevant      ?? 0;
  // Irrelevant is a rolling window — the server drops records older than
  // irrelevantWindowDays from the stats.
  const irrelevantDays = summary?.irrelevantWindowDays ?? 15;
  const pct           = (n) => (total ? `${Math.round((n / total) * 100)}%` : "0%");

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Group Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Tasks you assigned and tasks assigned to you, at a glance</p>
        </div>
        <div className="flex items-center gap-2">
          {overdue > 0 && (
            <Link
              href="/group-head/escalations"
              className="flex items-center gap-2 px-4 py-2.5 bg-orange-50 border border-orange-200 rounded-xl text-sm font-semibold text-orange-700 hover:bg-orange-100 transition-all shadow-sm"
            >
              <AlertCircle className="w-4 h-4" />
              Escalations
              <span className="bg-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{overdue}</span>
            </Link>
          )}
          <Link
            href="/group-head/analytics"
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-green-700 to-green-600 hover:from-green-600 hover:to-green-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-green-900/20 transition-all"
          >
            <BarChart3 className="w-4 h-4" />
            Analytics
          </Link>
          <button onClick={load} className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all">
            <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Summary stats — Team Members + every task status, all sourced
          from /dashboard/summary so totals stay self-consistent. */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-8 gap-3">
        <div className="relative overflow-hidden bg-gradient-to-br from-green-600 to-green-700 rounded-2xl p-5 text-white shadow-xl shadow-green-700/20">
          <div className="absolute top-0 right-0 w-28 h-28 bg-white/10 rounded-full -mr-14 -mt-14" />
          <div className="relative z-10">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center mb-3">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-3xl font-bold">{loading ? "—" : byTeam.length}</div>
            <div className="text-green-100 text-xs font-medium">Team Members</div>
          </div>
        </div>

        {[
          { label: "Total Tasks",    value: total,         icon: Layers,       color: "text-slate-700",  bg: "bg-slate-100",  bar: "bg-slate-400",  pct: total ? "100%" : "0%" },
          { label: "In Progress",    value: active,        icon: Play,         color: "text-blue-600",   bg: "bg-blue-100",   bar: "bg-blue-500",   pct: pct(active) },
          { label: "Pending Review", value: pendingReview, icon: Clock,        color: "text-yellow-600", bg: "bg-yellow-100", bar: "bg-yellow-500", pct: pct(pendingReview) },
          { label: "Overdue",        value: overdue,       icon: AlertCircle,  color: "text-red-600",    bg: "bg-red-100",    bar: "bg-red-500",    pct: pct(overdue) },
          { label: "Completed",      value: completed,     icon: CheckCircle2, color: "text-green-600",  bg: "bg-green-100",  bar: "bg-green-500",  pct: pct(completed) },
          { label: "Rejected",       value: rejected,      icon: XCircle,      color: "text-gray-600",   bg: "bg-gray-100",   bar: "bg-gray-400",   pct: pct(rejected) },
          { label: `Irrelevant (${irrelevantDays}d)`, value: irrelevant,    icon: MinusCircle,  color: "text-slate-500",  bg: "bg-slate-100",  bar: "bg-slate-400",  pct: pct(irrelevant) },
        ].map(s => (
          <div key={s.label} className="bg-white border border-gray-200/50 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-9 h-9 ${s.bg} rounded-xl flex items-center justify-center`}>
                <s.icon className={`w-[18px] h-[18px] ${s.color}`} />
              </div>
              <span className={`text-sm font-bold ${s.color}`}>{s.pct}</span>
            </div>
            <div className="text-2xl font-bold text-slate-900">{loading ? "—" : s.value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
            <div className="mt-2 h-1 bg-gray-100 rounded-full">
              <div className={`h-full ${s.bar} rounded-full transition-all`} style={{ width: s.pct }} />
            </div>
          </div>
        ))}
      </div>

      {/* Overdue banner */}
      {overdue > 0 && !loading && (
        <div className="flex items-start gap-4 p-5 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-2xl shadow-sm">
          <div className="w-11 h-11 bg-red-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-red-500/30">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-red-800 mb-1">{overdue} overdue task{overdue > 1 ? "s" : ""} across your group</p>
            <p className="text-sm text-red-700">Review and escalate or reassign these tasks.</p>
          </div>
          <Link href="/group-head/escalations" className="flex-shrink-0 px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-semibold rounded-xl transition-all">
            Handle Now
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: team/project view */}
        <div className="lg:col-span-2 space-y-4">
          {/* Toggle */}
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {view === "team" ? "By Team Member" : "By Project"}
            </h2>
            <div className="flex items-center bg-gray-100 rounded-xl p-1">
              <button
                onClick={() => setView("team")}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${view === "team" ? "bg-white text-slate-900 shadow-sm" : "text-gray-500 hover:text-slate-700"}`}
              >
                <Users className="w-3 h-3" /> By Team
              </button>
              <button
                onClick={() => setView("project")}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${view === "project" ? "bg-white text-slate-900 shadow-sm" : "text-gray-500 hover:text-slate-700"}`}
              >
                <Layers className="w-3 h-3" /> By Project
              </button>
            </div>
          </div>

          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 bg-white border border-gray-200/50 rounded-2xl animate-pulse" />
            ))
          ) : view === "team" ? (
            byTeam.length === 0 ? (
              <div className="text-center py-12 text-sm text-gray-400">No team data found.</div>
            ) : (
              byTeam.map((row, idx) => {
                const name = row.user?.name || "Unassigned";
                const dept = row.user?.department || row.user?.role?.replace(/_/g, " ") || "";
                const rate = row.onTimeRate;
                return (
                  <Link
                    key={row._id || idx}
                    href={`/group-head/team-leads?userId=${row._id}&userName=${encodeURIComponent(name)}`}
                    className="flex items-start gap-5 p-5 bg-white border border-gray-200/50 rounded-2xl shadow-sm hover:shadow-md hover:border-gray-300 transition-all group cursor-pointer"
                  >
                    <div className={`w-12 h-12 bg-gradient-to-br ${GRADIENTS[idx % GRADIENTS.length]} rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg`}>
                      <span className="text-sm font-bold text-white">{initials(name)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{name}</p>
                          {dept && <p className="text-xs text-gray-400">{dept}</p>}
                        </div>
                        {rate != null && (
                          <span className={`text-sm font-bold ${rate >= 80 ? "text-green-600" : rate >= 60 ? "text-yellow-600" : "text-red-600"}`}>
                            {rate}%
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-4 gap-3 mb-3">
                        {[
                          { label: "Total",   value: row.total,        color: "text-slate-600" },
                          { label: "Active",  value: row.active,       color: "text-green-600" },
                          { label: "Pending", value: row.pendingReview, color: "text-yellow-600" },
                          { label: "Overdue", value: row.overdue,      color: row.overdue > 0 ? "text-red-600 font-bold" : "text-gray-400" },
                        ].map(s => (
                          <div key={s.label} className="text-center">
                            <div className={`text-lg font-bold ${s.color}`}>{s.value}</div>
                            <div className="text-[10px] text-gray-400">{s.label}</div>
                          </div>
                        ))}
                      </div>
                      {row.total > 0 && (
                        <div className="flex gap-0.5 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-green-500 rounded-l-full" style={{ width: `${(row.active / row.total) * 100}%` }} />
                          <div className="bg-yellow-500" style={{ width: `${(row.pendingReview / row.total) * 100}%` }} />
                          <div className="bg-red-500 rounded-r-full" style={{ width: `${(row.overdue / row.total) * 100}%` }} />
                        </div>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-green-700 group-hover:translate-x-0.5 transition-all flex-shrink-0 mt-1" />
                  </Link>
                );
              })
            )
          ) : (
            byProject.length === 0 ? (
              <div className="text-center py-12 text-sm text-gray-400">No project data found.</div>
            ) : (
              byProject.map((row, idx) => (
                <div
                  key={row._id || idx}
                  className="flex items-start gap-5 p-5 bg-white border border-gray-200/50 rounded-2xl shadow-sm hover:shadow-md hover:border-gray-300 transition-all"
                >
                  <div className="w-12 h-12 bg-gradient-to-br from-green-600 to-green-700 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg">
                    <Layers className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <p className="text-sm font-bold text-slate-900">{row._id || "Unnamed Project"}</p>
                      <span className="text-sm font-bold text-gray-500">{row.total} tasks</span>
                    </div>
                    <div className="grid grid-cols-3 gap-3 mb-3">
                      {[
                        { label: "Active",    value: row.active,    color: "text-green-600" },
                        { label: "Completed", value: row.completed, color: "text-blue-600"  },
                        { label: "Overdue",   value: row.overdue,   color: row.overdue > 0 ? "text-red-600 font-bold" : "text-gray-400" },
                      ].map(s => (
                        <div key={s.label} className="text-center">
                          <div className={`text-lg font-bold ${s.color}`}>{s.value}</div>
                          <div className="text-[10px] text-gray-400">{s.label}</div>
                        </div>
                      ))}
                    </div>
                    {row.total > 0 && (
                      <div className="flex gap-0.5 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-green-500 rounded-l-full" style={{ width: `${(row.active / row.total) * 100}%` }} />
                        <div className="bg-blue-500" style={{ width: `${(row.completed / row.total) * 100}%` }} />
                        <div className="bg-red-500 rounded-r-full" style={{ width: `${(row.overdue / row.total) * 100}%` }} />
                      </div>
                    )}
                  </div>
                </div>
              ))
            )
          )}
        </div>

        {/* Right: Pending reviews */}
        <div>
          <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Pending Reviews</h3>
              {pending.length > 0 && (
                <span className="text-xs font-bold px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full">{pending.length}</span>
              )}
            </div>
            <div className="divide-y divide-gray-100">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="px-5 py-4 animate-pulse">
                    <div className="h-3 bg-gray-100 rounded w-3/4 mb-2" />
                    <div className="h-2.5 bg-gray-100 rounded w-1/2" />
                  </div>
                ))
              ) : pending.length === 0 ? (
                <div className="px-5 py-8 text-center text-xs text-gray-400">No pending reviews</div>
              ) : (
                pending.map(t => (
                  <Link
                    key={t._id}
                    href="/group-head/acknowledge"
                    className="flex items-start gap-3 px-5 py-4 hover:bg-slate-50 transition-all"
                  >
                    <div className="w-2 h-2 mt-1.5 rounded-full bg-yellow-400 animate-pulse flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{t.title}</p>
                      <p className="text-[11px] text-gray-400">{t.assignedUsers?.length ? t.assignedUsers.map((u) => u.name || u.email).join(", ") : "—"}</p>
                      {t.projectName && (
                        <p className="text-[10px] text-green-600 mt-0.5 flex items-center gap-1">
                          <Layers className="w-2.5 h-2.5" />{t.projectName}
                        </p>
                      )}
                      <p className="text-[10px] text-gray-400">Due: {formatDate(t.dueDate)}</p>
                    </div>
                    <span className="text-[10px] font-semibold text-yellow-700 bg-yellow-50 border border-yellow-100 px-1.5 py-0.5 rounded flex-shrink-0">Review</span>
                  </Link>
                ))
              )}
            </div>
            {pending.length > 0 && (
              <div className="px-5 py-3 border-t border-gray-100">
                <Link href="/group-head/acknowledge" className="text-xs font-semibold text-green-700 hover:text-green-600">
                  View all →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
