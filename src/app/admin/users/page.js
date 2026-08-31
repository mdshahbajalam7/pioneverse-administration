"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  UserPlus, Search, RefreshCw, AlertCircle, Mail,
  Edit3, Key, XCircle, CheckCircle2, ChevronLeft,
  ChevronRight, X, Eye, EyeOff, Send, MoreHorizontal,
  AlertTriangle, CalendarCheck, CalendarX,
} from "lucide-react";
import { userService } from "../../../services/userService";

const ROLE_CONFIG = {
  super_admin: { label: "Super Admin", color: "text-purple-800", bg: "bg-purple-100" },
  admin:       { label: "Admin",       color: "text-green-900",  bg: "bg-green-200"  },
  group_head:  { label: "Group Head",  color: "text-emerald-700",bg: "bg-emerald-100"},
  team_lead:   { label: "Team Lead",   color: "text-green-700",  bg: "bg-green-100"  },
  engineer:    { label: "Engineer",   color: "text-teal-700",   bg: "bg-teal-100"   },
};

const ACCOUNT_STATUS = {
  active:  { label: "Active",   color: "text-green-700",  bg: "bg-green-100",  dot: "bg-green-400"  },
  pending: { label: "Pending",  color: "text-yellow-700", bg: "bg-yellow-100", dot: "bg-yellow-400 animate-pulse" },
};

const PAGE_SIZE = 15;

function initials(name = "") {
  return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
}

function formatDate(d) {
  if (!d) return "Never";
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 px-6 py-4 animate-pulse">
      <div className="w-10 h-10 bg-gray-100 rounded-xl flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-gray-100 rounded w-1/3" />
        <div className="h-2.5 bg-gray-100 rounded w-1/2" />
      </div>
      <div className="w-16 h-5 bg-gray-100 rounded-full" />
    </div>
  );
}

// ── Modal wrapper ────────────────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg transition-all">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
        <div className="px-6 py-5 space-y-4">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="text-xs font-medium text-gray-500 mb-1.5 block">{label}</label>
      {children}
    </div>
  );
}

const inputCls = "w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500 placeholder:text-gray-400";
const selectCls = "w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500";

