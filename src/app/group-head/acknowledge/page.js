"use client";

import { useState, useEffect, useCallback } from "react";
import {
  CheckCircle2, XCircle, MessageSquare, Loader2,
  ChevronDown, ChevronUp, User, Calendar, Layers, RefreshCw,
} from "lucide-react";
import { taskService } from "../../../services/taskService";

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
];

function TaskCard({ task, idx, onReviewed }) {
  const [showDesc,  setShowDesc]  = useState(false);
  const [decision,  setDecision]  = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [clarification, setClarification] = useState("");
  const [showClarify,   setShowClarify]   = useState(false);

  const name = task.assignedUsers?.length
    ? task.assignedUsers.map((u) => u.name || u.email).join(", ")
    : "Unknown";

  async function handle(newStatus) {
    setSubmitting(true);
    try {
      await taskService.updateStatus(task._id, newStatus);
      setDecision(newStatus);
      onReviewed(task._id);
    } catch (e) {
      alert(e.response?.data?.message || "Failed to update");
    } finally {
      setSubmitting(false);
    }
  }

  if (decision) {
    return (
      <div className={`rounded-2xl border p-5 flex items-center gap-4 ${
        decision === "approved" ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"
      }`}>
        {decision === "approved"
          ? <CheckCircle2 className="w-6 h-6 text-green-500 flex-shrink-0" />
          : <XCircle className="w-6 h-6 text-red-500 flex-shrink-0" />}
        <div>
          <p className="text-sm font-bold text-slate-900">
            {decision === "approved" ? "Task approved" : "Task rejected"}
          </p>
          <p className="text-xs text-gray-500 truncate">{task.title}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200/60 rounded-2xl shadow-sm overflow-hidden">
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start gap-4 mb-4">
          <div className={`w-11 h-11 bg-gradient-to-br ${GRADIENTS[idx % GRADIENTS.length]} rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg`}>
            <span className="text-sm font-bold text-white">{initials(name)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-slate-900 mb-1">{task.title}</h3>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <User className="w-3 h-3" /> {name}
              </span>
              {task.projectName && (
                <>
                  <span className="text-gray-300">·</span>
                  <span className="flex items-center gap-1 text-xs text-green-700">
                    <Layers className="w-3 h-3" /> {task.projectName}
                  </span>
                </>
              )}
              <span className="text-gray-300">·</span>
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <Calendar className="w-3 h-3" /> Due {formatDate(task.dueDate)}
              </span>
            </div>
          </div>
        </div>

        {/* Description toggle */}
        {task.description && (
          <>
            <button
              onClick={() => setShowDesc(!showDesc)}
              className="w-full flex items-center justify-between p-3 bg-slate-50 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition-all mb-3"
            >
              <span className="flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                Task Description
              </span>
              {showDesc ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            {showDesc && (
              <div className="p-4 bg-slate-50 rounded-xl mb-3 border border-slate-100">
                <p className="text-xs text-slate-700 leading-relaxed">{task.description}</p>
              </div>
            )}
          </>
        )}

        {/* Clarification box */}
        {showClarify && (
          <div className="mb-4">
            <textarea
              value={clarification}
              onChange={e => setClarification(e.target.value)}
              placeholder="Add a note before rejecting…"
              rows={3}
              className="w-full text-xs text-slate-700 border border-yellow-200 bg-yellow-50 rounded-xl px-3 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-yellow-400/40 placeholder:text-gray-400"
            />
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
          <button
            onClick={() => handle("approved")}
            disabled={submitting}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-green-50 hover:bg-green-100 border border-green-200 text-green-700 text-xs font-semibold rounded-xl transition-all disabled:opacity-50"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            Approve
          </button>
          <button
            onClick={() => setShowClarify(v => !v)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 border text-xs font-semibold rounded-xl transition-all ${
              showClarify ? "bg-yellow-500 text-white border-yellow-500" : "bg-yellow-50 hover:bg-yellow-100 border-yellow-200 text-yellow-700"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" /> Clarify
          </button>
          <button
            onClick={() => handle("rejected")}
            disabled={submitting}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-semibold rounded-xl transition-all disabled:opacity-50"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
            Reject
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AcknowledgePage() {
  const [tasks,    setTasks]    = useState([]);
  const [reviewed, setReviewed] = useState(new Set());
  const [loading,  setLoading]  = useState(true);
  const [total,    setTotal]    = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await taskService.getTasks({ status: "pending_review", limit: 50 });
      setTasks(resp.data || []);
      setTotal(resp.pagination?.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function markReviewed(id) {
    setReviewed(prev => new Set([...prev, id]));
  }

  const pending  = tasks.filter(t => !reviewed.has(t._id));
  const done     = tasks.filter(t => reviewed.has(t._id));

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Acknowledge Tasks</h1>
          <p className="text-sm text-gray-500 mt-1">Review pending tasks — approve or reject</p>
        </div>
        <button onClick={load} className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all">
          <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white border border-gray-200/50 rounded-2xl p-4 text-center shadow-sm">
          <div className="text-2xl font-bold text-slate-900">{loading ? "—" : total}</div>
          <div className="text-xs text-gray-500 mt-0.5">Total Pending</div>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 text-center shadow-sm">
          <div className="text-2xl font-bold text-yellow-700">{loading ? "—" : pending.length}</div>
          <div className="text-xs text-yellow-600 mt-0.5">Awaiting Review</div>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-center shadow-sm">
          <div className="text-2xl font-bold text-green-700">{done.length}</div>
          <div className="text-xs text-green-600 mt-0.5">Reviewed</div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-36 bg-white border border-gray-200/50 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-16">
          <CheckCircle2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-500">No pending tasks to review</p>
        </div>
      ) : (
        <>
          {pending.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Awaiting Review ({pending.length})</h2>
              {pending.map((t, idx) => (
                <TaskCard key={t._id} task={t} idx={idx} onReviewed={markReviewed} />
              ))}
            </div>
          )}
          {done.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Reviewed This Session ({done.length})</h2>
              {done.map((t, idx) => (
                <TaskCard key={t._id} task={t} idx={idx} onReviewed={markReviewed} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
