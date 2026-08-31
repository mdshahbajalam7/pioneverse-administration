"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  FileText,
  Download,
  Users,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Clock,
  ArrowUpRight,
  MinusCircle,
} from "lucide-react";
import { dashboardService } from "../../../services/dashboardService";
import api from "../../../lib/axios";

// ── helpers ──────────────────────────────────────────────────────────────────
function safePct(n, total) {
  return total > 0 ? Math.round((n / total) * 100) : 0;
}

function statusBadge(status) {
  const map = {
    pending_review: "text-yellow-700 bg-yellow-100",
    approved:       "text-blue-700   bg-blue-100",
    in_progress:    "text-blue-700   bg-blue-100",
    completed:      "text-green-700  bg-green-100",
    rejected:       "text-red-700    bg-red-100",
    irrelevant:     "text-slate-600  bg-slate-100",
  };
  return map[status] || "text-gray-600 bg-gray-100";
}

function SkeletonCard() {
  return <div className="h-28 bg-gray-100 rounded-2xl animate-pulse" />;
}

function SkeletonRow({ cols = 5 }) {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3.5">
          <div className="h-3 bg-gray-100 rounded w-3/4" />
        </td>
      ))}
    </tr>
  );
}

// Stacked status bar (Completed / Active / Pending / Overdue) as fractions of total.
function StatusBar({ denom, completed = 0, active = 0, pendingReview = 0, overdue = 0 }) {
  const pct = (n) => (denom > 0 ? (n / denom) * 100 : 0);
  return (
    <div className="flex h-2 rounded-full overflow-hidden bg-gray-100">
      <div className="bg-green-500" style={{ width: `${pct(completed)}%` }} title={`Completed: ${completed}`} />
      <div className="bg-blue-400"  style={{ width: `${pct(active)}%` }}       title={`Active: ${active}`} />
      <div className="bg-yellow-400" style={{ width: `${pct(pendingReview)}%` }} title={`Pending Review: ${pendingReview}`} />
      <div className="bg-red-400"   style={{ width: `${pct(overdue)}%` }}      title={`Overdue: ${overdue}`} />
    </div>
  );
}

function StatusLegend() {
  return (
    <div className="flex flex-wrap gap-3 px-6 py-2 border-b border-gray-100 bg-slate-50/30">
      {[
        ["bg-green-500", "Completed"],
        ["bg-blue-400", "Active"],
        ["bg-yellow-400", "Pending"],
        ["bg-red-400", "Overdue"],
      ].map(([c, label]) => (
        <span key={label} className="text-[10px] text-gray-400 flex items-center gap-1">
          <span className={`w-1.5 h-1.5 rounded-full ${c} inline-block`} /> {label}
        </span>
      ))}
    </div>
  );
}

const TEAM_PAGE = 8;
const PROJECT_PAGE = 8;

