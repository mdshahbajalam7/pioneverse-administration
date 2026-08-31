"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  CheckCircle2, AlertCircle, Calendar, ChevronRight,
  ChevronDown, ChevronUp, Users, Layers, RefreshCw,
} from "lucide-react";
import { dashboardService } from "../../../services/dashboardService";
import { taskService } from "../../../services/taskService";

function initials(name = "") {
  return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function isDue(iso) {
  return iso && new Date(iso) < new Date();
}

const GRADIENTS = [
  "from-green-500 to-green-700", "from-blue-500 to-blue-700",
  "from-purple-500 to-purple-700", "from-orange-500 to-orange-700",
  "from-teal-500 to-teal-700", "from-rose-500 to-rose-700",
];

const STATUS_STYLES = {
  pending_review: { label: "Pending Review", color: "text-yellow-700", bg: "bg-yellow-100", dot: "bg-yellow-500 animate-pulse" },
  approved:       { label: "To Do",          color: "text-blue-700",   bg: "bg-blue-100",   dot: "bg-blue-500"              },
  in_progress:    { label: "In Progress",    color: "text-indigo-700", bg: "bg-indigo-100", dot: "bg-indigo-500"            },
  completed:      { label: "Completed",      color: "text-green-700",  bg: "bg-green-100",  dot: "bg-green-500"             },
  rejected:       { label: "Rejected",       color: "text-red-700",    bg: "bg-red-100",    dot: "bg-red-500"               },
  irrelevant:     { label: "Irrelevant",     color: "text-slate-600",  bg: "bg-slate-100",  dot: "bg-slate-400"             },
};

function SkeletonCard() {
  return (
    <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm p-5 animate-pulse">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-gray-100 rounded-xl" />
        <div className="flex-1 space-y-2">
          <div className="h-3 bg-gray-100 rounded w-1/3" />
          <div className="h-2.5 bg-gray-100 rounded w-1/4" />
        </div>
      </div>
    </div>
  );
}

function TeamCard({ row, idx }) {
  const [expanded, setExpanded] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  const name = row.user?.name || "Unassigned";
  const dept = row.user?.department || row.user?.role?.replace(/_/g, " ") || "";
  const rate = row.onTimeRate;

  async function loadTasks() {
    if (tasks.length > 0) return; // already loaded
    setLoadingTasks(true);
    try {
      const resp = await taskService.getTasks({ assignedUser: row._id, limit: 50, scope: "all" });
      setTasks(resp.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingTasks(false);
    }
  }

  function toggle() {
    if (!expanded) loadTasks();
    setExpanded(v => !v);
  }

  return (
    <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
      <button
        onClick={toggle}
        className="w-full flex items-center gap-4 p-5 hover:bg-slate-50/60 transition-all text-left"
      >
        <div className={`w-12 h-12 bg-gradient-to-br ${GRADIENTS[idx % GRADIENTS.length]} rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg`}>
          <span className="text-sm font-bold text-white">{initials(name)}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-sm font-bold text-slate-900">{name}</p>
            {dept && <span className="text-xs text-gray-400">· {dept}</span>}
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs text-gray-500" title="Roster statistic — excludes irrelevant tasks older than the reporting window">{row.total} tasks counted</span>
            {row.overdue > 0 && (
              <span className="text-[10px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full">{row.overdue} overdue</span>
            )}
            {rate != null && (
              <span className={`text-xs font-bold ${rate >= 80 ? "text-green-600" : rate >= 60 ? "text-yellow-600" : "text-red-600"}`}>
                {rate}% on-time
              </span>
            )}
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-gray-400 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />}
      </button>

      {expanded && (
        <div className="border-t border-gray-100">
          {loadingTasks ? (
            <div className="px-5 py-6 flex items-center gap-2 text-xs text-gray-400">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Loading tasks…
            </div>
          ) : tasks.length === 0 ? (
            <div className="px-5 py-6 text-xs text-gray-400">No tasks found.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {tasks.map(t => {
                const s   = STATUS_STYLES[t.status] || STATUS_STYLES.pending_review;
                const due = isDue(t.dueDate) && !["completed", "rejected", "irrelevant"].includes(t.status);
                return (
                  <div key={t._id} className="flex items-start gap-4 px-5 py-4 hover:bg-slate-50/40 transition-all">
                    <div className={`w-2 h-2 mt-1.5 rounded-full flex-shrink-0 ${s.dot}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${s.color} ${s.bg}`}>{s.label}</span>
                        {t.projectName && (
                          <span className="flex items-center gap-1 text-[10px] font-medium text-green-700 bg-green-50 border border-green-100 px-1.5 py-0.5 rounded-full">
                            <Layers className="w-2.5 h-2.5" />{t.projectName}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{t.title}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Calendar className="w-3 h-3 text-gray-400" />
                        <span className={`text-xs ${due ? "text-red-600 font-semibold" : "text-gray-400"}`}>
                          {due ? "⚠ Overdue · " : ""}{formatDate(t.dueDate)}
                        </span>
                      </div>
                    </div>
                    {due && (
                      <Link
                        href="/group-head/escalations"
                        className="flex-shrink-0 text-xs font-semibold text-white bg-red-500 hover:bg-red-600 px-3 py-1.5 rounded-xl transition-all"
                      >
                        Escalate
                      </Link>
                    )}
                    <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 mt-0.5" />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ProjectCard({ row }) {
  const [expanded, setExpanded] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  async function loadTasks() {
    if (tasks.length > 0) return;
    setLoadingTasks(true);
    try {
      const resp = await taskService.getTasks({ projectName: row._id, limit: 50, scope: "all" });
      setTasks(resp.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingTasks(false);
    }
  }

  function toggle() {
    if (!expanded) loadTasks();
    setExpanded(v => !v);
  }

  return (
    <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
      <button
        onClick={toggle}
        className="w-full flex items-center gap-4 p-5 hover:bg-slate-50/60 transition-all text-left"
      >
        <div className="w-12 h-12 bg-gradient-to-br from-green-600 to-green-700 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg">
          <Layers className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-slate-900 mb-1">{row._id || "Unnamed Project"}</p>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs text-gray-500" title="Roster statistic — excludes irrelevant tasks older than the reporting window">{row.total} tasks counted</span>
            {row.overdue > 0 && <span className="text-[10px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full">{row.overdue} overdue</span>}
            <span className="text-[10px] text-green-700 bg-green-100 px-2 py-0.5 rounded-full font-semibold">{row.completed} completed</span>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-gray-400 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />}
      </button>

      {expanded && (
        <div className="border-t border-gray-100">
          {loadingTasks ? (
            <div className="px-5 py-6 flex items-center gap-2 text-xs text-gray-400">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Loading tasks…
            </div>
          ) : tasks.length === 0 ? (
            <div className="px-5 py-6 text-xs text-gray-400">No tasks found.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {tasks.map(t => {
                const s   = STATUS_STYLES[t.status] || STATUS_STYLES.pending_review;
                const due = isDue(t.dueDate) && !["completed", "rejected", "irrelevant"].includes(t.status);
                return (
                  <div key={t._id} className="flex items-start gap-4 px-5 py-4 hover:bg-slate-50/40 transition-all">
                    <div className={`w-2 h-2 mt-1.5 rounded-full flex-shrink-0 ${s.dot}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${s.color} ${s.bg}`}>{s.label}</span>
                        {t.assignedUsers?.length > 0 && (
                          <span className="flex items-center gap-1 text-[10px] font-medium text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded-full">
                            <Users className="w-2.5 h-2.5" />{t.assignedUsers.map((u) => u.name || u.email).join(", ")}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{t.title}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Calendar className="w-3 h-3 text-gray-400" />
                        <span className={`text-xs ${due ? "text-red-600 font-semibold" : "text-gray-400"}`}>
                          {due ? "⚠ Overdue · " : ""}{formatDate(t.dueDate)}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 mt-0.5" />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function TeamLeadsPage() {
  const [view,       setView]       = useState("team");
  const [byTeam,     setByTeam]     = useState([]);
  const [byProject,  setByProject]  = useState([]);
  const [loading,    setLoading]    = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, p] = await Promise.all([
        dashboardService.getByTeam(),
        dashboardService.getByClient(),
      ]);
      setByTeam(t.data || []);
      setByProject(p.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Teams & Projects</h1>
          <p className="text-sm text-gray-500 mt-1">Drill into tasks by team member or by project</p>
        </div>
        <div className="flex items-center gap-2">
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
          <button onClick={load} className="p-2 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all">
            <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : view === "team" ? (
        byTeam.length === 0 ? (
          <div className="text-center py-16 text-sm text-gray-400">No team data found.</div>
        ) : (
          <div className="space-y-4">
            {byTeam.map((row, idx) => <TeamCard key={row._id || idx} row={row} idx={idx} />)}
          </div>
        )
      ) : (
        byProject.length === 0 ? (
          <div className="text-center py-16 text-sm text-gray-400">No project data found.</div>
        ) : (
          <div className="space-y-4">
            {byProject.map((row, idx) => <ProjectCard key={row._id || idx} row={row} />)}
          </div>
        )
      )}
    </div>
  );
}
