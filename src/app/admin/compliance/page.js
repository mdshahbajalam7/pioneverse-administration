"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Search,
  User,
  Clock,
  CheckCircle2,
  XCircle,
  Edit3,
  AlertTriangle,
  FileText,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { auditService } from "../../../services/auditService";

// ── Action display config ────────────────────────────────────────────────────
const ACTION_CONFIG = {
  task_approved:       { label: "Task Approved",        icon: CheckCircle2, color: "text-green-600",  bg: "bg-green-100",  type: "approve" },
  task_rejected:       { label: "Task Rejected",        icon: XCircle,      color: "text-red-600",    bg: "bg-red-100",    type: "reject"  },
  task_edited:         { label: "Task Edited",          icon: Edit3,        color: "text-slate-600",  bg: "bg-slate-100",  type: "edit"    },
  task_status_changed: { label: "Task Status Changed",  icon: RefreshCw,    color: "text-blue-600",   bg: "bg-blue-100",   type: "status"  },
  user_invited:        { label: "User Invited",         icon: User,         color: "text-purple-600", bg: "bg-purple-100", type: "user"    },
  user_updated:        { label: "User Updated",         icon: Edit3,        color: "text-slate-600",  bg: "bg-slate-100",  type: "edit"    },
  user_deactivated:    { label: "User Deactivated",     icon: XCircle,      color: "text-red-600",    bg: "bg-red-100",    type: "reject"  },
  user_reactivated:    { label: "User Reactivated",     icon: CheckCircle2, color: "text-green-600",  bg: "bg-green-100",  type: "approve" },
  config_updated:      { label: "Config Updated",       icon: Edit3,        color: "text-slate-600",  bg: "bg-slate-100",  type: "config"  },
  gmail_connected:     { label: "Gmail Connected",      icon: CheckCircle2, color: "text-green-600",  bg: "bg-green-100",  type: "approve" },
  gmail_disconnected:  { label: "Gmail Disconnected",   icon: XCircle,      color: "text-red-600",    bg: "bg-red-100",    type: "reject"  },
  mom_processed:       { label: "MoM Processed",        icon: FileText,     color: "text-blue-600",   bg: "bg-blue-100",   type: "status"  },
};

const ROLE_FILTERS = [
  { key: "",           label: "All Roles" },
  { key: "team_lead",  label: "Team Lead" },
  { key: "engineer",   label: "Engineer" },
  { key: "group_head", label: "Group Head" },
  { key: "admin",      label: "Admin" },
  { key: "super_admin",label: "Super Admin" },
];

function SkeletonRow() {
  return (
    <div className="flex items-start gap-4 px-6 py-4 animate-pulse">
      <div className="w-9 h-9 bg-gray-100 rounded-xl flex-shrink-0 mt-0.5" />
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-gray-100 rounded w-3/4" />
        <div className="h-2.5 bg-gray-100 rounded w-1/2" />
      </div>
      <div className="h-3 bg-gray-100 rounded w-28 flex-shrink-0" />
    </div>
  );
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) +
    " · " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

const PAGE_SIZE = 15;

export default function CompliancePage() {
  const [logs,       setLogs]       = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const [search,     setSearch]     = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page,       setPage]       = useState(1);

  // Debounce search
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  // Reset to page 1 when filters change
  useEffect(() => { setPage(1); }, [debouncedSearch, roleFilter]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await auditService.getLogs({
        search: debouncedSearch || undefined,
        role:   roleFilter     || undefined,
        page,
        limit:  PAGE_SIZE,
      });
      if (resp.success) {
        setLogs(resp.data);
        setPagination(resp.pagination);
      }
    } catch (e) {
      setError(e.response?.data?.message || "Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, roleFilter, page]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Compliance</h1>
          <p className="text-sm text-gray-500 mt-1">Full audit trail</p>
        </div>
        <div className="flex items-center gap-4 p-4 bg-blue-50 border border-blue-200 rounded-2xl shadow-sm">
          <div className="w-9 h-9 bg-blue-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-blue-500/30">
            <FileText className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Total Events</p>
            <p className="text-sm font-bold text-slate-900">
              {loading ? "—" : pagination.total.toLocaleString()}
            </p>
            <p className="text-xs text-gray-500">All-time audit records</p>
          </div>
        </div>
      </div>

      {/* Audit trail */}
      <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="px-6 py-5 border-b border-gray-100 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Audit Trail</h2>
            <span className="text-xs text-gray-400">
              {loading ? "Loading…" : `${pagination.total} total entries`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search actor or target…"
                className="w-full pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-400 placeholder:text-gray-400"
              />
            </div>

            {/* Role filter pills */}
            <div className="flex items-center gap-1 flex-wrap">
              {ROLE_FILTERS.map(f => (
                <button
                  key={f.key}
                  onClick={() => setRoleFilter(f.key)}
                  className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg transition-all ${
                    roleFilter === f.key
                      ? "bg-green-800 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center justify-between px-6 py-4 bg-red-50 border-b border-red-100">
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
            </div>
            <button
              onClick={fetchLogs}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 rounded-lg transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        )}

        {/* Rows */}
        <div className="divide-y divide-gray-100 min-h-[200px]">
          {loading ? (
            Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center mb-3">
                <FileText className="w-5 h-5 text-gray-400" />
              </div>
              <p className="text-sm font-semibold text-slate-700">No audit events found</p>
              <p className="text-xs text-gray-400 mt-1">
                {search || roleFilter ? "Try different filters" : "Events will appear here as actions are taken"}
              </p>
            </div>
          ) : (
            logs.map(log => {
              const cfg  = ACTION_CONFIG[log.action] || {
                label: log.action,
                icon: FileText,
                color: "text-gray-600",
                bg: "bg-gray-100",
              };
              const Icon = cfg.icon;
              return (
                <div key={log._id} className="flex items-start gap-4 px-6 py-4 hover:bg-slate-50/50 transition-all">
                  <div className={`w-9 h-9 ${cfg.bg} rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5`}>
                    <Icon className={`w-4 h-4 ${cfg.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <span className="text-xs font-bold text-slate-900">{cfg.label}</span>
                      <span className="text-[10px] text-gray-400">by</span>
                      <span className="text-xs font-semibold text-slate-700">{log.actor?.name || "System"}</span>
                      {log.actor?.role && (
                        <span className="text-[10px] font-medium text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                          {log.actor.role.replace("_", " ")}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 truncate">{log.target || "—"}</p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Clock className="w-3 h-3 text-gray-300" />
                    <span className="text-[11px] text-gray-400 whitespace-nowrap">{formatDate(log.createdAt)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {!loading && pagination.pages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-slate-50/40">
            <p className="text-xs text-gray-400">
              Page {pagination.page} of {pagination.pages} &nbsp;·&nbsp; {pagination.total} entries
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-30 transition-all"
              >
                <ChevronLeft className="w-4 h-4 text-gray-600" />
              </button>
              {Array.from({ length: pagination.pages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === pagination.pages || Math.abs(p - page) <= 2)
                .reduce((acc, p, idx, arr) => {
                  if (idx > 0 && p - arr[idx - 1] > 1) acc.push("…");
                  acc.push(p);
                  return acc;
                }, [])
                .map((p, i) =>
                  p === "…" ? (
                    <span key={`ellipsis-${i}`} className="px-1.5 text-xs text-gray-400">…</span>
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
                onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                disabled={page >= pagination.pages}
                className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-30 transition-all"
              >
                <ChevronRight className="w-4 h-4 text-gray-600" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