export default function ReportsPage() {
  // Summary
  const [summary,     setSummary]     = useState(null);
  const [summaryLoad, setSummaryLoad] = useState(true);

  // Team
  const [team,     setTeam]     = useState([]);
  const [teamLoad, setTeamLoad] = useState(true);
  const [teamPage, setTeamPage] = useState(1);

  // Projects
  const [projects,    setProjects]    = useState([]);
  const [projLoad,    setProjLoad]    = useState(true);
  const [projPage,    setProjPage]    = useState(1);

  // Overdue
  const [overdue,     setOverdue]     = useState([]);
  const [overdueLoad, setOverdueLoad] = useState(true);

  // Export
  const [exporting, setExporting] = useState(false);

  const [error, setError] = useState(null);

  const loadAll = useCallback(async () => {
    setError(null);
    setSummaryLoad(true); setTeamLoad(true); setProjLoad(true); setOverdueLoad(true);
    try {
      const [s, t, p, o] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getGroupPerformance(),
        dashboardService.getByClient(),
        dashboardService.getOverdue(),
      ]);
      if (s.success) setSummary(s.data);
      if (t.success) setTeam(t.data);
      if (p.success) setProjects(p.data);
      if (o.success) setOverdue(o.data);
    } catch (e) {
      setError(e.response?.data?.message || "Failed to load report data");
    } finally {
      setSummaryLoad(false); setTeamLoad(false); setProjLoad(false); setOverdueLoad(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // ── CSV export: download all tasks ───────────────────────────────────────
  async function handleExport() {
    try {
      setExporting(true);
      const resp = await api.get("/tasks", { params: { limit: 2000, page: 1 } });
      const tasks = resp.data?.data || [];

      const rows = [
        ["Title", "Project", "Assigned To", "Status", "Priority", "Due Date", "Created"].join(","),
        ...tasks.map(t => [
          `"${(t.title || "").replace(/"/g, '""')}"`,
          `"${(t.projectName || "").replace(/"/g, '""')}"`,
          `"${(t.assignedUsers || []).map((u) => u.name || u.email).join('; ').replace(/"/g, '""')}"`,
          t.status,
          t.priority,
          t.dueDate ? new Date(t.dueDate).toLocaleDateString("en-IN") : "",
          new Date(t.createdAt).toLocaleDateString("en-IN"),
        ].join(",")),
      ].join("\n");

      const blob = new Blob([rows], { type: "text/csv" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `tasks-report-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert("Export failed");
    } finally {
      setExporting(false);
    }
  }

  // Pagination slices
  const teamSlice = team.slice((teamPage - 1) * TEAM_PAGE, teamPage * TEAM_PAGE);
  const teamPages = Math.ceil(team.length / TEAM_PAGE);

  const projSlice = projects.slice((projPage - 1) * PROJECT_PAGE, projPage * PROJECT_PAGE);
  const projPages = Math.ceil(projects.length / PROJECT_PAGE);

  // Irrelevant is a rolling window — the server drops records older than
  // irrelevantWindowDays from the stats — so the tile names the window rather
  // than reading as an all-time count.
  const irrelevantDays = summary?.irrelevantWindowDays ?? 15;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          <p className="text-sm text-gray-500 mt-1">Live task performance across team and projects</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadAll}
            className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 transition-all"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 text-gray-500" />
          </button>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-green-800 to-green-700 hover:from-green-700 hover:to-green-600 text-white text-sm font-semibold rounded-xl shadow-lg transition-all disabled:opacity-50"
          >
            {exporting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {exporting ? "Exporting…" : "Export CSV"}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between p-3.5 bg-red-50 border border-red-100 rounded-xl">
          <div className="flex items-center gap-2 text-red-600 text-sm">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
          </div>
          <button onClick={loadAll} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 rounded-lg">
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* ── KPI Summary ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {summaryLoad ? (
          Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
        ) : summary ? (
          <>
            <div className="p-5 bg-white border border-gray-200/50 rounded-2xl shadow-sm">
              <div className="w-9 h-9 bg-slate-100 rounded-xl flex items-center justify-center mb-3">
                <FileText className="w-4 h-4 text-slate-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900">{summary.total}</p>
              <p className="text-xs text-gray-400 mt-0.5">Total Tasks</p>
            </div>
            <div className="p-5 bg-white border border-gray-200/50 rounded-2xl shadow-sm">
              <div className="w-9 h-9 bg-green-100 rounded-xl flex items-center justify-center mb-3">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900">{summary.byStatus.completed}</p>
              <p className="text-xs text-gray-400 mt-0.5">Completed</p>
              <p className="text-[10px] text-green-600 font-semibold mt-1">
                {safePct(summary.byStatus.completed, summary.total)}% of total
              </p>
            </div>
            <div className="p-5 bg-white border border-gray-200/50 rounded-2xl shadow-sm">
              <div className="w-9 h-9 bg-red-100 rounded-xl flex items-center justify-center mb-3">
                <AlertTriangle className="w-4 h-4 text-red-500" />
              </div>
              <p className="text-2xl font-bold text-slate-900">{summary.byStatus.overdue}</p>
              <p className="text-xs text-gray-400 mt-0.5">Overdue</p>
              <p className="text-[10px] text-red-500 font-semibold mt-1">
                {safePct(summary.byStatus.overdue, summary.total)}% of total
              </p>
            </div>
            <div className="p-5 bg-white border border-gray-200/50 rounded-2xl shadow-sm">
              <div className="w-9 h-9 bg-blue-100 rounded-xl flex items-center justify-center mb-3">
                <TrendingUp className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {summary.onTimeDeliveryRate != null ? `${summary.onTimeDeliveryRate}%` : "—"}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">On-Time Rate</p>
            </div>
            <div className="p-5 bg-white border border-gray-200/50 rounded-2xl shadow-sm">
              <div className="w-9 h-9 bg-slate-100 rounded-xl flex items-center justify-center mb-3">
                <MinusCircle className="w-4 h-4 text-slate-500" />
              </div>
              <p className="text-2xl font-bold text-slate-900">{summary.byStatus.irrelevant}</p>
              <p className="text-xs text-gray-400 mt-0.5">Irrelevant ({irrelevantDays}d)</p>
              <p className="text-[10px] text-slate-500 font-semibold mt-1">
                {safePct(summary.byStatus.irrelevant, summary.total)}% of total
              </p>
            </div>
          </>
        ) : null}
      </div>

      {/* ── Team Performance ── */}
      <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-purple-100 rounded-xl flex items-center justify-center">
              <Users className="w-4 h-4 text-purple-700" />
            </div>
            <h2 className="text-sm font-bold text-slate-900">Team Performance</h2>
          </div>
          <span className="text-xs text-gray-400">{team.length} group{team.length === 1 ? "" : "s"}</span>
        </div>

        {!teamLoad && teamSlice.length > 0 && <StatusLegend />}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-slate-50/50">
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Group Head</th>
                <th className="text-center px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Total</th>
                <th className="text-center px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Active</th>
                <th className="text-center px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Completed</th>
                <th className="text-center px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Overdue</th>
                <th className="px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider w-44">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {teamLoad ? (
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} cols={6} />)
              ) : teamSlice.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-sm text-gray-400">No team data yet</td>
                </tr>
              ) : (
                teamSlice.map((row, i) => (
                  <tr key={row.user?._id || i} className="hover:bg-slate-50/40 transition-all group">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div>
                          <p className="text-xs font-semibold text-slate-800">{row.user?.name || "Unknown"}</p>
                          <p className="text-[10px] text-gray-400">
                            Group Head · {row.teamSize ?? 0} member{(row.teamSize ?? 0) === 1 ? "" : "s"}
                          </p>
                        </div>
                        {row.user?._id && (
                          <Link
                            href={`/admin/tasks?groupScope=${row.user._id}&gsName=${encodeURIComponent(row.user?.name || '')}`}
                            className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 text-[10px] font-semibold text-green-700 hover:text-green-900 transition-all ml-1"
                          >
                            View <ArrowUpRight className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center text-xs font-semibold text-slate-700">{row.total}</td>
                    <td className="px-4 py-3.5 text-center">
                      <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">{row.active}</span>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span className="text-xs font-semibold text-green-700 bg-green-50 px-2 py-0.5 rounded-full">{row.completed}</span>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {row.overdue > 0
                        ? <span className="text-xs font-semibold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">{row.overdue}</span>
                        : <span className="text-xs text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3.5 w-44">
                      <StatusBar
                        denom={row.total}
                        completed={row.completed}
                        active={row.active}
                        pendingReview={row.pendingReview}
                        overdue={row.overdue}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {teamPages > 1 && (
          <Paginator page={teamPage} pages={teamPages} onChange={setTeamPage} />
        )}
      </div>

      {/* ── Project Breakdown ── */}
      <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center">
              <FileText className="w-4 h-4 text-blue-700" />
            </div>
            <h2 className="text-sm font-bold text-slate-900">Project Breakdown</h2>
          </div>
          <span className="text-xs text-gray-400">{projects.length} projects</span>
        </div>

        {!projLoad && projSlice.length > 0 && <StatusLegend />}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-slate-50/50">
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Project</th>
                <th className="text-center px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Total</th>
                <th className="text-center px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Active</th>
                <th className="text-center px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Completed</th>
                <th className="text-center px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Overdue</th>
                <th className="px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider w-44">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {projLoad ? (
                Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} cols={6} />)
              ) : projSlice.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-sm text-gray-400">No project data yet</td>
                </tr>
              ) : (
                projSlice.map((row, i) => (
                  <tr key={row._id || i} className="hover:bg-slate-50/40 transition-all group">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-semibold text-slate-800">{row._id || "Unnamed"}</p>
                        {row._id && (
                          <Link
                            href={`/admin/tasks?projectName=${encodeURIComponent(row._id)}`}
                            className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 text-[10px] font-semibold text-green-700 hover:text-green-900 transition-all"
                          >
                            View <ArrowUpRight className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center text-xs font-semibold text-slate-700">{row.total}</td>
                    <td className="px-4 py-3.5 text-center">
                      <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">{row.active}</span>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span className="text-xs font-semibold text-green-700 bg-green-50 px-2 py-0.5 rounded-full">{row.completed}</span>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {row.overdue > 0
                        ? <span className="text-xs font-semibold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">{row.overdue}</span>
                        : <span className="text-xs text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3.5 w-44">
                      <StatusBar
                        denom={row.total}
                        completed={row.completed}
                        active={row.active}
                        pendingReview={row.pendingReview}
                        overdue={row.overdue}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {projPages > 1 && (
          <Paginator page={projPage} pages={projPages} onChange={setProjPage} />
        )}
      </div>

      {/* ── Overdue Tasks ── */}
      {(overdueLoad || overdue.length > 0) && (
        <div className="bg-white border border-red-100 rounded-2xl shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 px-6 py-5 border-b border-red-100 bg-red-50/40">
            <div className="w-8 h-8 bg-red-100 rounded-xl flex items-center justify-center">
              <Clock className="w-4 h-4 text-red-600" />
            </div>
            <div className="flex-1">
              <h2 className="text-sm font-bold text-slate-900">Overdue Tasks</h2>
            </div>
            {!overdueLoad && (
              <span className="text-xs font-semibold text-red-600 bg-red-100 px-2.5 py-1 rounded-full">
                {overdue.length} overdue
              </span>
            )}
          </div>

          <div className="divide-y divide-gray-50">
            {overdueLoad ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-6 py-3.5 animate-pulse">
                  <div className="flex-1 h-3 bg-gray-100 rounded" />
                  <div className="w-20 h-3 bg-gray-100 rounded" />
                </div>
              ))
            ) : (
              overdue.slice(0, 10).map(task => (
                <div key={task._id} className="flex items-center gap-4 px-6 py-3.5 hover:bg-slate-50/40 transition-all">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">{task.title}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      {task.projectName || "No project"} · {task.assignedUsers?.length ? task.assignedUsers.map((u) => u.name || u.email).join(", ") : "Unassigned"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusBadge(task.status)}`}>
                      {task.status.replace("_", " ")}
                    </span>
                    <span className="text-[11px] text-red-500 font-semibold">
                      Due {new Date(task.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
          {!overdueLoad && overdue.length > 10 && (
            <div className="px-6 py-3 border-t border-gray-100 bg-slate-50/40">
              <p className="text-xs text-gray-400">+{overdue.length - 10} more overdue tasks — export CSV for full list</p>
            </div>
          )}
        </div>
      )}

    </div>
  );
}

// ── Shared paginator ─────────────────────────────────────────────────────────
function Paginator({ page, pages, onChange }) {
  return (
    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-slate-50/40">
      <p className="text-xs text-gray-400">Page {page} of {pages}</p>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onChange(p => Math.max(1, p - 1))}
          disabled={page <= 1}
          className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-30 transition-all"
        >
          <ChevronLeft className="w-4 h-4 text-gray-600" />
        </button>
        {Array.from({ length: pages }, (_, i) => i + 1)
          .filter(p => p === 1 || p === pages || Math.abs(p - page) <= 1)
          .reduce((acc, p, idx, arr) => {
            if (idx > 0 && p - arr[idx - 1] > 1) acc.push("…");
            acc.push(p);
            return acc;
          }, [])
          .map((p, i) =>
            p === "…" ? (
              <span key={`e-${i}`} className="px-1 text-xs text-gray-400">…</span>
            ) : (
              <button
                key={p}
                onClick={() => onChange(p)}
                className={`min-w-[28px] h-7 px-1.5 text-xs font-medium rounded-lg transition-all ${
                  page === p ? "bg-green-800 text-white" : "hover:bg-gray-200 text-gray-600"
                }`}
              >
                {p}
              </button>
            )
          )}
        <button
          onClick={() => onChange(p => Math.min(pages, p + 1))}
          disabled={page >= pages}
          className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-30 transition-all"
        >
          <ChevronRight className="w-4 h-4 text-gray-600" />
        </button>
      </div>
    </div>
  );
}
