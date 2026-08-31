"use client";

import { useState } from "react";
import Link from "next/link";
import StrudTrackLogo from "../../components/StrudTrackLogo";
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  ListChecks,
  Calendar,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Zap,
  Bell,
  PackageCheck,
  Layers,
  Users,
  BarChart3,
  ArrowUpRight,
  ArrowRight,
  Shield,
  Cpu,
  Server,
  Globe,
  Activity,
  Command,
  User,
  Circle,
  Tag,
  LogOut,
  Menu,
  X,
  Sparkles,
  FileText,
} from "lucide-react";

// ─── Mock Data ──────────────────────────────────────────────────────────────

const ROLES = [
  { id: "manager", label: "Manager", sublabel: "Team Lead", gradient: "from-green-500 to-green-600", shadow: "shadow-green-600/20" },
  { id: "group-head", label: "Group Head", sublabel: "Product Manager", gradient: "from-emerald-600 to-emerald-800", shadow: "shadow-emerald-800/20" },
  { id: "admin", label: "Admin", sublabel: "DIN", gradient: "from-green-800 to-green-950", shadow: "shadow-green-900/30" },
];

const PROJECTS = [
  { id: "mrv", name: "Metro Rail Viaduct", client: "Metro Corp" },
  { id: "ccc", name: "Chennai Commercial Complex", client: "Acme Corp" },
  { id: "nh44", name: "NH-44 Highway Bridge", client: "Global Systems" },
  { id: "wtp", name: "Water Treatment Plant", client: "BuildRight Ltd" },
  { id: "ic", name: "Industrial Complex", client: "TechStart Inc" },
];

const MY_TASKS = [
  {
    id: 1,
    title: "Complete API Integration Documentation",
    client: "Acme Corp",
    project: "Chennai Commercial Complex",
    projectId: "ccc",
    dueDate: "Mar 20, 2026",
    status: "on-track",
    progress: 75,
    daysLeft: 10,
    assignedTo: "Bushan K.",
  },
  {
    id: 2,
    title: "Mobile App UI Redesign – Phase 1",
    client: "TechStart Inc",
    project: "Industrial Complex",
    projectId: "ic",
    dueDate: "Mar 15, 2026",
    status: "at-risk",
    progress: 45,
    daysLeft: 5,
    assignedTo: "Priya R.",
  },
  {
    id: 3,
    title: "Security Audit Report Submission",
    client: "Global Systems",
    project: "NH-44 Highway Bridge",
    projectId: "nh44",
    dueDate: "Mar 10, 2026",
    status: "overdue",
    progress: 30,
    daysLeft: -2,
    assignedTo: "Sneha V.",
  },
  {
    id: 4,
    title: "Infrastructure Upgrade Plan",
    client: "Metro Corp",
    project: "Metro Rail Viaduct",
    projectId: "mrv",
    dueDate: "Mar 25, 2026",
    status: "on-track",
    progress: 60,
    daysLeft: 15,
    assignedTo: "Bushan K.",
  },
  {
    id: 5,
    title: "Q1 Vendor Onboarding Completion",
    client: "BuildRight Ltd",
    project: "Water Treatment Plant",
    projectId: "wtp",
    dueDate: "Mar 12, 2026",
    status: "delivered",
    progress: 100,
    daysLeft: 0,
    assignedTo: "Arjun M.",
  },
  {
    id: 6,
    title: "Structural Load Analysis – Phase 2",
    client: "Metro Corp",
    project: "Metro Rail Viaduct",
    projectId: "mrv",
    dueDate: "Mar 18, 2026",
    status: "at-risk",
    progress: 38,
    daysLeft: 8,
    assignedTo: "Bushan K.",
  },
];

const TEAM_LEADS = [
  { id: 1, name: "Bushan K.", initials: "BK", gradient: "from-green-500 to-green-700", team: "Engineering", total: 12, onTrack: 7, atRisk: 3, overdue: 2, onTimeRate: 83, trend: "up", pendingDeliveries: 2, projects: ["Metro Rail Viaduct", "NH-44 Highway Bridge"] },
  { id: 2, name: "Priya R.", initials: "PR", gradient: "from-purple-500 to-purple-700", team: "Design", total: 8, onTrack: 5, atRisk: 2, overdue: 1, onTimeRate: 78, trend: "down", pendingDeliveries: 1, projects: ["Chennai Commercial Complex", "Industrial Complex"] },
  { id: 3, name: "Arjun M.", initials: "AM", gradient: "from-blue-500 to-blue-700", team: "Operations", total: 10, onTrack: 9, atRisk: 1, overdue: 0, onTimeRate: 92, trend: "up", pendingDeliveries: 0, projects: ["Water Treatment Plant", "Metro Rail Viaduct"] },
  { id: 4, name: "Sneha V.", initials: "SV", gradient: "from-orange-500 to-orange-700", team: "Security", total: 6, onTrack: 3, atRisk: 1, overdue: 2, onTimeRate: 65, trend: "down", pendingDeliveries: 3, projects: ["NH-44 Highway Bridge", "Industrial Complex"] },
];

