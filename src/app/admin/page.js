"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useDashboardStore from "../../store/useDashboardStore";
import { configService } from "../../services/configService";
import {
  Users,
  CheckCircle2,
  AlertCircle,
  Clock,
  TrendingUp,
  TrendingDown,
  Cpu,
  Shield,
  Activity,
  ArrowUpRight,
  Zap,
  BarChart3,
  Server,
  Globe,
  Layers,
  Crown,
  Play,
  XCircle,
  MinusCircle,
} from "lucide-react";

function initials(name = "") {
  return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
}

const GRADIENTS = [
  "from-green-500 to-green-700", "from-blue-500 to-blue-700",
  "from-purple-500 to-purple-700", "from-orange-500 to-orange-700",
  "from-teal-500 to-teal-700", "from-rose-500 to-rose-700",
];

// Stacked bar showing the task-status composition (Completed / Active /
// Pending / Overdue) as fractions of `denom`. Mirrors the Project Breakdown bar.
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
    <div className="flex flex-wrap gap-3 px-5 py-2 border-b border-gray-100">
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

function RateBar({ value }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${value >= 80 ? "bg-green-500" : value >= 60 ? "bg-yellow-500" : "bg-red-500"}`}
          style={{ width: `${value ?? 0}%` }}
        />
      </div>
      <span className={`text-xs font-bold w-9 text-right ${value >= 80 ? "text-green-600" : value >= 60 ? "text-yellow-600" : "text-red-600"}`}>
        {value ?? "—"}%
      </span>
    </div>
  );
}

const GROUP_MATRIX = [
  { group: "Engineering", lead: "Bushan K.", total: 12, onTrack: 7, atRisk: 3, overdue: 2, rate: 83, trend: "up" },
  { group: "Design", lead: "Priya R.", total: 8, onTrack: 5, atRisk: 2, overdue: 1, rate: 78, trend: "down" },
  { group: "Operations", lead: "Arjun M.", total: 10, onTrack: 9, atRisk: 1, overdue: 0, rate: 92, trend: "up" },
  { group: "Security", lead: "Sneha V.", total: 6, onTrack: 3, atRisk: 1, overdue: 2, rate: 65, trend: "down" },
];

const PROJECT_MATRIX = [
  { project: "Metro Rail Viaduct", client: "Metro Corp", total: 11, onTrack: 8, atRisk: 2, overdue: 1, rate: 87, trend: "up" },
  { project: "Chennai Commercial Complex", client: "Acme Corp", total: 7, onTrack: 5, atRisk: 1, overdue: 1, rate: 78, trend: "down" },
  { project: "NH-44 Highway Bridge", client: "Global Systems", total: 9, onTrack: 5, atRisk: 2, overdue: 2, rate: 72, trend: "down" },
  { project: "Water Treatment Plant", client: "BuildRight Ltd", total: 8, onTrack: 7, atRisk: 1, overdue: 0, rate: 94, trend: "up" },
  { project: "Industrial Complex", client: "TechStart Inc", total: 1, onTrack: 0, atRisk: 2, overdue: 0, rate: 71, trend: "down" },
];

const STATUS_STYLE = {
  Operational: { color: "text-green-400", dot: "bg-green-400" },
  Degraded:    { color: "text-yellow-400", dot: "bg-yellow-400 animate-pulse" },
  Down:        { color: "text-red-400",    dot: "bg-red-400 animate-pulse" },
};

const HEALTH_ITEMS = [
  { key: "aiEngine",           label: "AI Engine",           icon: Cpu      },
  { key: "emailParser",        label: "Email Parser",        icon: Globe    },
  { key: "database",           label: "Database",            icon: Server   },
  { key: "notificationEngine", label: "Notification Engine", icon: Activity },
];

export default function CommandCenterPage() {
  const router = useRouter();
  const { summary, groupPerformance, projectMatrix, isLoading, error, fetchDashboard } = useDashboardStore();
  const [systemHealth, setSystemHealth] = useState(null);

  useEffect(() => {
    fetchDashboard();
    configService.getSystemHealth()
      .then(r => setSystemHealth(r.data || null))
      .catch(() => {});
  }, [fetchDashboard]);

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 rounded-full border-4 border-slate-200 border-t-green-600 animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto p-6 bg-red-50 text-red-600 rounded-2xl border border-red-100 flex flex-col items-center">
        <AlertCircle className="w-6 h-6 mb-2" />
        <h2 className="font-bold">Error loading dashboard</h2>
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  const total      = summary?.total || 0;
  const byStatus   = summary?.byStatus ?? {};
  // Overdue is shown as its own exclusive bucket, so In Progress and Pending
  // Review are rendered net of overdue. That way every card is mutually
  // exclusive and they sum exactly to `total`.
  // `active` = in_progress + approved; `activeOnTime` = active minus overdue.
  const overdue    = byStatus.overdue       ?? 0;
  const inProgress = byStatus.activeOnTime  ?? ((byStatus.active ?? ((byStatus.inProgress ?? 0) + (byStatus.approved ?? 0))) - (byStatus.overdueActive ?? 0));
  const completed  = byStatus.completed     ?? 0;
  const atRisk     = byStatus.pendingOnTime ?? ((byStatus.pendingReview ?? 0) - (byStatus.overduePending ?? 0));
  const rejected   = byStatus.rejected      ?? 0;
  const irrelevant = byStatus.irrelevant    ?? 0;
  // Irrelevant is a rolling window — the server drops records older than
  // irrelevantWindowDays from the stats — so the card names the window rather
  // than reading as an all-time count.
  const irrelevantDays = summary?.irrelevantWindowDays ?? 15;
  const avgRate    = summary?.onTimeDeliveryRate ?? 0;
  const safePct    = (n) => (total > 0 ? `${Math.round((n / total) * 100)}%` : '0%');

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-xs font-semibold text-green-600 uppercase tracking-wider">All Systems Live</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Command Center</h1>
          <p className="text-sm text-gray-500 mt-1">Org-wide KPIs and performance matrix</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/users" className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm transition-all">
            <Users className="w-4 h-4" />
            Manage Users
          </Link>
          <Link href="/admin/compliance" className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-green-800 to-green-700 hover:from-green-700 hover:to-green-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-green-900/20 transition-all">
            <Shield className="w-4 h-4" />
            Compliance
          </Link>
        </div>
      </div>

      {/* Org KPIs — On-Time + every task status, all sourced from
          /dashboard/summary. In Progress and Pending Review are shown net of
          overdue, so the six status cards are mutually exclusive and sum to Total. */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-8 gap-3">
        <div className="relative overflow-hidden bg-gradient-to-br from-green-800 to-green-950 rounded-2xl p-5 text-white shadow-xl">
          <div className="absolute top-0 right-0 w-28 h-28 bg-white/5 rounded-full -mr-14 -mt-14" />
          <div className="relative z-10">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center mb-3">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="text-3xl font-bold mb-0.5">{avgRate}%</div>
            <div className="text-slate-400 text-xs">Avg On-Time Rate</div>
          </div>
        </div>

        {[
          { label: "Total",          value: total,      icon: Layers,       color: "text-slate-600",  bg: "bg-slate-100",  bar: "bg-slate-400",  pct: total ? "100%" : "0%" },
          { label: "In Progress",    value: inProgress, icon: Play,         color: "text-blue-600",   bg: "bg-blue-100",   bar: "bg-blue-500",   pct: safePct(inProgress) },
          { label: "Pending Review", value: atRisk,     icon: Clock,        color: "text-yellow-600", bg: "bg-yellow-100", bar: "bg-yellow-500", pct: safePct(atRisk) },
          { label: "Overdue",        value: overdue,    icon: AlertCircle,  color: "text-red-600",    bg: "bg-red-100",    bar: "bg-red-500",    pct: safePct(overdue) },
          { label: "Completed",      value: completed,  icon: CheckCircle2, color: "text-green-600",  bg: "bg-green-100",  bar: "bg-green-500",  pct: safePct(completed) },
          { label: "Rejected",       value: rejected,   icon: XCircle,      color: "text-gray-600",   bg: "bg-gray-100",   bar: "bg-gray-400",   pct: safePct(rejected) },
          { label: `Irrelevant (${irrelevantDays}d)`, value: irrelevant, icon: MinusCircle,  color: "text-slate-500",  bg: "bg-slate-100",  bar: "bg-slate-400",  pct: safePct(irrelevant) },
        ].map(s => (
          <div key={s.label} className="bg-white border border-gray-200/50 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-9 h-9 ${s.bg} rounded-xl flex items-center justify-center`}>
                <s.icon className={`w-[18px] h-[18px] ${s.color}`} />
              </div>
              <span className={`text-sm font-bold ${s.color}`}>{s.pct}</span>
            </div>
            <div className="text-2xl font-bold text-slate-900">{s.value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
            <div className="mt-2 h-1 bg-gray-100 rounded-full">
              <div className={`h-full ${s.bar} rounded-full`} style={{ width: s.pct }} />
            </div>
          </div>
        ))}
      </div>

      {/* Performance Matrix — Teams & Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Team Performance */}
        <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-gray-400" />
              <h2 className="text-sm font-bold text-slate-900">Team Performance</h2>
            </div>
            <span className="text-[10px] font-semibold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
              {(() => { const n = groupPerformance.filter(r => r.user?.role !== "unassigned").length; return `${n} group${n === 1 ? "" : "s"}`; })()}
            </span>
          </div>
          {groupPerformance.length > 0 && <StatusLegend />}
          <div className="divide-y divide-gray-100">
            {groupPerformance.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-gray-400">No group data</div>
            ) : (
              groupPerformance.map((row, idx) => {
                const isUnassigned = row.user?.role === "unassigned";
                const name = row.user?.name || "Unknown";
                const rate = row.onTimeRate ?? 0;
                const members = row.teamSize ?? 0;
                return (
                  <div key={row.user?._id || name || idx} className="flex items-center gap-3 px-5 py-4 hover:bg-slate-50/50 transition-all group">
                    <div className={`w-9 h-9 bg-gradient-to-br ${isUnassigned ? "from-gray-400 to-gray-600" : GRADIENTS[idx % GRADIENTS.length]} rounded-xl flex items-center justify-center flex-shrink-0 shadow text-white text-xs font-bold`}>
                      {isUnassigned ? "—" : initials(name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{name}</p>
                          <p className="text-[10px] text-gray-400">
                            {isUnassigned
                              ? "No group head · no assignees"
                              : `Group Head · ${members} member${members === 1 ? "" : "s"}`}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-gray-400">{row.total} {isUnassigned ? "" : "team "}tasks · {rate}% on-time</p>
                          {(row.overdue || 0) > 0 && (
                            <p className="text-[10px] text-red-600 font-semibold">{row.overdue} overdue</p>
                          )}
                        </div>
                      </div>
                      <StatusBar
                        denom={row.total}
                        completed={row.completed}
                        active={row.active}
                        pendingReview={row.pendingReview}
                        overdue={row.overdue}
                      />
                    </div>
                    {(row.user?._id || isUnassigned) && (
                      <Link
                        href={isUnassigned
                          ? "/admin/tasks?unassigned=1"
                          : `/admin/tasks?groupScope=${row.user._id}&gsName=${encodeURIComponent(row.user.name || '')}`}
                        className="opacity-0 group-hover:opacity-100 flex items-center gap-1 text-[11px] font-semibold text-green-700 hover:text-green-900 transition-all flex-shrink-0"
                      >
                        View <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Project Breakdown */}
        <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-gray-400" />
              <h2 className="text-sm font-bold text-slate-900">Project Breakdown</h2>
            </div>
            <Link href="/admin/reports" className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1">
              Full Report <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {projectMatrix.length > 0 && <StatusLegend />}
          <div className="divide-y divide-gray-100">
            {projectMatrix.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-gray-400">No project data</div>
            ) : (
              projectMatrix.map((row, idx) => {
                const completedPct = row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0;
                const overduePct   = row.total > 0 ? Math.round((row.overdue   / row.total) * 100) : 0;
                return (
                  <div key={row._id || idx} className="px-5 py-4 hover:bg-slate-50/50 transition-all group">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-slate-900 truncate max-w-[55%]">{row._id || "Unnamed"}</p>
                      <div className="flex items-center gap-3 text-[10px] text-gray-500">
                        <span>{row.total} tasks</span>
                        <span className="text-green-600 font-semibold">{completedPct}% done</span>
                        {(row.overdue || 0) > 0 && <span className="text-red-600 font-semibold">{overduePct}% overdue</span>}
                        {row._id && (
                          <Link
                            href={`/admin/tasks?projectName=${encodeURIComponent(row._id)}`}
                            className="opacity-0 group-hover:opacity-100 text-green-700 font-semibold flex items-center gap-0.5 transition-all"
                          >
                            View <ArrowUpRight className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    </div>
                    <StatusBar
                      denom={row.total}
                      completed={row.completed}
                      active={row.active}
                      pendingReview={row.pendingReview}
                      overdue={row.overdue}
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* System Health + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Health */}
        <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">System Health</h3>
            <Link href="/admin/settings" className="text-xs text-gray-400 hover:text-slate-700">Settings →</Link>
          </div>
          <div className="divide-y divide-gray-100">
            {HEALTH_ITEMS.map(({ key, label, icon: Icon }) => {
              const item   = systemHealth?.[key];
              const status = item?.status || "—";
              const style  = STATUS_STYLE[status] || { color: "text-gray-400", dot: "bg-gray-300" };
              return (
                <div key={key} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-slate-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-900">{label}</p>
                    {item?.detail && (
                      <p className="text-[10px] text-gray-400 truncate mt-0.5">{item.detail}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <div className={`w-2 h-2 rounded-full ${style.dot}`} />
                    <span className={`text-xs font-medium ${style.color}`}>{status}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-gradient-to-br from-green-950 via-green-900 to-green-950 rounded-2xl p-5 shadow-xl">
          <div className="relative z-10">
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-700 rounded-xl flex items-center justify-center mb-3 shadow-lg">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-sm font-bold text-white mb-1">Quick Actions</h3>
            <div className="space-y-2 mt-3">
              {[
                { label: "Invite New User",       href: "/admin/users"      },
                { label: "Adjust AI Thresholds",  href: "/admin/ai-config"  },
                { label: "View Audit Trail",       href: "/admin/compliance" },
                { label: "Reports",        href: "/admin/reports"    },
              ].map(a => (
                <Link
                  key={a.label}
                  href={a.href}
                  className="flex items-center justify-between px-3 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-medium rounded-xl transition-all border border-white/10"
                >
                  {a.label}
                  <ArrowUpRight className="w-3.5 h-3.5 text-gray-400" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
