"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  ListTodo,
  Search,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  AlertTriangle,
  X,
  CheckSquare,
  UserCog,
  Mail,
  ExternalLink,
  FileText,
  Tag,
} from "lucide-react";
import { taskService } from "../../../services/taskService";
import { userService } from "../../../services/userService";
import useAuthStore from "../../../store/useAuthStore";

const ALL_STATUSES = [
  { value: "", label: "All Status" },
  { value: "pending_review", label: "Pending Review" },
  { value: "approved", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "irrelevant", label: "Irrelevant" },
];

const BULK_STATUSES = ALL_STATUSES.slice(1);

const STATUS_STYLES = {
  pending_review: { select: "bg-yellow-50  border-yellow-200 text-yellow-700" },
  approved: { select: "bg-blue-50    border-blue-200   text-blue-700" },
  in_progress: { select: "bg-indigo-50  border-indigo-200 text-indigo-700" },
  completed: { select: "bg-green-50   border-green-200  text-green-700" },
  rejected: { select: "bg-red-50     border-red-200    text-red-600" },
  irrelevant: { select: "bg-slate-50   border-slate-200  text-slate-500" },
};

const PRIORITY_STYLES = {
  critical: "bg-red-100 text-red-700",
  high: "bg-orange-100 text-orange-700",
  medium: "bg-yellow-100 text-yellow-700",
  low: "bg-gray-100 text-gray-500",
};
const PRIORITY_DOT = {
  critical: "bg-red-500",
  high: "bg-orange-500",
  medium: "bg-amber-400",
  low: "bg-gray-300",
};
const PRIORITY_ACCENT = {
  critical: "border-red-300",
  high: "border-orange-300",
  medium: "border-amber-200",
  low: "border-gray-200",
};

const PAGE_SIZE = 20;

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <td key={i} className="px-4 py-3.5">
          <div className="h-3 bg-gray-100 rounded w-3/4" />
        </td>
      ))}
    </tr>
  );
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function isDue(iso) {
  return iso && new Date(iso) < new Date();
}

function Checkbox({ checked, indeterminate, onChange, disabled }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      ref={(el) => {
        if (el) el.indeterminate = !!indeterminate;
      }}
      onChange={onChange}
      disabled={disabled}
      className="w-4 h-4 rounded border-gray-300 text-green-600 cursor-pointer accent-green-700 disabled:opacity-40"
    />
  );
}