export default function UsersPage() {
  // ── list state ────────────────────────────────────────────────────────────
  const [users,      setUsers]      = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [isLoading,  setIsLoading]  = useState(true);
  const [error,      setError]      = useState(null);
  const [search,     setSearch]     = useState("");
  const [page,       setPage]       = useState(1);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // ── filters ───────────────────────────────────────────────────────────────
  const [statusFilter,  setStatusFilter]  = useState("all"); // all | active | pending | inactive
  const [outlookFilter, setOutlookFilter] = useState("all"); // all | synced | not_synced
  const [roleFilter,    setRoleFilter]    = useState("");    // "" | super_admin | admin | group_head | team_lead | engineer

  // ── stats ─────────────────────────────────────────────────────────────────
  const [stats, setStats] = useState({ total: 0, active: 0, pending: 0, inactive: 0, outlookSynced: 0 });

  // ── group heads for dropdowns ─────────────────────────────────────────────
  const [groupHeads, setGroupHeads] = useState([]);

  // ── invite modal ──────────────────────────────────────────────────────────
  const [showInvite,  setShowInvite]  = useState(false);
  const [inviteForm,  setInviteForm]  = useState({ name: "", email: "", role: "team_lead", department: "", reportsTo: "" });
  const [isInviting,  setIsInviting]  = useState(false);
  const [inviteError, setInviteError] = useState(null);
  const [inviteDone,  setInviteDone]  = useState(false);

  // ── edit modal ────────────────────────────────────────────────────────────
  const [editUser,    setEditUser]    = useState(null); // user object
  const [editForm,    setEditForm]    = useState({});
  const [isSaving,    setIsSaving]    = useState(false);
  const [editError,   setEditError]   = useState(null);

  // ── password modal ────────────────────────────────────────────────────────
  const [pwUser,      setPwUser]      = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [showPw,      setShowPw]      = useState(false);
  const [isSavingPw,  setIsSavingPw]  = useState(false);
  const [pwError,     setPwError]     = useState(null);
  const [pwDone,      setPwDone]      = useState(false);

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  // load group heads once
  useEffect(() => {
    userService.getUsers({ role: "group_head", limit: 100 })
      .then(r => setGroupHeads(r.data || []))
      .catch(() => {});
  }, []);

  // reset to page 1 whenever filters/search change
  useEffect(() => { setPage(1); }, [statusFilter, outlookFilter, roleFilter, debouncedSearch]);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = { search: debouncedSearch || undefined, page, limit: PAGE_SIZE };

      // status filter
      if (statusFilter === "active")   { params.isActive = true;  params.accountStatus = "active";  }
      if (statusFilter === "pending")  { params.isActive = true;  params.accountStatus = "pending"; }
      if (statusFilter === "inactive") { params.isActive = false; }

      // outlook filter
      if (outlookFilter === "synced")     params.outlookSynced = true;
      if (outlookFilter === "not_synced") params.outlookSynced = false;

      // role filter
      if (roleFilter) params.role = roleFilter;

      const resp = await userService.getUsers(params);
      setUsers(resp.data);
      setPagination(resp.pagination);
    } catch (e) {
      setError(e.response?.data?.message || "Failed to load users");
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, page, statusFilter, outlookFilter, roleFilter]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // fetch counts for stats
  useEffect(() => {
    Promise.all([
      userService.getUsers({ limit: 1 }),
      userService.getUsers({ limit: 1, isActive: true,  accountStatus: "active"  }),
      userService.getUsers({ limit: 1, isActive: true,  accountStatus: "pending" }),
      userService.getUsers({ limit: 1, isActive: false }),
      userService.getUsers({ limit: 1, outlookSynced: true }),
    ]).then(([all, active, pending, inactive, synced]) => {
      setStats({
        total:         all.pagination?.total     || 0,
        active:        active.pagination?.total  || 0,
        pending:       pending.pagination?.total || 0,
        inactive:      inactive.pagination?.total || 0,
        outlookSynced: synced.pagination?.total  || 0,
      });
    }).catch(() => {});
  }, [users]); // re-run when users list changes (after invite/edit)

  // ── invite ────────────────────────────────────────────────────────────────
  async function handleInvite() {
    if (!inviteForm.name.trim() || !inviteForm.email.trim()) return;
    setIsInviting(true);
    setInviteError(null);
    try {
      await userService.inviteUser(inviteForm);
      setInviteDone(true);
      setInviteForm({ name: "", email: "", role: "team_lead", department: "", reportsTo: "" });
      fetchUsers();
      setTimeout(() => { setInviteDone(false); setShowInvite(false); }, 1500);
    } catch (e) {
      setInviteError(e.response?.data?.message || "Failed to send invitation");
    } finally {
      setIsInviting(false);
    }
  }

  // ── edit ──────────────────────────────────────────────────────────────────
  function openEdit(u) {
    setEditUser(u);
    setEditForm({ name: u.name, email: u.email, role: u.role, department: u.department || "", reportsTo: u.reportsTo?._id || "" });
    setEditError(null);
  }

  async function handleSaveEdit() {
    setIsSaving(true);
    setEditError(null);
    try {
      await userService.updateUser(editUser._id, editForm);
      setEditUser(null);
      fetchUsers();
    } catch (e) {
      setEditError(e.response?.data?.message || "Failed to save changes");
    } finally {
      setIsSaving(false);
    }
  }

  // ── password reset ────────────────────────────────────────────────────────
  function openPasswordReset(u) {
    setPwUser(u);
    setNewPassword("");
    setShowPw(false);
    setPwError(null);
    setPwDone(false);
  }

  async function handleSavePassword() {
    if (newPassword.length < 6) { setPwError("Minimum 6 characters"); return; }
    setIsSavingPw(true);
    setPwError(null);
    try {
      await userService.resetPassword(pwUser._id, newPassword);
      setPwDone(true);
      setTimeout(() => { setPwUser(null); setPwDone(false); }, 1500);
    } catch (e) {
      setPwError(e.response?.data?.message || "Failed to update password");
    } finally {
      setIsSavingPw(false);
    }
  }

  // ── action menu ───────────────────────────────────────────────────────────
  const [openMenu,     setOpenMenu]     = useState(null); // userId or null
  const [confirmAction, setConfirmAction] = useState(null); // { user, type: 'deactivate'|'reactivate' }
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    }
    if (openMenu) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openMenu]);

  // ── toggle active/inactive ────────────────────────────────────────────────
  async function handleToggleStatus(u) {
    try {
      if (u.isActive) {
        await userService.deactivateUser(u._id);
      } else {
        await userService.updateUser(u._id, { isActive: true });
      }
      fetchUsers();
    } catch (e) {
      alert(e.response?.data?.message || "Failed to update status");
    }
  }

  async function handleConfirmedAction() {
    if (!confirmAction) return;
    await handleToggleStatus(confirmAction.user);
    setConfirmAction(null);
  }

  async function handleResendInvite(userId) {
    try {
      await userService.resendInvite(userId);
    } catch (e) {
      alert(e.response?.data?.message || "Failed to resend");
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          <p className="text-sm text-gray-500 mt-1">Invite, edit, and manage team accounts</p>
        </div>
        <button
          onClick={() => { setShowInvite(true); setInviteError(null); setInviteDone(false); }}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-green-800 to-green-700 hover:from-green-700 hover:to-green-600 text-white text-sm font-semibold rounded-xl shadow-lg transition-all"
        >
          <UserPlus className="w-4 h-4" />
          Invite User
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Total",          value: stats.total,         cls: "text-slate-900",  bg: "bg-white"       },
          { label: "Active",         value: stats.active,        cls: "text-green-700",  bg: "bg-green-50"    },
          { label: "Pending",        value: stats.pending,       cls: "text-yellow-700", bg: "bg-yellow-50"   },
          { label: "Inactive",       value: stats.inactive,      cls: "text-gray-500",   bg: "bg-gray-50"     },
          { label: "Outlook Synced", value: stats.outlookSynced, cls: "text-blue-700",   bg: "bg-blue-50"     },
        ].map(s => (
          <div key={s.label} className={`${s.bg} border border-gray-200/50 rounded-2xl p-4 text-center shadow-sm`}>
            <div className={`text-2xl font-bold ${s.cls}`}>{s.value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name or email…"
              className="w-full pl-11 pr-4 py-3 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-400 placeholder:text-gray-400 shadow-sm"
            />
          </div>
          <button onClick={fetchUsers} className="p-3 border border-gray-200 bg-white rounded-xl hover:bg-gray-50 shadow-sm transition-all" title="Refresh">
            <RefreshCw className={`w-4 h-4 text-gray-500 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Filter pills */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status filter */}
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
            {[
              { key: "all",      label: "All"      },
              { key: "active",   label: "Active"   },
              { key: "pending",  label: "Pending"  },
              { key: "inactive", label: "Inactive" },
            ].map(f => (
              <button
                key={f.key}
                onClick={() => setStatusFilter(f.key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  statusFilter === f.key
                    ? "bg-green-800 text-white shadow-sm"
                    : "text-gray-500 hover:text-slate-700 hover:bg-gray-100"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Outlook sync filter */}
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
            {[
              { key: "all",       label: "All Outlook",  icon: null              },
              { key: "synced",    label: "Synced",        icon: <CalendarCheck className="w-3 h-3" /> },
              { key: "not_synced",label: "Not Synced",    icon: <CalendarX className="w-3 h-3" />     },
            ].map(f => (
              <button
                key={f.key}
                onClick={() => setOutlookFilter(f.key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  outlookFilter === f.key
                    ? f.key === "synced"
                      ? "bg-blue-600 text-white shadow-sm"
                      : f.key === "not_synced"
                        ? "bg-orange-500 text-white shadow-sm"
                        : "bg-slate-700 text-white shadow-sm"
                    : "text-gray-500 hover:text-slate-700 hover:bg-gray-100"
                }`}
              >
                {f.icon}{f.label}
              </button>
            ))}
          </div>

          {/* Role filter */}
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 shadow-sm flex-wrap">
            {[
              { key: "",            label: "All Roles"   },
              { key: "super_admin", label: "Super Admin" },
              // { key: "admin",       label: "Admin"       },
              { key: "group_head",  label: "Group Head"  },
              { key: "team_lead",   label: "Team Lead"   },
              { key: "engineer",    label: "Engineer"    },
            ].map(f => (
              <button
                key={f.key}
                onClick={() => setRoleFilter(f.key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  roleFilter === f.key
                    ? "bg-slate-800 text-white shadow-sm"
                    : "text-gray-500 hover:text-slate-700 hover:bg-gray-100"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Clear filters button — shown only when any filter is active */}
          {(statusFilter !== "all" || outlookFilter !== "all" || roleFilter !== "") && (
            <button
              onClick={() => { setStatusFilter("all"); setOutlookFilter("all"); setRoleFilter(""); }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-400 hover:text-red-500 hover:bg-red-50 border border-gray-200 rounded-xl transition-all"
            >
              <X className="w-3 h-3" /> Clear filters
            </button>
          )}
        </div>
      </div>

      {/* User list */}
      <div className="bg-white border border-gray-200/50 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            All Users
            {!isLoading && <span className="ml-1.5 text-gray-400 font-normal">({pagination.total})</span>}
          </h2>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-4 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        )}

        <div className="divide-y divide-gray-100 pb-24">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)
          ) : users.length === 0 ? (
            <div className="text-center py-12 text-sm text-gray-400">No users found.</div>
          ) : (
            users.map(u => {
              const r  = ROLE_CONFIG[u.role] || { label: u.role, color: "text-gray-700", bg: "bg-gray-100" };
              const as = u.isActive
                ? (ACCOUNT_STATUS[u.accountStatus] || ACCOUNT_STATUS.pending)
                : { label: "Inactive", color: "text-gray-500", bg: "bg-gray-100", dot: "bg-gray-300" };

              return (
                <div key={u._id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50/60 transition-all group">
                  {/* Avatar */}
                  <div className="w-10 h-10 bg-gradient-to-br from-green-700 to-green-900 rounded-xl flex items-center justify-center flex-shrink-0 shadow">
                    <span className="text-xs font-bold text-white">{initials(u.name)}</span>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-slate-900">{u.name}</p>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${r.color} ${r.bg}`}>{r.label}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 ${as.color} ${as.bg}`}>
                        <span className={`w-1.5 h-1.5 rounded-full inline-block ${as.dot}`} />
                        {as.label}
                      </span>
                      {u.outlookSynced ? (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 text-blue-700 bg-blue-100">
                          <CalendarCheck className="w-3 h-3" /> Outlook Synced
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 text-gray-400 bg-gray-100">
                          <CalendarX className="w-3 h-3" /> Not Synced
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {u.email}
                      {u.department ? ` · ${u.department}` : ""}
                      {u.reportsTo?.name ? ` · Reports to ${u.reportsTo.name}` : ""}
                    </p>
                    <p className="text-[11px] text-gray-300 mt-0.5">Last login: {formatDate(u.lastLogin)}</p>
                  </div>

                  {/* ⋯ Action menu */}
                  <div className="relative flex-shrink-0" ref={openMenu === u._id ? menuRef : null}>
                    <button
                      onClick={() => setOpenMenu(v => v === u._id ? null : u._id)}
                      className="p-2 rounded-xl hover:bg-gray-100 text-gray-400 hover:text-slate-700 transition-all opacity-0 group-hover:opacity-100"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {openMenu === u._id && (
                      <div className="absolute right-0 top-full mt-1 z-20 w-44 bg-white rounded-xl shadow-xl border border-gray-100 py-1 text-sm">
                        <button
                          onClick={() => { openEdit(u); setOpenMenu(null); }}
                          className="flex items-center gap-2.5 w-full px-3.5 py-2 hover:bg-gray-50 text-slate-700"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-gray-400" /> Edit Details
                        </button>
                        <button
                          onClick={() => { openPasswordReset(u); setOpenMenu(null); }}
                          className="flex items-center gap-2.5 w-full px-3.5 py-2 hover:bg-gray-50 text-slate-700"
                        >
                          <Key className="w-3.5 h-3.5 text-gray-400" /> Reset Password
                        </button>
                        {(u.accountStatus === "pending" || !u.lastLogin) && u.isActive && (
                          <button
                            onClick={() => { handleResendInvite(u._id); setOpenMenu(null); }}
                            className="flex items-center gap-2.5 w-full px-3.5 py-2 hover:bg-gray-50 text-slate-700"
                          >
                            <Send className="w-3.5 h-3.5 text-gray-400" /> Resend Invite
                          </button>
                        )}
                        <div className="my-1 border-t border-gray-100" />
                        {u.isActive ? (
                          <button
                            onClick={() => { setConfirmAction({ user: u, type: "deactivate" }); setOpenMenu(null); }}
                            className="flex items-center gap-2.5 w-full px-3.5 py-2 hover:bg-red-50 text-red-600"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Deactivate
                          </button>
                        ) : (
                          <button
                            onClick={() => { setConfirmAction({ user: u, type: "reactivate" }); setOpenMenu(null); }}
                            className="flex items-center gap-2.5 w-full px-3.5 py-2 hover:bg-green-50 text-green-700"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Reactivate
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {!isLoading && users.length > 0 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-slate-50/40">
            <p className="text-xs text-gray-400">
              Page {pagination.page} of {pagination.pages} · {pagination.total} users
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
                .filter(p => p === 1 || p === pagination.pages || Math.abs(p - page) <= 1)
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
                      className={`min-w-[28px] h-7 px-1.5 text-xs font-medium rounded-lg transition-all ${page === p ? "bg-green-800 text-white" : "hover:bg-gray-200 text-gray-600"}`}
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

      {/* ── Invite Modal ───────────────────────────────────────────────────── */}
      {showInvite && (
        <Modal title="Invite New User" onClose={() => setShowInvite(false)}>
          {inviteError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {inviteError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Field label="Full name *">
                <input type="text" value={inviteForm.name} onChange={e => setInviteForm(f => ({ ...f, name: e.target.value }))} placeholder="Jane Doe" className={inputCls} />
              </Field>
            </div>
            <div className="col-span-2">
              <Field label="Email address *">
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="email" value={inviteForm.email} onChange={e => setInviteForm(f => ({ ...f, email: e.target.value }))} placeholder="jane@strudcom.com" className={`${inputCls} pl-9`} />
                </div>
              </Field>
            </div>
            <Field label="Role *">
              <select value={inviteForm.role} onChange={e => setInviteForm(f => ({ ...f, role: e.target.value }))} className={selectCls}>
                <option value="team_lead">Team Lead</option>
                <option value="engineer">Engineer</option>
                <option value="group_head">Group Head</option>
                <option value="admin">Admin</option>
              </select>
            </Field>
            <Field label="Department">
              <input type="text" value={inviteForm.department} onChange={e => setInviteForm(f => ({ ...f, department: e.target.value }))} placeholder="Engineering" className={inputCls} />
            </Field>
            <div className="col-span-2">
              <Field label="Reports to (Group Head)">
                <select value={inviteForm.reportsTo} onChange={e => setInviteForm(f => ({ ...f, reportsTo: e.target.value }))} className={selectCls}>
                  <option value="">— None —</option>
                  {groupHeads.map(u => <option key={u._id} value={u._id}>{u.name}</option>)}
                </select>
              </Field>
            </div>
          </div>

          <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700">
            <span className="font-semibold">Default password</span> will be set to the user's email address. They can change it after first login. A login invitation email will be sent.
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={handleInvite}
              disabled={!inviteForm.name.trim() || !inviteForm.email.trim() || isInviting || inviteDone}
              className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl shadow transition-all disabled:opacity-50 ${inviteDone ? "bg-green-500 text-white" : "bg-gradient-to-r from-slate-800 to-slate-900 text-white"}`}
            >
              {isInviting ? <RefreshCw className="w-4 h-4 animate-spin" /> : inviteDone ? <CheckCircle2 className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
              {isInviting ? "Sending…" : inviteDone ? "Invitation Sent!" : "Send Invitation"}
            </button>
            <button onClick={() => setShowInvite(false)} className="px-4 py-2.5 text-sm text-gray-500 hover:text-slate-700 hover:bg-gray-100 rounded-xl transition-all">
              Cancel
            </button>
          </div>
        </Modal>
      )}

      {/* ── Edit Modal ─────────────────────────────────────────────────────── */}
      {editUser && (
        <Modal title={`Edit — ${editUser.name}`} onClose={() => setEditUser(null)}>
          {editError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {editError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Field label="Full name">
                <input type="text" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} className={inputCls} />
              </Field>
            </div>
            <div className="col-span-2">
              <Field label="Email address">
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="email" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} className={`${inputCls} pl-9`} />
                </div>
              </Field>
            </div>
            <Field label="Role">
              <select value={editForm.role} onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))} className={selectCls}>
                <option value="team_lead">Team Lead</option>
                <option value="engineer">Engineer</option>
                <option value="group_head">Group Head</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </Field>
            <Field label="Department">
              <input type="text" value={editForm.department} onChange={e => setEditForm(f => ({ ...f, department: e.target.value }))} placeholder="Engineering" className={inputCls} />
            </Field>
            <div className="col-span-2">
              <Field label="Reports to (Group Head)">
                <select value={editForm.reportsTo} onChange={e => setEditForm(f => ({ ...f, reportsTo: e.target.value }))} className={selectCls}>
                  <option value="">— None —</option>
                  {groupHeads.map(u => <option key={u._id} value={u._id}>{u.name}</option>)}
                </select>
              </Field>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={handleSaveEdit}
              disabled={isSaving}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-green-800 to-green-700 hover:from-green-700 hover:to-green-600 text-white text-sm font-semibold rounded-xl shadow transition-all disabled:opacity-50"
            >
              {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              {isSaving ? "Saving…" : "Save Changes"}
            </button>
            <button onClick={() => setEditUser(null)} className="px-4 py-2.5 text-sm text-gray-500 hover:text-slate-700 hover:bg-gray-100 rounded-xl transition-all">
              Cancel
            </button>
          </div>
        </Modal>
      )}

      {/* ── Confirm Dialog ─────────────────────────────────────────────────── */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-xl flex-shrink-0 ${confirmAction.type === "deactivate" ? "bg-red-50" : "bg-green-50"}`}>
                <AlertTriangle className={`w-5 h-5 ${confirmAction.type === "deactivate" ? "text-red-500" : "text-green-600"}`} />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {confirmAction.type === "deactivate" ? "Deactivate User?" : "Reactivate User?"}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {confirmAction.type === "deactivate"
                    ? <>Are you sure you want to deactivate <span className="font-semibold text-slate-700">{confirmAction.user.name}</span>? They will lose access immediately.</>
                    : <>Are you sure you want to reactivate <span className="font-semibold text-slate-700">{confirmAction.user.name}</span>? They will regain access.</>
                  }
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={handleConfirmedAction}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-xl text-white transition-all ${confirmAction.type === "deactivate" ? "bg-red-500 hover:bg-red-600" : "bg-green-700 hover:bg-green-600"}`}
              >
                {confirmAction.type === "deactivate" ? "Yes, Deactivate" : "Yes, Reactivate"}
              </button>
              <button
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2.5 text-sm text-gray-500 hover:text-slate-700 hover:bg-gray-100 rounded-xl transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Reset Password Modal ───────────────────────────────────────────── */}
      {pwUser && (
        <Modal title={`Reset Password — ${pwUser.name}`} onClose={() => setPwUser(null)}>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 space-y-0.5">
            <p><span className="font-semibold">Name:</span> {pwUser.name}</p>
            <p><span className="font-semibold">Email:</span> {pwUser.email}</p>
          </div>

          {pwError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {pwError}
            </div>
          )}

          <Field label="New password (min 6 characters)">
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className={`${inputCls} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPw(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-slate-600"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </Field>

          <p className="text-[11px] text-gray-400">
            The user can log in with this password immediately. They can change it from their profile.
          </p>

          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={handleSavePassword}
              disabled={newPassword.length < 6 || isSavingPw || pwDone}
              className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl shadow transition-all disabled:opacity-50 ${pwDone ? "bg-green-500 text-white" : "bg-gradient-to-r from-slate-800 to-slate-900 text-white"}`}
            >
              {isSavingPw ? <RefreshCw className="w-4 h-4 animate-spin" /> : pwDone ? <CheckCircle2 className="w-4 h-4" /> : <Key className="w-4 h-4" />}
              {isSavingPw ? "Saving…" : pwDone ? "Password Updated!" : "Set Password"}
            </button>
            <button onClick={() => setPwUser(null)} className="px-4 py-2.5 text-sm text-gray-500 hover:text-slate-700 hover:bg-gray-100 rounded-xl transition-all">
              Cancel
            </button>
          </div>
        </Modal>
      )}

    </div>
  );
}