const PROJECT_MATRIX = [
  { id: "mrv", project: "Metro Rail Viaduct", client: "Metro Corp", total: 11, onTrack: 8, atRisk: 2, overdue: 1, rate: 87, trend: "up" },
  { id: "ccc", project: "Chennai Commercial Complex", client: "Acme Corp", total: 7, onTrack: 5, atRisk: 1, overdue: 1, rate: 78, trend: "down" },
  { id: "nh44", project: "NH-44 Highway Bridge", client: "Global Systems", total: 9, onTrack: 5, atRisk: 2, overdue: 2, rate: 72, trend: "down" },
  { id: "wtp", project: "Water Treatment Plant", client: "BuildRight Ltd", total: 8, onTrack: 7, atRisk: 1, overdue: 0, rate: 94, trend: "up" },
  { id: "ic", project: "Industrial Complex", client: "TechStart Inc", total: 5, onTrack: 2, atRisk: 2, overdue: 1, rate: 71, trend: "down" },
];

const PENDING_REVIEWS = [
  { id: 1, title: "Q1 Vendor Onboarding", lead: "Bushan K.", project: "Water Treatment Plant", submittedAt: "Mar 9, 2026", status: "pending" },
  { id: 2, title: "UI Wireframes v2", lead: "Priya R.", project: "Chennai Commercial Complex", submittedAt: "Mar 8, 2026", status: "pending" },
  { id: 3, title: "Network Audit Phase 1", lead: "Sneha V.", project: "NH-44 Highway Bridge", submittedAt: "Mar 7, 2026", status: "approved" },
];

const SYSTEM_HEALTH = [
  { label: "AI Engine", status: "Operational", color: "text-green-400", dot: "bg-green-400", icon: Cpu },
  { label: "Email Parser", status: "Operational", color: "text-green-400", dot: "bg-green-400", icon: Globe },
  { label: "Database", status: "Operational", color: "text-green-400", dot: "bg-green-400", icon: Server },
  { label: "Notification Engine", status: "Degraded", color: "text-yellow-400", dot: "bg-yellow-400 animate-pulse", icon: Activity },
];

const STATUS_CONFIG = {
  "on-track": { label: "On Track", color: "text-green-700", bg: "bg-green-100", dot: "bg-green-500", border: "border-green-200" },
  "at-risk": { label: "At Risk", color: "text-yellow-700", bg: "bg-yellow-100", dot: "bg-yellow-500 animate-pulse", border: "border-yellow-200" },
  overdue: { label: "Overdue", color: "text-red-700", bg: "bg-red-100", dot: "bg-red-500 animate-pulse", border: "border-red-200" },
  delivered: { label: "Delivered", color: "text-emerald-700", bg: "bg-emerald-100", dot: "bg-emerald-400", border: "border-emerald-200" },
};

// ─── Sub-Components ──────────────────────────────────────────────────────────

function StatCard({ gradient, shadow, icon: Icon, value, label, delta, bg, iconColor, barColor, pct, pctColor }) {
  if (gradient) {
    return (
      <div className={`relative overflow-hidden bg-gradient-to-br ${gradient} rounded-2xl p-5 text-white shadow-xl ${shadow}`}>
        <div className="absolute top-0 right-0 w-28 h-28 bg-white/10 rounded-full -mr-14 -mt-14" />
        <div className="relative z-10">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center mb-3">
            <Icon className="w-5 h-5" />
          </div>
          <div className="text-3xl font-bold mb-0.5">{value}</div>
          <div className="text-white/70 text-xs font-medium">{label}</div>
          {delta && <div className="text-white/60 text-[11px] mt-1">{delta}</div>}
        </div>
      </div>
    );
  }
  return (
    <div className="bg-white border border-gray-200/50 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-center justify-between mb-3">
        <div className={`w-9 h-9 ${bg} rounded-xl flex items-center justify-center`}>
          <Icon className={`w-[18px] h-[18px] ${iconColor}`} />
        </div>
        <span className={`text-sm font-bold ${pctColor}`}>{pct}</span>
      </div>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-gray-500 mt-0.5">{label}</div>
      <div className="mt-2 h-1 bg-gray-100 rounded-full">
        <div className={`h-full ${barColor} rounded-full`} style={{ width: pct }} />
      </div>
    </div>
  );
}

