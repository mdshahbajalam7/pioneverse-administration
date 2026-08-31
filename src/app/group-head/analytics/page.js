"use client";

import { useState, useEffect, useCallback } from "react";
import {
  TrendingUp, BarChart3, CheckCircle2, AlertCircle,
  Users, Layers, RefreshCw,
} from "lucide-react";
import { dashboardService } from "../../../services/dashboardService";

function initials(name = "") {
  return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
}

const GRADIENTS = [
  "from-green-500 to-green-700", "from-blue-500 to-blue-700",
  "from-purple-500 to-purple-700", "from-orange-500 to-orange-700",
  "from-teal-500 to-teal-700", "from-rose-500 to-rose-700",
];

function RateBar({ value, max = 100 }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${value >= 80 ? "bg-green-500" : value >= 60 ? "bg-yellow-500" : "bg-red-500"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`text-xs font-bold w-9 text-right ${value >= 80 ? "text-green-600" : value >= 60 ? "text-yellow-600" : "text-red-600"}`}>
        {value ?? "—"}%
      </span>
    </div>
  );
}

export default function AnalyticsPage() {
  const [summary,   setSummary]   = useState(null);
  const [byTeam,    setByTeam]    = useState([]);
  const [byProject, setByProject] = useState([]);
  const [loading,   setLoading]   = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, t, p] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getByTeam(),
        dashboardService.getByClient(),
      ]);
      setSummary(s.data);
      setByTeam(t.data || []);
      setByProject(p.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const total    = summary?.total                  ?? 0;
  const completed = summary?.byStatus?.completed   ?? 0;
  const overdue  = summary?.byStatus?.overdue      ?? 0;
  const onTimeRate = summary?.onTimeDeliveryRate    ?? null;

  const kpis = [
    {
      label: "On-Time Rate",      value: onTimeRate != null ? `${onTimeRate}%` : "—",
      icon: TrendingUp,   color: "text-green-600",  bg: "bg-green-100",
    },
    {
      label: "Total Tasks",        value: total,
      icon: CheckCircle2, color: "text-slate-600",  bg: "bg-slate-100",
    },
    {
      label: "Completed",          value: completed,
      icon: CheckCircle2, color: "text-blue-600",   bg: "bg-blue-100",
    },
    {
      label: "Overdue",            value: overdue,
      icon: AlertCircle,  color: "text-red-600",    bg: "bg-red-100",
    },
  ];

  const maxProjectTotal = Math.max(...byProject.map(p => p.total), 1);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">Team performance, project breakdown & on-time rates</p>
        </div>
        <button onClick={load} className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all">
          <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(k => (
          <div key={k.label} className="bg-white border border-gray-200/50 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-9 h-9 ${k.bg} rounded-xl flex items-center justify-center`}>
                <k.icon className={`w-[18px] h-[18px] ${k.color}`} />
              </div>
            </div>
            <div className="text-2xl font-bold text-slate-900">{loading ? "—" : k.value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Team Performance */}
        <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <Users className="w-4 h-4 text-gray-400" />
            <h2 className="text-sm font-bold text-slate-900">Team Performance</h2>
          </div>
          <div className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="px-5 py-4 animate-pulse flex items-center gap-3">
                  <div className="w-9 h-9 bg-gray-100 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <div className="h-2.5 bg-gray-100 rounded w-1/3" />
                    <div className="h-2 bg-gray-100 rounded w-full" />
                  </div>
                </div>
              ))
            ) : byTeam.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-gray-400">No team data</div>
            ) : (
              byTeam.map((row, idx) => {
                const name = row.user?.name || "Unassigned";
                const dept = row.user?.department || row.user?.role?.replace(/_/g, " ") || "";
                const rate = row.onTimeRate ?? 0;
                return (
                  <div key={row._id || idx} className="flex items-center gap-3 px-5 py-4">
                    <div className={`w-9 h-9 bg-gradient-to-br ${GRADIENTS[idx % GRADIENTS.length]} rounded-xl flex items-center justify-center flex-shrink-0 shadow text-white text-xs font-bold`}>
                      {initials(name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{name}</p>
                          {dept && <p className="text-[10px] text-gray-400">{dept}</p>}
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-gray-400">{row.total} tasks</p>
                          {row.overdue > 0 && (
                            <p className="text-[10px] text-red-600 font-semibold">{row.overdue} overdue</p>
                          )}
                        </div>
                      </div>
                      <RateBar value={rate} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Project Breakdown */}
        <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <Layers className="w-4 h-4 text-gray-400" />
            <h2 className="text-sm font-bold text-slate-900">Project Breakdown</h2>
          </div>
          <div className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="px-5 py-4 animate-pulse space-y-2">
                  <div className="h-2.5 bg-gray-100 rounded w-1/2" />
                  <div className="h-2 bg-gray-100 rounded w-full" />
                </div>
              ))
            ) : byProject.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-gray-400">No project data</div>
            ) : (
              byProject.map((row, idx) => {
                const completedPct = row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0;
                const overduePct   = row.total > 0 ? Math.round((row.overdue   / row.total) * 100) : 0;
                return (
                  <div key={row._id || idx} className="px-5 py-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-slate-900 truncate max-w-[60%]">{row._id || "Unnamed"}</p>
                      <div className="flex items-center gap-3 text-[10px] text-gray-500">
                        <span>{row.total} tasks</span>
                        <span className="text-green-600 font-semibold">{completedPct}% done</span>
                        {row.overdue > 0 && <span className="text-red-600 font-semibold">{overduePct}% overdue</span>}
                      </div>
                    </div>
                    {/* Stacked bar */}
                    <div className="flex h-2 rounded-full overflow-hidden bg-gray-100">
                      <div className="bg-green-500" style={{ width: `${completedPct}%` }} />
                      <div className="bg-blue-400" style={{ width: `${row.total > 0 ? Math.round((row.active / row.total) * 100) : 0}%` }} />
                      <div className="bg-red-400" style={{ width: `${overduePct}%` }} />
                    </div>
                    <div className="flex gap-3 mt-1.5">
                      <span className="text-[10px] text-gray-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" /> Completed</span>
                      <span className="text-[10px] text-gray-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block" /> Active</span>
                      <span className="text-[10px] text-gray-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-red-400 inline-block" /> Overdue</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
