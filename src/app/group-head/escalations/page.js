"use client";

import { useState, useEffect, useCallback } from "react";
import {
  AlertTriangle, Calendar, User, Clock, CheckCircle2,
  RefreshCw, Zap, Layers, UserCheck, MessageSquare,
  ChevronLeft, ChevronRight,
} from "lucide-react";
import { dashboardService } from "../../../services/dashboardService";
import { taskService } from "../../../services/taskService";
import { userService } from "../../../services/userService";

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function daysOverdue(iso) {
  if (!iso) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(iso)) / 86400000));
}

function initials(name = "") {
  return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
}

const GRADIENTS = [
  "from-green-500 to-green-700", "from-blue-500 to-blue-700",
  "from-purple-500 to-purple-700", "from-orange-500 to-orange-700",
];

// Status options + colored "tag" styling, kept in sync with the Task List page.
const STATUS_OPTIONS = [
  { value: "pending_review", label: "Pending Review" },
  { value: "approved",       label: "To Do" },
  { value: "in_progress",    label: "In Progress" },
  { value: "completed",      label: "Completed" },
  { value: "rejected",       label: "Rejected" },
  { value: "irrelevant",     label: "Irrelevant" },
];

const STATUS_STYLES = {
  pending_review: "bg-yellow-50  border-yellow-200 text-yellow-700",
  approved:       "bg-blue-50    border-blue-200   text-blue-700",
  in_progress:    "bg-indigo-50  border-indigo-200 text-indigo-700",
  completed:      "bg-green-50   border-green-200  text-green-700",
  rejected:       "bg-red-50     border-red-200    text-red-600",
  irrelevant:     "bg-slate-50   border-slate-200  text-slate-500",
};

const PAGE_SIZE = 15;