function TaskRow({ task }) {
  const s = STATUS_CONFIG[task.status];
  return (
    <div className={`p-5 hover:bg-green-50/40 transition-all group border-l-2 ${s.border}`}>
      <div className="flex items-start gap-4">
        <div className={`w-2 h-2 mt-2 ${s.dot} rounded-full flex-shrink-0`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <span className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${s.color} ${s.bg}`}>
                  {s.label}
                </span>
                <span className="text-[11px] text-gray-400">·</span>
                <span className="text-[11px] font-medium text-gray-500">{task.client}</span>
                <span className="flex items-center gap-1 text-[11px] font-medium text-green-700 bg-green-50 border border-green-100 px-2 py-0.5 rounded-full">
                  <Layers className="w-2.5 h-2.5" />
                  {task.project}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 mb-1.5 group-hover:text-green-700 transition-colors truncate">
                {task.title}
              </h3>
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3 h-3" />
                  {task.dueDate}
                </span>
                <span className="flex items-center gap-1.5">
                  <User className="w-3 h-3" />
                  {task.assignedTo}
                </span>
                {task.status === "overdue" && (
                  <span className="text-red-600 font-semibold">{Math.abs(task.daysLeft)}d overdue</span>
                )}
                {task.status === "at-risk" && (
                  <span className="text-yellow-600 font-semibold">{task.daysLeft}d left</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {task.status === "overdue" && (
                <span className="flex items-center gap-1 px-2.5 py-1 bg-red-500 text-white text-[11px] font-semibold rounded-xl">
                  Update
                </span>
              )}
              <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-green-700 group-hover:translate-x-0.5 transition-all" />
            </div>
          </div>
          {task.status !== "delivered" && (
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] text-gray-400">Progress</span>
                <span className={`text-[11px] font-bold ${task.status === "on-track" ? "text-green-600" :
                    task.status === "at-risk" ? "text-yellow-600" : "text-red-600"
                  }`}>{task.progress}%</span>
              </div>
              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${task.status === "on-track" ? "bg-gradient-to-r from-green-500 to-green-400" :
                      task.status === "at-risk" ? "bg-gradient-to-r from-yellow-500 to-yellow-400" :
                        "bg-gradient-to-r from-red-500 to-red-400"
                    }`}
                  style={{ width: `${task.progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Role Views ──────────────────────────────────────────────────────────────

function ManagerView() {
  const overdueCount = MY_TASKS.filter(t => t.status === "overdue").length;
  return (
    <div className="space-y-4">
      {overdueCount > 0 && (
        <div className="flex items-start gap-4 p-5 bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200/60 rounded-2xl shadow-sm">
          <div className="w-11 h-11 bg-orange-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-orange-500/30">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-slate-900 mb-0.5">{overdueCount} commitments are overdue</h3>
            <p className="text-sm text-gray-600">Update your delivery status or raise an escalation before end of day.</p>
          </div>
          <Link
            href="/team-lead/review-queue"
            className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl shadow-md transition-all"
          >
            Act Now <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Quick links */}
      <div className="grid grid-cols-3 gap-3">
        <Link href="/team-lead/review-queue" className="flex items-center gap-3 p-4 bg-white border border-gray-200/50 rounded-2xl shadow-sm hover:shadow-md hover:border-gray-300 transition-all group">
          <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
            <PackageCheck className="w-5 h-5 text-green-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-900">Review Queue</p>
            <p className="text-xs text-gray-500">3 pending</p>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
        <Link href="/team-lead/notifications" className="flex items-center gap-3 p-4 bg-white border border-gray-200/50 rounded-2xl shadow-sm hover:shadow-md hover:border-gray-300 transition-all group">
          <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
            <Bell className="w-5 h-5 text-green-700" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-900">Notifications</p>
            <p className="text-xs text-gray-500">3 unread</p>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
        <Link href="/team-lead/calendar" className="flex items-center gap-3 p-4 bg-white border border-gray-200/50 rounded-2xl shadow-sm hover:shadow-md hover:border-gray-300 transition-all group">
          <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
            <Calendar className="w-5 h-5 text-green-700" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-900">Calendar</p>
            <p className="text-xs text-gray-500">5 deadlines</p>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </div>
  );
}

function GroupHeadView() {
  const totalCommitments = TEAM_LEADS.reduce((s, t) => s + t.total, 0);
  const totalOverdue = TEAM_LEADS.reduce((s, t) => s + t.overdue, 0);
  const avgOnTime = Math.round(TEAM_LEADS.reduce((s, t) => s + t.onTimeRate, 0) / TEAM_LEADS.length);

  return (
    <div className="space-y-4">
      {/* Overdue banner */}
      {totalOverdue > 0 && (
        <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-2xl shadow-sm">
          <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-red-500/30">
            <AlertCircle className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-red-800 text-sm">{totalOverdue} overdue commitments across your groups</p>
            <p className="text-xs text-red-700 mt-0.5">Review and either extend deadlines or re-assign.</p>
          </div>
          <Link href="/group-head/escalations" className="flex-shrink-0 px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-semibold rounded-xl transition-all">
            Handle
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Team Leads */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Team Leads Status</h3>
            <Link href="/group-head/team-leads" className="text-xs font-semibold text-green-700 hover:text-green-800 flex items-center gap-1">
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {TEAM_LEADS.map(tl => (
            <div
              key={tl.id}
              className="flex items-center gap-4 p-4 bg-white border border-gray-200/50 rounded-2xl shadow-sm hover:shadow-md hover:border-gray-300 transition-all group cursor-pointer"
            >
              <div className={`w-11 h-11 bg-gradient-to-br ${tl.gradient} rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg`}>
                <span className="text-xs font-bold text-white">{tl.initials}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{tl.name}</p>
                    <p className="text-xs text-gray-400">{tl.team}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {tl.trend === "up" ? <TrendingUp className="w-3.5 h-3.5 text-green-500" /> : <TrendingDown className="w-3.5 h-3.5 text-red-500" />}
                    <span className={`text-sm font-bold ${tl.onTimeRate >= 80 ? "text-green-600" : tl.onTimeRate >= 70 ? "text-yellow-600" : "text-red-600"}`}>{tl.onTimeRate}%</span>
                  </div>
                </div>
                <div className="flex gap-0.5 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-green-500 rounded-l-full" style={{ width: `${(tl.onTrack / tl.total) * 100}%` }} />
                  <div className="bg-yellow-500" style={{ width: `${(tl.atRisk / tl.total) * 100}%` }} />
                  <div className="bg-red-500 rounded-r-full" style={{ width: `${(tl.overdue / tl.total) * 100}%` }} />
                  <div className="bg-gray-200 flex-1 rounded-r-full" />
                </div>
                <div className="flex gap-4 mt-1">
                  {[
                    { v: tl.onTrack, c: "text-green-600", l: "On Track" },
                    { v: tl.atRisk, c: "text-yellow-600", l: "At Risk" },
                    { v: tl.overdue, c: tl.overdue > 0 ? "text-red-600" : "text-gray-400", l: "Overdue" },
                  ].map(s => (
                    <div key={s.l} className="text-center">
                      <span className={`text-xs font-bold ${s.c}`}>{s.v}</span>
                      <span className="text-[10px] text-gray-400 ml-1">{s.l}</span>
                    </div>
                  ))}
                </div>
              </div>
              {tl.pendingDeliveries > 0 && (
                <span className="text-[10px] font-bold px-2 py-1 bg-green-100 text-green-700 rounded-full flex-shrink-0">
                  {tl.pendingDeliveries} to review
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Right panel */}
        <div className="space-y-4">
          {/* Pending Reviews */}
          <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Pending Reviews</h3>
              <span className="text-xs font-bold px-2 py-0.5 bg-green-100 text-green-700 rounded-full">
                {PENDING_REVIEWS.filter(d => d.status === "pending").length}
              </span>
            </div>
            <div className="divide-y divide-gray-100">
              {PENDING_REVIEWS.map(d => (
                <Link key={d.id} href="/group-head/acknowledge" className="flex items-start gap-3 px-4 py-3.5 hover:bg-green-50/40 transition-all">
                  <div className={`w-2 h-2 mt-1.5 rounded-full flex-shrink-0 ${d.status === "pending" ? "bg-green-500 animate-pulse" : "bg-green-400"}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{d.title}</p>
                    <p className="text-[11px] text-gray-400">{d.lead} · {d.submittedAt}</p>
                    <p className="text-[10px] text-green-600 mt-0.5 flex items-center gap-1">
                      <Layers className="w-2.5 h-2.5" />{d.project}
                    </p>
                  </div>
                  {d.status === "pending" && (
                    <span className="text-[10px] font-semibold text-green-700 bg-green-50 border border-green-100 px-1.5 py-0.5 rounded flex-shrink-0">Review</span>
                  )}
                </Link>
              ))}
            </div>
          </div>

          {/* On-time rate card */}
          {/* <div className="relative overflow-hidden bg-gradient-to-br from-green-950 via-green-900 to-green-950 rounded-2xl p-5 shadow-xl">
            <div className="absolute top-0 right-0 w-36 h-36 bg-green-500/20 rounded-full blur-3xl -mr-18 -mt-18" />
            <div className="relative z-10">
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center mb-3 shadow-lg">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <p className="text-xs text-gray-400 mb-0.5">Group On-Time Rate</p>
              <p className="text-4xl font-bold text-white mb-1">{avgOnTime}%</p>
              <p className="text-xs text-green-400 flex items-center gap-1 mb-4">
                <ArrowUpRight className="w-3.5 h-3.5" /> +4% vs last month
              </p>
              <Link href="/group-head/analytics" className="flex items-center justify-center gap-2 w-full py-2.5 bg-white hover:bg-gray-100 text-slate-900 text-xs font-semibold rounded-xl transition-all">
                Full Analytics <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div> */}
        </div>
      </div>
    </div>
  );
}