function Chip({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-green-50 border border-green-200 text-green-800 text-[11px] font-medium rounded-full">
      {label}
      <button
        onClick={onRemove}
        className="hover:text-red-600 transition-colors"
      >
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

function GroupHeadTasksContent() {
  const searchParams = useSearchParams();
  const currentUser = useAuthStore((s) => s.user);

  // ── filter state ─────────────────────────────────────────────────────────
  const [scopeTab, setScopeTab] = useState("mine"); // "all" | "mine"
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState(
    searchParams.get("status") || ""
  );
  const [projectFilter, setProjectFilter] = useState(
    searchParams.get("projectName") || ""
  );
  const [memberFilter, setMemberFilter] = useState(
    searchParams.get("assignedUser") || ""
  );
  const [memberLabel, setMemberLabel] = useState(
    searchParams.get("memberName") || ""
  );
  const [page, setPage] = useState(1);

  // ── data state ───────────────────────────────────────────────────────────
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [projects, setProjects] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]); // all members under group head hierarchy

  // ── selection state ──────────────────────────────────────────────────────
  const [selected, setSelected] = useState(new Set());
  const [bulkStatus, setBulkStatus] = useState("");
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkError, setBulkError] = useState(null);
  const [bulkSuccess, setBulkSuccess] = useState(false);

  // ── per-row updating ─────────────────────────────────────────────────────
  const [updatingId, setUpdatingId] = useState(null);
  const [updateError, setUpdateError] = useState(null);

  // ── details drawer (right side, slides in on row click) ───────────────────
  const [drawerTask, setDrawerTask] = useState(null);
  const [emailBody, setEmailBody] = useState(null);
  const [emailBodyLoading, setEmailBodyLoading] = useState(false);
  const [emailBodyError, setEmailBodyError] = useState(null);
  useEffect(() => {
    if (!drawerTask) return;
    const onKey = (e) => {
      if (e.key === "Escape") setDrawerTask(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerTask]);

  // Lazy-fetch the source email body when the drawer opens for a user who
  // is NOT the syncedBy account (they can't open it in their own mailbox,
  // so we render the stored email content instead).
  useEffect(() => {
    if (!drawerTask?.source?.documentId) {
      setEmailBody(null);
      setEmailBodyError(null);
      return;
    }
    const isSyncedByUser =
      currentUser?.email &&
      drawerTask.source.syncedByEmail &&
      currentUser.email.toLowerCase() ===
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
  }, [drawerTask, currentUser]);

  // ── edit modal state ──────────────────────────────────────────────────────
  const [editTask, setEditTask] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState(null);

  // debounced search
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [debouncedSearch, statusFilter, projectFilter, memberFilter, scopeTab]);

  useEffect(() => {
    taskService
      .getDistinctProjects()
      .then((p) => setProjects(p))
      .catch(() => {});
    // All members under group head hierarchy (team leads + their subordinates)
    userService
      .getUsers({ allUnder: true, limit: 200 })
      .then((r) => setTeamMembers(r.data || []))
      .catch(() => {});
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSelected(new Set());
    try {
      const params = { page, limit: PAGE_SIZE, scope: scopeTab };
      if (statusFilter) params.status = statusFilter;
      if (projectFilter) params.projectName = projectFilter;
      if (memberFilter) params.assignedUser = memberFilter;

      const resp = await taskService.getTasks(params);
      if (resp.success) {
        // Title/assignee search is client-side (backend has no name search).
        let rows = resp.data;
        const q = debouncedSearch.trim().toLowerCase();
        if (q) {
          rows = rows.filter((t) => {
            if ((t.title || "").toLowerCase().includes(q)) return true;
            return (t.assignedUsers || []).some(
              (u) =>
                (u.name || "").toLowerCase().includes(q) ||
                (u.email || "").toLowerCase().includes(q)
            );
          });
        }
        setTasks(rows);
        setPagination(resp.pagination);
      }
    } catch (e) {
      setError(e.response?.data?.message || "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [
    page,
    debouncedSearch,
    statusFilter,
    projectFilter,
    memberFilter,
    scopeTab,
  ]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // ── single-row status change ─────────────────────────────────────────────
  async function handleStatusChange(taskId, newStatus) {
    setUpdatingId(taskId);
    setUpdateError(null);
    try {
      const resp = await taskService.updateStatus(taskId, newStatus);
      if (resp.success) {
        setTasks((prev) =>
          prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t))
        );
      }
    } catch (e) {
      setUpdateError(e.response?.data?.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  }

  // ── bulk status change ───────────────────────────────────────────────────
  async function handleBulkUpdate() {
    if (!bulkStatus || selected.size === 0) return;
    setBulkLoading(true);
    setBulkError(null);
    setBulkSuccess(false);
    try {
      await Promise.all(
        [...selected].map((id) => taskService.updateStatus(id, bulkStatus))
      );
      setTasks((prev) =>
        prev.map((t) =>
          selected.has(t._id) ? { ...t, status: bulkStatus } : t
        )
      );
      setBulkSuccess(true);
      setSelected(new Set());
      setBulkStatus("");
      setTimeout(() => setBulkSuccess(false), 2500);
    } catch (e) {
      setBulkError(e.response?.data?.message || "Some updates failed");
    } finally {
      setBulkLoading(false);
    }
  }

  // ── select-all logic ─────────────────────────────────────────────────────
  const allIds = tasks.map((t) => t._id);
  const allSelected =
    allIds.length > 0 && allIds.every((id) => selected.has(id));
  const someSelected = allIds.some((id) => selected.has(id)) && !allSelected;

  function toggleSelectAll() {
    setSelected(allSelected ? new Set() : new Set(allIds));
  }

  function toggleRow(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  // ── edit modal ────────────────────────────────────────────────────────────
  function openEdit(task) {
    setEditTask(task);
    setEditForm({
      assignedUsers: (task.assignedUsers || []).map((u) => u._id),
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().split("T")[0]
        : "",
      status: task.status || "pending_review",
      priority: task.priority || "medium",
    });
    setEditError(null);
  }

  function toggleEditAssignee(userId) {
    setEditForm((f) => {
      const list = f.assignedUsers || [];
      const has = list.includes(userId);
      return {
        ...f,
        assignedUsers: has
          ? list.filter((id) => id !== userId)
          : [...list, userId],
      };
    });
  }

  async function handleSaveEdit() {
    setSaving(true);
    setEditError(null);
    try {
      const updates = {};
      const origIds = (editTask.assignedUsers || [])
        .map((u) => u._id)
        .sort()
        .join(",");
      const newIds = [...(editForm.assignedUsers || [])].sort().join(",");
      if (origIds !== newIds)
        updates.assignedUsers = editForm.assignedUsers || [];
      if (
        editForm.dueDate !==
        (editTask.dueDate
          ? new Date(editTask.dueDate).toISOString().split("T")[0]
          : "")
      )
        updates.dueDate = editForm.dueDate || null;
      if (editForm.status !== editTask.status) updates.status = editForm.status;
      if (editForm.priority !== editTask.priority)
        updates.priority = editForm.priority;

      if (Object.keys(updates).length === 0) {
        setEditTask(null);
        return;
      }

      const resp = await taskService.updateTask(editTask._id, updates);
      if (resp.success) {
        setEditTask(null);
        fetchTasks();
      }
    } catch (e) {
      setEditError(e.response?.data?.message || "Failed to update");
    } finally {
      setSaving(false);
    }
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("");
    setProjectFilter("");
    setMemberFilter("");
    setMemberLabel("");
  }

  const hasFilters = search || statusFilter || projectFilter || memberFilter;
  const selectedCount = selected.size;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Task List</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {loading ? "Loading…" : `${pagination.total} tasks`}
            {hasFilters && (
              <span className="text-green-700 font-medium"> · filtered</span>
            )}
          </p>
        </div>
        <button
          onClick={fetchTasks}
          className="self-start p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all"
          title="Refresh"
        >
          <RefreshCw
            className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`}
          />
        </button>
      </div>

      {/* Scope tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {[
          { key: "mine", label: "My Tasks" },
          { key: "all", label: "All Tasks" },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setScopeTab(key)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              scopeTab === key
                ? "bg-white text-green-700 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm p-4 space-y-3">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or assignee…"
              className="w-full pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-400 placeholder:text-gray-400"
            />
          </div>
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 min-w-[150px]"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select
            value={memberFilter}
            onChange={(e) => {
              const opt = teamMembers.find((u) => u._id === e.target.value);
              setMemberFilter(e.target.value);
              setMemberLabel(opt?.name || "");
            }}
            className="px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 min-w-[150px]"
          >
            <option value="">All Members</option>
            {teamMembers.map((u) => (
              <option key={u._id} value={u._id}>
                {u.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 min-w-[150px]"
          >
            {ALL_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 border border-gray-200 rounded-xl transition-all"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
        {hasFilters && (
          <div className="flex flex-wrap gap-2">
            {projectFilter && (
              <Chip
                label={`Project: ${projectFilter}`}
                onRemove={() => setProjectFilter("")}
              />
            )}
            {memberLabel && (
              <Chip
                label={`Member: ${memberLabel}`}
                onRemove={() => {
                  setMemberFilter("");
                  setMemberLabel("");
                }}
              />
            )}
            {statusFilter && (
              <Chip
                label={`Status: ${statusFilter.replace(/_/g, " ")}`}
                onRemove={() => setStatusFilter("")}
              />
            )}
            {search && (
              <Chip
                label={`Search: ${search}`}
                onRemove={() => setSearch("")}
              />
            )}
          </div>
        )}
      </div>

      {/* Bulk action bar */}
      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center gap-3 px-5 py-3.5 bg-green-50 border border-green-200 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-green-700" />
            <span className="text-sm font-semibold text-green-800">
              {selectedCount} task{selectedCount > 1 ? "s" : ""} selected
            </span>
          </div>
          <div className="flex items-center gap-2 ml-auto flex-wrap">
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="px-3 py-2 text-xs font-medium border border-green-300 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 min-w-[160px]"
            >
              <option value="">Set status to…</option>
              {BULK_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              onClick={handleBulkUpdate}
              disabled={!bulkStatus || bulkLoading}
              className="flex items-center gap-1.5 px-4 py-2 bg-green-700 hover:bg-green-600 text-white text-xs font-semibold rounded-xl shadow transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {bulkLoading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Updating…
                </>
              ) : bulkSuccess ? (
                "Done!"
              ) : (
                "Apply"
              )}
            </button>
            <button
              onClick={() => setSelected(new Set())}
              className="px-3 py-2 text-xs font-medium text-gray-500 hover:text-slate-700 hover:bg-white border border-gray-200 rounded-xl transition-all"
            >
              Deselect all
            </button>
          </div>
          {bulkError && (
            <p className="w-full text-xs text-red-600 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> {bulkError}
            </p>
          )}
        </div>
      )}

      {/* Single-row update error */}
      {updateError && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {updateError}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
        {error ? (
          <div className="flex items-center justify-between px-6 py-5 bg-red-50">
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <AlertTriangle className="w-4 h-4" /> {error}
            </div>
            <button
              onClick={fetchTasks}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 rounded-lg"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-slate-50/60">
                  <th className="w-10 pl-4 py-3">
                    <Checkbox
                      checked={allSelected}
                      indeterminate={someSelected}
                      onChange={toggleSelectAll}
                      disabled={loading || tasks.length === 0}
                    />
                  </th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    Task
                  </th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider w-36">
                    Project
                  </th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider w-32">
                    Assignees
                  </th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider w-28">
                    Due
                  </th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider w-36">
                    Status
                  </th>
                  <th className="w-10 px-2 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <SkeletonRow key={i} />
                  ))
                ) : tasks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-16">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center">
                          <ListTodo className="w-5 h-5 text-gray-400" />
                        </div>
                        <p className="text-sm font-semibold text-slate-700">
                          No tasks found
                        </p>
                        <p className="text-xs text-gray-400">
                          {hasFilters
                            ? "Try clearing filters"
                            : "Tasks will appear here after MoM sync"}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  tasks.map((task) => {
                    const ss = STATUS_STYLES[task.status] || {
                      select: "bg-gray-50 border-gray-200 text-gray-600",
                    };
                    const overdue =
                      isDue(task.dueDate) &&
                      !["completed", "rejected", "irrelevant"].includes(task.status);
                    const isUpdating = updatingId === task._id;
                    const isSelected = selected.has(task._id);

                    const assignees = task.assignedUsers || [];
                    const stop = (e) => e.stopPropagation();

                    return (
                      <tr
                        key={task._id}
                        onClick={() => setDrawerTask(task)}
                        className={`cursor-pointer hover:bg-slate-50/70 transition-colors group ${
                          isSelected ? "bg-green-50/60" : ""
                        }`}
                      >
                        <td className="w-10 pl-4 py-3" onClick={stop}>
                          <Checkbox
                            checked={isSelected}
                            onChange={() => toggleRow(task._id)}
                            disabled={isUpdating}
                          />
                        </td>

                        {/* Title (single line) with priority dot + open-drawer chevron */}
                        <td className="px-3 py-3 max-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                PRIORITY_DOT[task.priority] || "bg-gray-300"
                              }`}
                              title={`Priority: ${task.priority || "medium"}`}
                            />
                            <p
                              className="text-sm font-medium text-slate-800 truncate min-w-0"
                              title={task.title}
                            >
                              {task.title}
                            </p>
                            <ChevronRight
                              className="w-3.5 h-3.5 text-gray-300 group-hover:text-green-600 group-hover:translate-x-0.5 flex-shrink-0 transition-all"
                              aria-label="Open task details"
                            />
                          </div>
                        </td>

                        {/* Project */}
                        <td className="px-3 py-3 max-w-[9rem]">
                          {task.projectName ? (
                            <span
                              className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md max-w-full"
                              title={task.projectName}
                            >
                              <Tag className="w-2.5 h-2.5 flex-shrink-0" />
                              <span className="truncate min-w-0">
                                {task.projectName}
                              </span>
                            </span>
                          ) : (
                            <span className="text-xs text-gray-300">—</span>
                          )}
                        </td>

                        {/* Assignees */}
                        <td className="px-3 py-3">
                          {assignees.length > 0 ? (
                            <div
                              className="flex items-center"
                              title={assignees
                                .map((u) => u.name || u.email)
                                .join(", ")}
                            >
                              <div className="flex -space-x-1.5">
                                {assignees.slice(0, 3).map((u) => {
                                  const initials = (u.name || u.email || "?")
                                    .split(/\s+/)
                                    .map((p) => p[0])
                                    .join("")
                                    .slice(0, 2)
                                    .toUpperCase();
                                  return (
                                    <div
                                      key={u._id}
                                      className="w-6 h-6 rounded-full bg-gradient-to-br from-slate-500 to-slate-700 ring-2 ring-white text-white text-[9px] font-bold flex items-center justify-center"
                                    >
                                      {initials}
                                    </div>
                                  );
                                })}
                              </div>
                              {assignees.length > 3 && (
                                <span className="ml-1.5 text-[10px] font-semibold text-gray-500">
                                  +{assignees.length - 3}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs italic text-gray-300">
                              Unassigned
                            </span>
                          )}
                        </td>

                        {/* Due */}
                        <td className="px-3 py-3">
                          {!task.dueDate && task.taskType === "meeting" ? (
                            <span className="text-[10px] font-medium italic text-gray-400">
                              Meeting
                            </span>
                          ) : task.dueDate ? (
                            <span
                              className={`text-xs font-medium ${
                                overdue ? "text-red-600" : "text-slate-600"
                              }`}
                            >
                              {overdue && "⚠ "}
                              {formatDate(task.dueDate)}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-300">—</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="px-3 py-3" onClick={stop}>
                          {isUpdating ? (
                            <div className="flex items-center gap-1.5">
                              <RefreshCw className="w-3.5 h-3.5 text-gray-400 animate-spin" />
                              <span className="text-xs text-gray-400">…</span>
                            </div>
                          ) : (
                            <select
                              value={task.status}
                              onChange={(e) =>
                                handleStatusChange(task._id, e.target.value)
                              }
                              disabled={isSelected && selectedCount > 1}
                              className={`text-xs font-semibold px-2 py-1 rounded-md border cursor-pointer focus:outline-none focus:ring-2 focus:ring-green-500/30 disabled:opacity-50 disabled:cursor-not-allowed ${ss.select}`}
                            >
                              {ALL_STATUSES.slice(1).map((s) => (
                                <option key={s.value} value={s.value}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>

                        {/* Edit (hover-only) */}
                        <td className="px-2 py-3" onClick={stop}>
                          <button
                            onClick={() => openEdit(task)}
                            className="p-1.5 rounded-lg text-gray-300 hover:text-green-600 hover:bg-green-50 transition-all opacity-0 group-hover:opacity-100"
                            title="Edit task"
                          >
                            <UserCog className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && tasks.length > 0 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-slate-50/40">
            <p className="text-xs text-gray-400">
              Page {pagination.page} of {pagination.pages} · {pagination.total}{" "}
              tasks
              {selectedCount > 0 && (
                <span className="text-green-700 font-semibold">
                  {" "}
                  · {selectedCount} selected
                </span>
              )}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-30 transition-all"
              >
                <ChevronLeft className="w-4 h-4 text-gray-600" />
              </button>
              {Array.from({ length: pagination.pages }, (_, i) => i + 1)
                .filter(
                  (p) =>
                    p === 1 || p === pagination.pages || Math.abs(p - page) <= 2
                )
                .reduce((acc, p, idx, arr) => {
                  if (idx > 0 && p - arr[idx - 1] > 1) acc.push("…");
                  acc.push(p);
                  return acc;
                }, [])
                .map((p, i) =>
                  p === "…" ? (
                    <span key={`e${i}`} className="px-1 text-xs text-gray-400">
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`min-w-[28px] h-7 px-1.5 text-xs font-medium rounded-lg transition-all ${
                        page === p
                          ? "bg-green-800 text-white"
                          : "hover:bg-gray-200 text-gray-600"
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}
              <button
                onClick={() =>
                  setPage((p) => Math.min(pagination.pages, p + 1))
                }
                disabled={page >= pagination.pages}
                className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-30 transition-all"
              >
                <ChevronRight className="w-4 h-4 text-gray-600" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Task Details Drawer (right side) ─────────────────────────────── */}
      {drawerTask &&
        (() => {
          const t = drawerTask;
          const ss = STATUS_STYLES[t.status] || {
            select: "bg-gray-50 border-gray-200 text-gray-600",
          };
          const overdue =
            isDue(t.dueDate) && !["completed", "rejected", "irrelevant"].includes(t.status);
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
                    className={`mt-2 w-2 h-2 rounded-full flex-shrink-0 ${
                      PRIORITY_DOT[t.priority] || "bg-gray-300"
                    }`}
                    title={`Priority: ${t.priority || "medium"}`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-1">
                      Task
                    </p>
                    <h2 className="text-base font-bold text-slate-900 leading-snug">
                      {t.title}
                    </h2>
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
                      <p className="text-[9px] uppercase tracking-widest font-bold text-gray-400 mb-1">
                        Status
                      </p>
                      <select
                        value={t.status}
                        onChange={(e) => {
                          handleStatusChange(t._id, e.target.value);
                          setDrawerTask({ ...t, status: e.target.value });
                        }}
                        className={`w-full text-xs font-semibold px-2 py-1 rounded-md border cursor-pointer focus:outline-none focus:ring-2 focus:ring-green-500/30 ${ss.select}`}
                      >
                        {ALL_STATUSES.slice(1).map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="px-4 py-3">
                      <p className="text-[9px] uppercase tracking-widest font-bold text-gray-400 mb-1">
                        Due
                      </p>
                      {!t.dueDate && t.taskType === "meeting" ? (
                        <p className="text-xs italic text-gray-400">Meeting</p>
                      ) : t.dueDate ? (
                        <p
                          className={`text-xs font-semibold ${
                            overdue ? "text-red-600" : "text-slate-700"
                          }`}
                        >
                          {overdue && "⚠ "}
                          {formatDate(t.dueDate)}
                        </p>
                      ) : (
                        <p className="text-xs text-gray-300">—</p>
                      )}
                    </div>
                    <div className="px-4 py-3">
                      <p className="text-[9px] uppercase tracking-widest font-bold text-gray-400 mb-1">
                        Priority
                      </p>
                      <span
                        className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          PRIORITY_STYLES[t.priority] ||
                          "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {t.priority || "—"}
                      </span>
                    </div>
                  </div>

                  {t.description && (
                    <section className="px-5 py-4 border-b border-gray-100">
                      <div className="flex items-center gap-1.5 mb-2">
                        <FileText className="w-3 h-3 text-slate-400" />
                        <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                          Description
                        </span>
                      </div>
                      <div className={`pl-3 py-1 `}>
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
                        <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                          Project &amp; tags
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {t.projectName && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-md">
                            <Tag className="w-2.5 h-2.5" />
                            {t.projectName}
                          </span>
                        )}
                        {t.tags?.map((tag) => (
                          <span
                            key={tag}
                            className="text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </section>
                  )}

                  <section className="px-5 py-4 border-b border-gray-100">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-1.5">
                        <UserCog className="w-3 h-3 text-slate-400" />
                        <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                          Assignees ({assignees.length})
                        </span>
                      </div>
                    </div>
                    {assignees.length === 0 ? (
                      <p className="text-xs italic text-gray-400">Unassigned</p>
                    ) : (
                      <div className="space-y-2">
                        {assignees.map((u) => {
                          const initials = (u.name || u.email || "?")
                            .split(/\s+/)
                            .map((p) => p[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase();
                          return (
                            <div
                              key={u._id}
                              className="flex items-center gap-2.5"
                            >
                              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-slate-500 to-slate-700 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                                {initials}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-slate-800 truncate">
                                  {u.name || u.email}
                                </p>
                                {u.email && u.name && (
                                  <p className="text-[10px] text-gray-400 truncate">
                                    {u.email}
                                  </p>
                                )}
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

                  {(t.source?.emailFrom ||
                    t.source?.emailSubject ||
                    t.source?.documentUrl) && (() => {
                    const isSyncedByUser =
                      currentUser?.email &&
                      t.source?.syncedByEmail &&
                      currentUser.email.toLowerCase() ===
                        t.source.syncedByEmail.toLowerCase();
                    return (
                      <section className="px-5 py-4 border-b border-gray-100">
                        <div className="flex items-center gap-1.5 mb-2">
                          <Mail className="w-3 h-3 text-slate-400" />
                          <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                            Source email
                          </span>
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
                                  <span className="font-medium text-slate-700 truncate">
                                    {t.source.emailFrom}
                                  </span>
                                </>
                              )}
                              {t.source.emailDate && (
                                <>
                                  <span className="text-gray-400">Date</span>
                                  <span className="text-slate-600">
                                    {new Date(
                                      t.source.emailDate
                                    ).toLocaleDateString("en-IN", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    })}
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
                                <div className="px-3 pb-3 text-xs text-red-600">
                                  {emailBodyError}
                                </div>
                              ) : emailBody?.body ? (
                                <pre className="px-3 pb-3 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap break-words font-sans max-h-72 overflow-y-auto">
                                  {emailBody.body}
                                </pre>
                              ) : (
                                <div className="px-3 pb-3 text-xs text-gray-400 italic">
                                  No content available.
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </section>
                    );
                  })()}

                  <section className="px-5 py-4">
                    <div className="flex items-center gap-1.5 mb-2">
                      <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                        Details
                      </span>
                    </div>
                    <div className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-2 text-xs">
                      <span className="text-gray-400">Group head</span>
                      <span className="text-slate-700 font-medium">
                        {t.groupHead?.name || "—"}
                      </span>

                      <span className="text-gray-400">Task type</span>
                      <span className="text-slate-700">
                        {t.taskType || "—"}
                      </span>

                      {typeof t.confidence === "number" && (
                        <>
                          <span className="text-gray-400">Confidence</span>
                          <span className="text-slate-700">
                            {t.confidence} / 100
                          </span>
                        </>
                      )}

                      {t.assignment?.method && (
                        <>
                          <span className="text-gray-400">Routed by</span>
                          <span className="text-slate-700 font-mono text-[10px]">
                            {t.assignment.method}
                          </span>
                        </>
                      )}

                      {t.createdAt && (
                        <>
                          <span className="text-gray-400">Created</span>
                          <span className="text-slate-600">
                            {new Date(t.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </>
                      )}
                    </div>
                  </section>
                </div>

                <div className="flex items-center gap-2 px-5 py-3 border-t border-gray-100 bg-slate-50/50">
                  <button
                    onClick={() => {
                      openEdit(t);
                      setDrawerTask(null);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 py-2 bg-gradient-to-r from-green-800 to-green-700 hover:from-green-700 hover:to-green-600 text-white text-sm font-semibold rounded-lg shadow transition-all"
                  >
                    <UserCog className="w-4 h-4" /> Edit
                  </button>
                </div>
              </aside>
            </div>
          );
        })()}

      {/* ── Edit Modal ─────────────────────────────────────────────────────── */}
      {editTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="text-sm font-bold text-slate-900">Edit Task</h3>
              <button
                onClick={() => setEditTask(null)}
                className="p-1.5 hover:bg-gray-100 rounded-lg transition-all"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <p className="text-xs text-gray-400 truncate">{editTask.title}</p>

              {editError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />{" "}
                  {editError}
                </div>
              )}

              {/* Assigned To — multi-select */}
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">
                  Assigned To{" "}
                  <span className="text-gray-400">
                    ({(editForm.assignedUsers || []).length} selected)
                  </span>
                </label>
                <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-xl divide-y divide-gray-50">
                  {teamMembers.length === 0 && (
                    <p className="text-xs text-gray-400 italic px-3.5 py-2.5">
                      No team members available.
                    </p>
                  )}
                  {teamMembers.map((u) => {
                    const checked = (editForm.assignedUsers || []).includes(
                      u._id
                    );
                    return (
                      <label
                        key={u._id}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-sm hover:bg-gray-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleEditAssignee(u._id)}
                          className="w-4 h-4 accent-green-600"
                        />
                        <span className="flex-1 text-slate-700">{u.name}</span>
                        <span className="text-[10px] uppercase tracking-wider text-gray-400">
                          {u.role?.replace(/_/g, " ")}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Due Date */}
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">
                  Due Date
                  {editTask?.taskType === "meeting" && (
                    <span className="ml-1.5 text-[10px] font-normal text-gray-400 italic">
                      (optional for meetings)
                    </span>
                  )}
                </label>
                <input
                  type="date"
                  value={editForm.dueDate}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, dueDate: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500"
                />
              </div>

              {/* Status */}
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">
                  Status
                </label>
                <select
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, status: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500"
                >
                  {ALL_STATUSES.slice(1).map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Priority */}
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">
                  Priority
                </label>
                <select
                  value={editForm.priority}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, priority: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  onClick={handleSaveEdit}
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-green-800 to-green-700 hover:from-green-700 hover:to-green-600 text-white text-sm font-semibold rounded-xl shadow transition-all disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Saving…
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </button>
                <button
                  onClick={() => setEditTask(null)}
                  className="px-4 py-2.5 text-sm font-medium text-gray-500 hover:text-slate-700 hover:bg-gray-100 rounded-xl transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GroupHeadTasksPage() {
  return (
    <Suspense>
      <GroupHeadTasksContent />
    </Suspense>
  );
}