function EscalationCard({ task, idx, teamLeads, onResolved }) {
  const [action,     setAction]     = useState(null); // extend | reassign | note
  const [newDate,    setNewDate]    = useState("");
  const [note,       setNote]       = useState("");
  const [reassignTo, setReassignTo] = useState("");
  const [resolved,   setResolved]   = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error,      setError]      = useState(null);

  // Inline status "tag" — change status without leaving the escalation list.
  const [status,         setStatus]         = useState(task.status || "pending_review");
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [statusError,    setStatusError]    = useState(null);

  async function handleStatusChange(newStatus) {
    const prev = status;
    setStatus(newStatus);
    setStatusUpdating(true);
    setStatusError(null);
    try {
      await taskService.updateStatus(task._id, newStatus);
    } catch (e) {
      setStatus(prev); // revert on failure
      setStatusError(e.response?.data?.message || "Failed to update status");
    } finally {
      setStatusUpdating(false);
    }
  }

  const days   = daysOverdue(task.dueDate);
  const assignees = (task.assignedUsers || []).filter(Boolean);
  const name   = assignees.length
    ? assignees.map((u) => u.name || u.email).join(", ")
    : "Unassigned";
  const initialsName = assignees[0]?.name || "U";
  const urgent = days >= 7;

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const updates = {};
      if (action === "extend" && newDate) updates.dueDate = newDate;
      // Reassign replaces the entire assignee set with the chosen user.
      if (action === "reassign" && reassignTo) updates.assignedUsers = [reassignTo];
      if (Object.keys(updates).length > 0) {
        await taskService.updateTask(task._id, updates);
      }
      setResolved(true);
      onResolved(task._id);
    } catch (e) {
      setError(e.response?.data?.message || "Failed to update");
    } finally {
      setSubmitting(false);
    }
  }

  if (resolved) {
    return (
      <div className="flex items-center gap-4 p-5 bg-green-50 border border-green-200 rounded-2xl">
        <CheckCircle2 className="w-6 h-6 text-green-500 flex-shrink-0" />
        <div>
          <p className="text-sm font-bold text-slate-900">Escalation handled</p>
          <p className="text-xs text-gray-500 truncate max-w-sm">{task.title}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white border rounded-2xl shadow-sm overflow-hidden ${urgent ? "border-red-200" : "border-orange-200"}`}>
      {/* Priority bar */}
      <div className={`px-5 py-3 border-b flex items-center justify-between ${urgent ? "bg-red-50 border-red-200" : "bg-orange-50 border-orange-200"}`}>
        <span className={`text-xs font-bold ${urgent ? "text-red-700" : "text-orange-700"}`}>
          {urgent ? "Critical" : "High"} · {days} day{days !== 1 ? "s" : ""} overdue
        </span>
        <span className="flex items-center gap-1 text-xs text-red-600 font-semibold">
          <Clock className="w-3 h-3" /> Was due {formatDate(task.dueDate)}
        </span>
      </div>

      <div className="p-5">
        {/* Task info */}
        <div className="flex items-start gap-4 mb-4">
          <div className={`w-11 h-11 bg-gradient-to-br ${GRADIENTS[idx % GRADIENTS.length]} rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg`}>
            <span className="text-sm font-bold text-white">{initials(initialsName)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-slate-900 mb-0.5">{task.title}</h3>
            <div className="flex items-center gap-2 flex-wrap text-xs text-gray-500">
              <span className="flex items-center gap-1"><User className="w-3 h-3" /> {name}</span>
              {task.projectName && (
                <>
                  <span>·</span>
                  <span className="flex items-center gap-1 text-green-700"><Layers className="w-3 h-3" /> {task.projectName}</span>
                </>
              )}
            </div>
          </div>

          {/* Status tag — change status inline */}
          <div className="flex flex-col items-end gap-1 flex-shrink-0">
            <div className="flex items-center gap-1.5">
              {statusUpdating && <RefreshCw className="w-3.5 h-3.5 text-gray-400 animate-spin" />}
              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value)}
                disabled={statusUpdating}
                className={`text-xs font-semibold px-2 py-1 rounded-md border cursor-pointer focus:outline-none focus:ring-2 focus:ring-green-500/30 disabled:opacity-60 disabled:cursor-not-allowed ${STATUS_STYLES[status] || "bg-gray-50 border-gray-200 text-gray-600"}`}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            {statusError && <span className="text-[10px] text-red-600">{statusError}</span>}
          </div>
        </div>

        {/* Action selector   */}
        <div className="flex gap-2 mb-4">
          {[
            { key: "extend",   icon: Calendar,      label: "Extend Deadline" },
            { key: "reassign", icon: UserCheck,      label: "Reassign" },
            { key: "note",     icon: MessageSquare,  label: "Add Note" },
          ].map(a => (
            <button
              key={a.key}
              onClick={() => setAction(action === a.key ? null : a.key)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-all flex-1 justify-center ${
                action === a.key
                  ? "bg-green-800 text-white border-green-800"
                  : "bg-white text-slate-700 border-gray-200 hover:bg-slate-50"
              }`}
            >
              <a.icon className="w-3.5 h-3.5" />
              {a.label}
            </button>
          ))}
        </div>

        {/* Action input */}
        {action === "extend" && (
          <div className="mb-4 p-4 bg-green-50 border border-green-100 rounded-xl space-y-3">
            <p className="text-xs font-semibold text-green-700">New deadline</p>
            <input
              type="date"
              value={newDate}
              onChange={e => setNewDate(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              className="w-full text-sm border border-green-200 bg-white rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-green-500/30"
            />
          </div>
        )}

        {action === "reassign" && (
          <div className="mb-4 p-4 bg-green-50 border border-green-100 rounded-xl space-y-3">
            <p className="text-xs font-semibold text-green-700">Reassign to</p>
            <select
              value={reassignTo}
              onChange={e => setReassignTo(e.target.value)}
              className="w-full text-sm border border-green-200 bg-white rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-green-500/30"
            >
              <option value="">Select team member…</option>
              {teamLeads.map(u => (
                <option key={u._id} value={u._id}>{u.name}</option>
              ))}
            </select>
          </div>
        )}

        {action === "note" && (
          <div className="mb-4">
            <textarea
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Add a note for the audit trail…"
              rows={3}
              className="w-full text-xs text-slate-700 border border-gray-200 rounded-xl px-3 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-green-500/30 placeholder:text-gray-400"
            />
          </div>
        )}

        {error && <p className="text-xs text-red-600 mb-3">{error}</p>}

        {action && (
          <button
            onClick={handleSubmit}
            disabled={submitting || (action === "extend" && !newDate) || (action === "reassign" && !reassignTo)}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-green-800 to-green-700 hover:from-green-700 hover:to-green-600 text-white text-sm font-semibold rounded-xl transition-all disabled:opacity-50 shadow-lg shadow-green-900/20"
          >
            {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Confirm {action === "extend" ? "Extension" : action === "reassign" ? "Reassignment" : "Note"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function EscalationsPage() {
  const [tasks,      setTasks]      = useState([]);
  const [resolved,   setResolved]   = useState(new Set());
  const [teamLeads,  setTeamLeads]  = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [page,       setPage]       = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  // Team leads are page-independent, so fetch them once on mount.
  useEffect(() => {
    userService
      .getUsers({ limit: 100 })
      .then((r) => setTeamLeads(r.data || []))
      .catch((e) => console.error(e));
  }, []);

  // Server-side paginated overdue tasks — refetched whenever the page changes.
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await dashboardService.getOverdue({ page, limit: PAGE_SIZE });
      setTasks(resp.data || []);
      if (resp.pagination) {
        setPagination(resp.pagination);
        // If the current page fell out of range (e.g. tasks resolved since the
        // last load), snap back to the last valid page — this refetches.
        if (page > resp.pagination.pages) setPage(resp.pagination.pages);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  function markResolved(id) {
    setResolved(prev => new Set([...prev, id]));
  }

  const active  = tasks.filter(t => !resolved.has(t._id));
  const handled = tasks.filter(t => resolved.has(t._id));

  const totalPages  = Math.max(1, pagination.pages || 1);
  const currentPage = Math.min(page, totalPages);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Escalations</h1>
          <p className="text-sm text-gray-500 mt-1">Overdue tasks that need your intervention</p>
        </div>
        <button onClick={load} className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all">
          <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-40 bg-white border border-gray-200/50 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : pagination.total === 0 ? (
        <div className="text-center py-16">
          <CheckCircle2 className="w-10 h-10 text-green-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-500">No overdue tasks — all clear!</p>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <>
              <div className="flex items-start gap-4 p-5 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-2xl shadow-sm">
                <div className="w-11 h-11 bg-red-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-red-500/30">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-bold text-red-800 mb-1">{pagination.total} active escalation{pagination.total !== 1 ? "s" : ""}</p>
                  <p className="text-xs text-red-700">Extend the deadline, reassign, or add a note for each overdue task.</p>
                </div>
              </div>
              <div className="space-y-4">
                {active.map((t, idx) => (
                  <EscalationCard key={t._id} task={t} idx={idx} teamLeads={teamLeads} onResolved={markResolved} />
                ))}
              </div>
            </>
          )}
          {handled.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Handled This Session ({handled.length})</h2>
              {handled.map((t, idx) => (
                <EscalationCard key={t._id} task={t} idx={idx} teamLeads={teamLeads} onResolved={markResolved} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-1">
              <p className="text-xs text-gray-400">
                Page {currentPage} of {totalPages} · {pagination.total} overdue
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1 || loading}
                  className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-30 transition-all"
                >
                  <ChevronLeft className="w-4 h-4 text-gray-600" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2)
                  .reduce((acc, p, idx, arr) => {
                    if (idx > 0 && p - arr[idx - 1] > 1) acc.push("…");
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((p, i) =>
                    p === "…" ? (
                      <span key={`e${i}`} className="px-1 text-xs text-gray-400">…</span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        disabled={loading}
                        className={`min-w-[28px] h-7 px-1.5 text-xs font-medium rounded-lg transition-all disabled:opacity-50 ${
                          currentPage === p ? "bg-green-800 text-white" : "hover:bg-gray-200 text-gray-600"
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages || loading}
                  className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-30 transition-all"
                >
                  <ChevronRight className="w-4 h-4 text-gray-600" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