function AdminView() {
  const [matrixView, setMatrixView] = useState("team");
  const total = TEAM_LEADS.reduce((s, g) => s + g.total, 0);
  const onTrack = TEAM_LEADS.reduce((s, g) => s + g.onTrack, 0);
  const atRisk = TEAM_LEADS.reduce((s, g) => s + g.atRisk, 0);
  const overdue = TEAM_LEADS.reduce((s, g) => s + g.overdue, 0);
  const avgRate = Math.round(TEAM_LEADS.reduce((s, g) => s + g.onTimeRate, 0) / TEAM_LEADS.length);

  return (
    <div className="space-y-4">
      {/* Org KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative overflow-hidden bg-gradient-to-br from-green-800 to-green-950 rounded-2xl p-5 text-white shadow-xl">
          <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -mr-12 -mt-12" />
          <div className="relative z-10">
            <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center mb-3">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div className="text-3xl font-bold mb-0.5">{avgRate}%</div>
            <div className="text-slate-400 text-xs">Avg On-Time Rate</div>
            <div className="flex items-center gap-1 mt-1 text-green-400 text-xs font-semibold">
              <TrendingUp className="w-3 h-3" /> +4% this month
            </div>
          </div>
        </div>
        {[
          { label: "Total", value: total, icon: ListChecks, color: "text-green-700", bg: "bg-green-50", bar: "bg-green-300", pct: "100%" },
          { label: "On Track", value: onTrack, icon: CheckCircle2, color: "text-green-600", bg: "bg-green-100", bar: "bg-green-500", pct: `${Math.round(onTrack / total * 100)}%` },
          { label: "At Risk", value: atRisk, icon: Clock, color: "text-yellow-600", bg: "bg-yellow-100", bar: "bg-yellow-500", pct: `${Math.round(atRisk / total * 100)}%` },
          { label: "Overdue", value: overdue, icon: AlertCircle, color: "text-red-600", bg: "bg-red-100", bar: "bg-red-500", pct: `${Math.round(overdue / total * 100)}%` },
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Performance Matrix */}
        <div className="lg:col-span-2 bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h3 className="text-sm font-bold text-slate-900">Performance Matrix</h3>
              <div className="flex items-center bg-gray-100 rounded-xl p-0.5">
                {[["team", Users, "Teams"], ["project", Layers, "Projects"]].map(([v, Icon, label]) => (
                  <button
                    key={v}
                    onClick={() => setMatrixView(v)}
                    className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all ${matrixView === v ? "bg-white text-slate-900 shadow-sm" : "text-gray-500 hover:text-slate-700"}`}
                  >
                    <Icon className="w-3 h-3" />{label}
                  </button>
                ))}
              </div>
            </div>
            <Link href="/admin/reports" className="text-xs font-semibold text-green-700 hover:text-green-800 flex items-center gap-1">
              Full Report <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-gray-100">
            {matrixView === "team"
              ? TEAM_LEADS.map(g => (
                <div key={g.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-green-50/40 transition-all">
                  <div className={`w-8 h-8 bg-gradient-to-br ${g.gradient} rounded-lg flex items-center justify-center flex-shrink-0`}>
                    <span className="text-[10px] font-bold text-white">{g.initials}</span>
                  </div>
                  <div className="w-28 flex-shrink-0">
                    <p className="text-xs font-bold text-slate-900">{g.name}</p>
                    <p className="text-[11px] text-gray-400">{g.team}</p>
                  </div>
                  <div className="flex-1 grid grid-cols-4 gap-2 text-center">
                    {[
                      { v: g.total, l: "Total", c: "text-slate-600" },
                      { v: g.onTrack, l: "On Track", c: "text-green-600" },
                      { v: g.atRisk, l: "At Risk", c: "text-yellow-600" },
                      { v: g.overdue, l: "Overdue", c: g.overdue > 0 ? "text-red-600" : "text-gray-400" },
                    ].map(s => (
                      <div key={s.l}>
                        <div className={`text-sm font-bold ${s.c}`}>{s.v}</div>
                        <div className="text-[10px] text-gray-400">{s.l}</div>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0 w-20">
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${g.onTimeRate >= 85 ? "bg-green-500" : g.onTimeRate >= 75 ? "bg-yellow-500" : "bg-red-500"}`} style={{ width: `${g.onTimeRate}%` }} />
                    </div>
                    <div className="flex items-center gap-0.5">
                      {g.trend === "up" ? <TrendingUp className="w-3 h-3 text-green-500" /> : <TrendingDown className="w-3 h-3 text-red-500" />}
                      <span className={`text-xs font-bold ${g.onTimeRate >= 85 ? "text-green-600" : g.onTimeRate >= 75 ? "text-yellow-600" : "text-red-600"}`}>{g.onTimeRate}%</span>
                    </div>
                  </div>
                </div>
              ))
              : PROJECT_MATRIX.map(p => (
                <div key={p.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-green-50/40 transition-all">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Layers className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="w-32 flex-shrink-0 min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{p.project}</p>
                    <p className="text-[11px] text-gray-400 truncate">{p.client}</p>
                  </div>
                  <div className="flex-1 grid grid-cols-4 gap-2 text-center">
                    {[
                      { v: p.total, l: "Total", c: "text-slate-600" },
                      { v: p.onTrack, l: "On Track", c: "text-green-600" },
                      { v: p.atRisk, l: "At Risk", c: "text-yellow-600" },
                      { v: p.overdue, l: "Overdue", c: p.overdue > 0 ? "text-red-600" : "text-gray-400" },
                    ].map(s => (
                      <div key={s.l}>
                        <div className={`text-sm font-bold ${s.c}`}>{s.v}</div>
                        <div className="text-[10px] text-gray-400">{s.l}</div>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0 w-20">
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${p.rate >= 85 ? "bg-green-500" : p.rate >= 75 ? "bg-yellow-500" : "bg-red-500"}`} style={{ width: `${p.rate}%` }} />
                    </div>
                    <div className="flex items-center gap-0.5">
                      {p.trend === "up" ? <TrendingUp className="w-3 h-3 text-green-500" /> : <TrendingDown className="w-3 h-3 text-red-500" />}
                      <span className={`text-xs font-bold ${p.rate >= 85 ? "text-green-600" : p.rate >= 75 ? "text-yellow-600" : "text-red-600"}`}>{p.rate}%</span>
                    </div>
                  </div>
                </div>
              ))
            }
          </div>
        </div>

        {/* Right: System Health + Quick Actions */}
        <div className="space-y-4">
          <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">System Health</h3>
              <Link href="/admin/settings" className="text-xs text-gray-400 hover:text-slate-700">Settings →</Link>
            </div>
            <div className="divide-y divide-gray-100">
              {SYSTEM_HEALTH.map(s => (
                <div key={s.label} className="flex items-center gap-3 px-5 py-3">
                  <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <s.icon className="w-4 h-4 text-green-600" />
                  </div>
                  <p className="text-xs font-semibold text-slate-900 flex-1">{s.label}</p>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full ${s.dot}`} />
                    <span className={`text-xs font-medium ${s.color}`}>{s.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-950 via-green-900 to-green-950 rounded-2xl p-5 shadow-xl">
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-700 rounded-xl flex items-center justify-center mb-3 shadow-lg">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-sm font-bold text-white mb-3">Quick Actions</h3>
            <div className="space-y-2">
              {[
                { label: "Invite New User", href: "/admin/users" },
                { label: "Adjust AI Thresholds", href: "/admin/ai-config" },
                { label: "View Audit Trail", href: "/admin/compliance" },
                { label: "Reports", href: "/admin/reports" },
              ].map(a => (
                <Link
                  key={a.label}
                  href={a.href}
                  className="flex items-center justify-between px-3 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-medium rounded-xl transition-all border border-white/10"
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

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function HomePage() {
  const [role, setRole] = useState("manager");
  const [taskGroupBy, setTaskGroupBy] = useState("status");
  const [statusFilter, setStatusFilter] = useState("All");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentRole = ROLES.find(r => r.id === role);

  const filteredTasks = statusFilter === "All"
    ? MY_TASKS
    : MY_TASKS.filter(t => STATUS_CONFIG[t.status]?.label === statusFilter);

  const projectGroups = {};
  filteredTasks.forEach(t => {
    if (!projectGroups[t.project]) projectGroups[t.project] = [];
    projectGroups[t.project].push(t);
  });

  const totalTasks = MY_TASKS.length;
  const onTrackTasks = MY_TASKS.filter(t => t.status === "on-track").length;
  const atRiskTasks = MY_TASKS.filter(t => t.status === "at-risk").length;
  const overdueTasks = MY_TASKS.filter(t => t.status === "overdue").length;

  const greetings = { manager: "Good morning, Bushan", "group-head": "Good morning, Ravi", admin: "Welcome back, Admin" };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50/20 to-emerald-50/10">

      {/* ── Navbar ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 px-4 pt-3 pb-3 bg-white/80 backdrop-blur-xl border-b border-gray-100/80 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">

          {/* Logo */}
          <Link href="/" className="flex items-center flex-shrink-0">
            <StrudTrackLogo variant="dark" size="lg" />
          </Link>

          {/* Role switcher — centre */}
          <div className="hidden sm:flex items-center bg-gray-100/80 rounded-2xl p-1 gap-0.5">
            {ROLES.map(r => (
              <button
                key={r.id}
                onClick={() => setRole(r.id)}
                className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${role === r.id
                    ? `bg-gradient-to-r ${r.gradient} text-white shadow-lg ${r.shadow}`
                    : "text-gray-500 hover:text-slate-800 hover:bg-white/70"
                  }`}
              >
                {r.label}
                <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${role === r.id ? "bg-white/20 text-white" : "bg-gray-200 text-gray-500"
                  }`}>
                  {r.sublabel}
                </span>
              </button>
            ))}
          </div>

          {/* Right */}
          <div className="flex items-center gap-3">

            <div className={`w-9 h-9 bg-gradient-to-br ${currentRole?.gradient} rounded-xl flex items-center justify-center shadow-md`}>
              <User className="w-4 h-4 text-white" />
            </div>
            <Link href="/login" className="hidden sm:flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-500 transition-colors">
              <LogOut className="w-3.5 h-3.5" />
            </Link>
            {/* Mobile menu button */}
            <button className="sm:hidden p-2 rounded-lg hover:bg-gray-100" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X className="w-5 h-5 text-slate-600" /> : <Menu className="w-5 h-5 text-slate-600" />}
            </button>
          </div>
        </div>

        {/* Mobile role switcher */}
        {mobileMenuOpen && (
          <div className="sm:hidden mt-3 flex flex-col gap-1.5 pb-1">
            {ROLES.map(r => (
              <button
                key={r.id}
                onClick={() => { setRole(r.id); setMobileMenuOpen(false); }}
                className={`flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${role === r.id
                    ? `bg-gradient-to-r ${r.gradient} text-white shadow-lg`
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
              >
                {r.label}
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${role === r.id ? "bg-white/20 text-white" : "bg-gray-200 text-gray-500"}`}>
                  {r.sublabel}
                </span>
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-8">

        {/* ── Welcome + Stats ────────────────────────────────────────── */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-xs font-semibold text-green-600 uppercase tracking-wider">Live Dashboard</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{greetings[role]}</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                {currentRole?.label} · {currentRole?.sublabel} · {new Date().toLocaleDateString("en-US", { dateStyle: "long" })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {role === "manager" && (
                <>
                  <Link href="/team-lead/calendar" className="flex items-center gap-2 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition-all">
                    <Calendar className="w-3.5 h-3.5" /> Calendar
                  </Link>
                  <Link href="/team-lead/review-queue" className="flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-green-700 to-green-600 hover:from-green-600 hover:to-green-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-green-900/20 transition-all">
                    <Zap className="w-3.5 h-3.5" /> Review Queue
                  </Link>
                </>
              )}
              {role === "group-head" && (
                <>
                  <Link href="/group-head/escalations" className="flex items-center gap-2 px-3.5 py-2 bg-orange-50 border border-orange-200 rounded-xl text-xs font-semibold text-orange-700 hover:bg-orange-100 transition-all shadow-sm">
                    <AlertCircle className="w-3.5 h-3.5" /> Escalations
                    <span className="bg-orange-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">2</span>
                  </Link>
                  <Link href="/group-head/analytics" className="flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-green-700 to-green-600 hover:from-green-600 hover:to-green-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-green-900/20 transition-all">
                    <BarChart3 className="w-3.5 h-3.5" /> Analytics
                  </Link>
                </>
              )}
              {role === "admin" && (
                <>
                  <Link href="/admin/users" className="flex items-center gap-2 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition-all">
                    <Users className="w-3.5 h-3.5" /> Manage Users
                  </Link>
                  <Link href="/admin/compliance" className="flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-green-800 to-green-950 hover:from-green-700 hover:to-green-900 text-white text-xs font-semibold rounded-xl shadow-lg transition-all">
                    <Shield className="w-3.5 h-3.5" /> Compliance
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              gradient={currentRole?.gradient}
              shadow={currentRole?.shadow}
              icon={ListChecks}
              value={totalTasks}
              label="Total Commitments"
              delta="+2 this week"
            />
            <StatCard icon={CheckCircle2} value={onTrackTasks} label="On Track" pct={`${Math.round(onTrackTasks / totalTasks * 100)}%`} iconColor="text-green-600" bg="bg-green-100" barColor="bg-green-500" pctColor="text-green-600" />
            <StatCard icon={Clock} value={atRiskTasks} label="At Risk" pct={`${Math.round(atRiskTasks / totalTasks * 100)}%`} iconColor="text-yellow-600" bg="bg-yellow-100" barColor="bg-yellow-500" pctColor="text-yellow-600" />
            <StatCard icon={AlertCircle} value={overdueTasks} label="Overdue" pct={`${Math.round(overdueTasks / totalTasks * 100)}%`} iconColor="text-red-600" bg="bg-red-100" barColor="bg-red-500" pctColor="text-red-600" />
          </div>
        </section>

        {/* ── Role-Specific Section ───────────────────────────────────── */}
        <section>
          <div className="flex items-center gap-2 mb-5">
            <div className={`w-1 h-5 bg-gradient-to-b ${currentRole?.gradient} rounded-full`} />
            <h2 className="text-base font-bold text-slate-900">
              {role === "manager" && "My Workspace"}
              {role === "group-head" && "Group Overview"}
              {role === "admin" && "Command Center"}
            </h2>
          </div>
          {role === "manager" && <ManagerView />}
          {role === "group-head" && <GroupHeadView />}
          {role === "admin" && <AdminView />}
        </section>

        {/* ── Individual Tasks Section ─────────────────────────────────── */}
        <section>
          <div className="flex items-center gap-2 mb-5">
            <div className="w-1 h-5 bg-gradient-to-b from-green-500 to-green-700 rounded-full" />
            <h2 className="text-base font-bold text-slate-900">My Tasks</h2>
            <span className="text-xs font-semibold text-green-700 bg-green-50 border border-green-100 px-2.5 py-0.5 rounded-full">{MY_TASKS.length} total</span>
          </div>

          <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
            {/* Toolbar */}
            <div className="px-5 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
              {/* Group by toggle */}
              <div className="flex items-center bg-gray-100 rounded-xl p-1">
                {[["status", Users, "By Status"], ["project", Layers, "By Project"]].map(([v, Icon, label]) => (
                  <button
                    key={v}
                    onClick={() => setTaskGroupBy(v)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${taskGroupBy === v ? "bg-white text-slate-900 shadow-sm" : "text-gray-500 hover:text-slate-700"}`}
                  >
                    <Icon className="w-3 h-3" />{label}
                  </button>
                ))}
              </div>

              {/* Status filters */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {["All", "On Track", "At Risk", "Overdue", "Delivered"].map(f => (
                  <button
                    key={f}
                    onClick={() => setStatusFilter(f)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all ${statusFilter === f ? "bg-green-800 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {taskGroupBy === "status" ? (
              <div className="divide-y divide-gray-100">
                {filteredTasks.length === 0 ? (
                  <div className="py-12 text-center">
                    <CheckCircle2 className="w-10 h-10 text-green-300 mx-auto mb-3" />
                    <p className="text-sm text-gray-500">No tasks match this filter</p>
                  </div>
                ) : (
                  filteredTasks.map(t => <TaskRow key={t.id} task={t} />)
                )}
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {Object.entries(projectGroups).map(([projectName, items]) => {
                  const proj = PROJECTS.find(p => p.name === projectName);
                  return (
                    <div key={projectName}>
                      <div className="flex items-center gap-3 px-5 py-3.5 bg-gradient-to-r from-green-50/70 to-transparent border-b border-green-100/60">
                        <div className="w-8 h-8 bg-gradient-to-br from-green-600 to-green-700 rounded-lg flex items-center justify-center flex-shrink-0 shadow">
                          <Layers className="w-4 h-4 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-900">{projectName}</p>
                          <p className="text-xs text-gray-500">{proj?.client} · {items.length} commitment{items.length !== 1 ? "s" : ""}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {["on-track", "at-risk", "overdue"].map(st => {
                            const count = items.filter(i => i.status === st).length;
                            if (!count) return null;
                            const sc = STATUS_CONFIG[st];
                            return (
                              <span key={st} className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${sc.color} ${sc.bg}`}>
                                {count} {sc.label}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                      <div className="divide-y divide-gray-50">
                        {items.map(t => <TaskRow key={t.id} task={t} />)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* ── Project-Wise Overview ───────────────────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-1 h-5 bg-gradient-to-b from-green-500 to-green-700 rounded-full" />
              <h2 className="text-base font-bold text-slate-900">Project Overview</h2>
            </div>
            <Link href="/group-head/analytics" className="text-xs font-semibold text-green-700 hover:text-green-800 flex items-center gap-1">
              Full Analytics <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PROJECT_MATRIX.map(p => (
              <div
                key={p.id}
                className="bg-white border border-gray-200/50 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-gray-300 transition-all group cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-600 to-green-700 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                      <Layers className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{p.project}</p>
                      <p className="text-xs text-gray-400">{p.client}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {p.trend === "up" ? <TrendingUp className="w-3.5 h-3.5 text-green-500" /> : <TrendingDown className="w-3.5 h-3.5 text-red-500" />}
                    <span className={`text-sm font-bold ${p.rate >= 85 ? "text-green-600" : p.rate >= 75 ? "text-yellow-600" : "text-red-600"}`}>{p.rate}%</span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 mb-3 text-center">
                  {[
                    { l: "Total", v: p.total, c: "text-slate-600" },
                    { l: "On Track", v: p.onTrack, c: "text-green-600" },
                    { l: "At Risk", v: p.atRisk, c: "text-yellow-600" },
                    { l: "Overdue", v: p.overdue, c: p.overdue > 0 ? "text-red-600" : "text-gray-400" },
                  ].map(s => (
                    <div key={s.l}>
                      <div className={`text-base font-bold ${s.c}`}>{s.v}</div>
                      <div className="text-[10px] text-gray-400">{s.l}</div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-0.5 h-2 rounded-full overflow-hidden">
                  <div className="bg-green-500 rounded-l-full" style={{ width: `${(p.onTrack / p.total) * 100}%` }} />
                  <div className="bg-yellow-500" style={{ width: `${(p.atRisk / p.total) * 100}%` }} />
                  {p.overdue > 0 && <div className="bg-red-500 rounded-r-full" style={{ width: `${(p.overdue / p.total) * 100}%` }} />}
                  <div className="bg-gray-100 flex-1 rounded-r-full" />
                </div>

                <div className="flex items-center gap-1.5 mt-2">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-[10px] text-gray-400">On Track</span>
                  <div className="w-2 h-2 rounded-full bg-yellow-500 ml-1.5" />
                  <span className="text-[10px] text-gray-400">At Risk</span>
                  {p.overdue > 0 && <>
                    <div className="w-2 h-2 rounded-full bg-red-500 ml-1.5" />
                    <span className="text-[10px] text-gray-400">Overdue</span>
                  </>}
                </div>
              </div>
            ))}
          </div>
        </section>

      </main>

      {/* ── Footer ────────────────────────────────────────────────────── */}
      <footer className="mt-10 border-t border-gray-100 bg-white py-5">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <StrudTrackLogo variant="dark" size="sm" />
            <span className="text-xs text-gray-400">AI-Powered Task Tracking System</span>
          </div>
          <span className="text-xs text-gray-400">
            Developed by{" "}
            <a href="https://pioneverse.com" target="_blank" rel="noopener noreferrer" className="underline hover:text-slate-600">
              Pioneverse Technologies
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}
