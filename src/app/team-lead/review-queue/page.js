"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  Edit3,
  Calendar,
  User,
  AlertCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Send,
  Loader2,
  Info,
  Layers,
  RefreshCw,
  ListTodo,
  Mail,
  ExternalLink,
} from "lucide-react";
import { taskService } from "../../../services/taskService";

const PRIORITY_CONFIG = {
  critical: { label: "Critical", color: "text-red-700",    bg: "bg-red-50",    border: "border-red-200"    },
  high:     { label: "High",     color: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200" },
  medium:   { label: "Medium",   color: "text-yellow-700", bg: "bg-yellow-50", border: "border-yellow-200" },
  low:      { label: "Low",      color: "text-green-700",  bg: "bg-green-50",  border: "border-green-200"  },
};

function ConfidenceBadge({ score }) {
  if (!score) return null;
  const color = score >= 90 ? "text-green-700 bg-green-50 border-green-200" :
    score >= 75 ? "text-yellow-700 bg-yellow-50 border-yellow-200" :
    "text-red-700 bg-red-50 border-red-200";
  return (
    <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border ${color}`}>
      <Sparkles className="w-3 h-3" />
      AI {score}%
    </span>
  );
}

function TaskCard({ task, onAction }) {
  const [editing,      setEditing]      = useState(false);
  const [title,        setTitle]        = useState(task.title);
  const [dueDate,      setDueDate]      = useState(task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [showDeliver,  setShowDeliver]  = useState(false);
  const [submitting,   setSubmitting]   = useState(false);
  const [actionDone,   setActionDone]   = useState(null);
  const [error,        setError]        = useState(null);

  const p = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;

  async function handleApprove() {
    setSubmitting(true); setError(null);
    try {
      await taskService.updateStatus(task._id, "approved");
      setActionDone("approved");
      onAction(task._id, "approved");
    } catch (e) {
      setError(e.response?.data?.message || "Failed to approve");
    } finally { setSubmitting(false); }
  }

  async function handleReject() {
    setSubmitting(true); setError(null);
    try {
      await taskService.updateStatus(task._id, "rejected");
      setActionDone("rejected");
      onAction(task._id, "rejected");
    } catch (e) {
      setError(e.response?.data?.message || "Failed to reject");
    } finally { setSubmitting(false); }
  }

  async function handleDeliver() {
    setSubmitting(true); setError(null);
    try {
      const updates = { status: "completed" };
      if (title !== task.title) updates.title = title;
      if (dueDate !== (task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : ""))
        updates.dueDate = dueDate || null;
      await taskService.updateTask(task._id, updates);
      setActionDone("delivered");
      onAction(task._id, "delivered");
    } catch (e) {
      setError(e.response?.data?.message || "Failed to mark as delivered");
    } finally { setSubmitting(false); }
  }

  async function handleSaveEdit() {
    if (title === task.title && dueDate === (task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "")) {
      setEditing(false); return;
    }
    setSubmitting(true); setError(null);
    try {
      const updates = {};
      if (title !== task.title) updates.title = title;
      if (dueDate !== (task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : ""))
        updates.dueDate = dueDate || null;
      await taskService.updateTask(task._id, updates);
      setEditing(false);
    } catch (e) {
      setError(e.response?.data?.message || "Failed to save");
    } finally { setSubmitting(false); }
  }

  if (actionDone) {
    return (
      <div className={`rounded-2xl border p-5 flex items-center gap-4 ${
        actionDone === "delivered" ? "bg-emerald-50 border-emerald-200" :
        actionDone === "approved"  ? "bg-green-50 border-green-200" :
        "bg-gray-50 border-gray-200"
      }`}>
        {actionDone === "rejected"
          ? <XCircle className="w-6 h-6 text-gray-400 flex-shrink-0" />
          : <CheckCircle2 className={`w-6 h-6 flex-shrink-0 ${actionDone === "delivered" ? "text-emerald-500" : "text-green-500"}`} />}
        <div>
          <p className="text-sm font-bold text-slate-900">
            {actionDone === "approved" ? "Task approved" : actionDone === "delivered" ? "Marked as delivered" : "Task rejected"}
          </p>
          <p className="text-xs text-gray-500 truncate max-w-sm">{title}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200/60 rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-all">
      <div className="p-5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${p.color} ${p.bg} ${p.border}`}>
              {p.label}
            </span>
            <ConfidenceBadge score={task.confidence} />
            {task.projectName && (
              <span className="flex items-center gap-1 text-xs text-green-700 bg-green-50 border border-green-100 px-2 py-0.5 rounded-full">
                <Layers className="w-3 h-3" /> {task.projectName}
              </span>
            )}
          </div>
          <button
            onClick={() => editing ? handleSaveEdit() : setEditing(true)}
            disabled={submitting}
            className="flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-slate-800 hover:bg-gray-100 px-2.5 py-1.5 rounded-xl transition-all flex-shrink-0 disabled:opacity-40"
          >
            {submitting && editing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Edit3 className="w-3.5 h-3.5" />}
            {editing ? "Save" : "Edit"}
          </button>
        </div>

        {/* Title */}
        {editing ? (
          <input
            className="w-full text-sm font-bold text-slate-900 border border-gray-200 rounded-xl px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
        ) : (
          <div className="mb-3">
            <h3 className="text-sm font-bold text-slate-900 leading-snug">{title}</h3>
            {(task.source?.emailFrom || task.source?.documentUrl) && (
              <a
                href={task.source.documentUrl || "#"}
                target={task.source.documentUrl ? "_blank" : undefined}
                rel="noopener noreferrer"
                onClick={e => !task.source.documentUrl && e.preventDefault()}
                className="inline-flex items-center gap-1 mt-1 text-[10px] text-blue-500 hover:text-blue-700 max-w-[240px]"
                title={`From: ${task.source.emailFrom || ""}${task.source.emailSubject ? `\nSubject: ${task.source.emailSubject}` : ""}`}
              >
                <Mail className="w-3 h-3 flex-shrink-0" />
                <span className="truncate">{task.source.emailFrom || "View source"}</span>
                {task.source.documentUrl && <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />}
              </a>
            )}
          </div>
        )}

        {/* Meta */}
        <div className="flex flex-wrap gap-2 mb-4">
          {task.assignedUsers?.length > 0 && (
            <span className="flex items-center gap-1 text-xs text-green-700 bg-green-50 px-2.5 py-1 rounded-full">
              <User className="w-3 h-3" /> {task.assignedUsers.map((u) => u.name || u.email).join(", ")}
            </span>
          )}
          {editing ? (
            <div className="flex items-center gap-1 text-xs text-green-700 bg-green-50 px-2.5 py-1 rounded-full">
              <Calendar className="w-3 h-3" />
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="bg-transparent outline-none text-xs"
              />
            </div>
          ) : (
            <span className="flex items-center gap-1 text-xs text-green-700 bg-green-50 px-2.5 py-1 rounded-full">
              <Calendar className="w-3 h-3" />
              {task.dueDate ? new Date(task.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "No due date"}
            </span>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 p-3 mb-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
          </div>
        )}

        {/* Deliver section */}
        {showDeliver && (
          <div className="mb-4 p-4 bg-green-50 border border-green-100 rounded-xl space-y-3">
            <p className="text-xs font-semibold text-green-700">Mark as Delivered</p>
            <textarea
              value={deliveryNote}
              onChange={e => setDeliveryNote(e.target.value)}
              placeholder="Describe what was delivered, any notes for the Group Head…"
              rows={3}
              className="w-full text-xs text-slate-700 bg-white border border-green-200 rounded-xl px-3 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-green-500/30 placeholder:text-gray-400"
            />
            <div className="flex items-center gap-2">
              <button
                onClick={handleDeliver}
                disabled={submitting}
                className="flex items-center gap-1.5 text-xs font-semibold text-white bg-green-700 hover:bg-green-800 px-4 py-2 rounded-xl transition-all disabled:opacity-50 shadow-md"
              >
                {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Submit Delivery
              </button>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
          <button
            onClick={handleApprove}
            disabled={submitting}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-green-50 hover:bg-green-100 border border-green-200 text-green-700 text-xs font-semibold rounded-xl transition-all disabled:opacity-50"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            Approve
          </button>
          <button
            onClick={() => setShowDeliver(!showDeliver)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 border text-xs font-semibold rounded-xl transition-all ${
              showDeliver ? "bg-green-700 text-white border-green-700" : "bg-green-50 hover:bg-green-100 border-green-200 text-green-700"
            }`}
          >
            {showDeliver ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            Deliver
          </button>
          <button
            onClick={handleReject}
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

export default function ReviewQueuePage() {
  const [tasks,    setTasks]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [actioned, setActioned] = useState({}); // { [id]: "approved"|"rejected"|"delivered" }

  const fetchTasks = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const resp = await taskService.getTasks({ status: "pending_review", limit: 50 });
      if (resp.success) setTasks(resp.data);
    } catch (e) {
      setError(e.response?.data?.message || "Failed to load review queue");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  function handleAction(id, action) {
    setActioned(prev => ({ ...prev, [id]: action }));
  }

  const pending  = tasks.filter(t => !actioned[t._id]);
  const reviewed = tasks.filter(t =>  actioned[t._id]);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Review Queue</h1>
          <p className="text-sm text-gray-500 mt-1">Tasks awaiting your review</p>
        </div>
        <button
          onClick={fetchTasks}
          className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all"
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-2xl">
        <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-amber-800 leading-relaxed">
          These tasks were extracted from meeting notes and are pending your review.
          Approve if correct, edit if needed, mark as delivered if done, or reject if not applicable.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white border border-gray-200/50 rounded-2xl p-4 text-center shadow-sm">
          <div className="text-2xl font-bold text-slate-900">{loading ? "—" : tasks.length}</div>
          <div className="text-xs text-gray-500 mt-0.5">Total</div>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 text-center shadow-sm">
          <div className="text-2xl font-bold text-yellow-700">{loading ? "—" : pending.length}</div>
          <div className="text-xs text-yellow-600 mt-0.5">Pending</div>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-center shadow-sm">
          <div className="text-2xl font-bold text-green-700">{reviewed.length}</div>
          <div className="text-xs text-green-600 mt-0.5">Reviewed</div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between p-4 bg-red-50 border border-red-100 rounded-2xl">
          <div className="flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
          <button onClick={fetchTasks} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 rounded-lg">
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white border border-gray-200/60 rounded-2xl p-5 animate-pulse space-y-3">
              <div className="flex gap-2">
                <div className="h-6 bg-gray-100 rounded-full w-16" />
                <div className="h-6 bg-gray-100 rounded-full w-20" />
              </div>
              <div className="h-4 bg-gray-100 rounded w-3/4" />
              <div className="flex gap-2">
                <div className="h-6 bg-gray-100 rounded-full w-24" />
                <div className="h-6 bg-gray-100 rounded-full w-28" />
              </div>
              <div className="flex gap-2 pt-2">
                <div className="flex-1 h-9 bg-gray-100 rounded-xl" />
                <div className="flex-1 h-9 bg-gray-100 rounded-xl" />
                <div className="flex-1 h-9 bg-gray-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pending */}
      {!loading && pending.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4" /> Pending Review ({pending.length})
          </h2>
          {pending.map(task => (
            <TaskCard key={task._id} task={task} onAction={handleAction} />
          ))}
        </div>
      )}

      {/* Reviewed */}
      {reviewed.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Reviewed ({reviewed.length})
          </h2>
          {reviewed.map(task => (
            <TaskCard key={task._id} task={task} onAction={handleAction} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && tasks.length === 0 && !error && (
        <div className="text-center py-16">
          <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <ListTodo className="w-6 h-6 text-green-600" />
          </div>
          <p className="text-base font-bold text-slate-900">Queue is empty</p>
          <p className="text-sm text-gray-500 mt-1">No tasks are pending review right now.</p>
        </div>
      )}

      {/* All done */}
      {!loading && tasks.length > 0 && tasks.length === reviewed.length && (
        <div className="text-center py-10">
          <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-3" />
          <p className="text-base font-bold text-slate-900">Queue cleared!</p>
          <p className="text-sm text-gray-500 mt-1">All tasks have been reviewed.</p>
        </div>
      )}
    </div>
  );
}
