"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Bell,
  Play,
  RefreshCw,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  CalendarClock,
  CalendarCheck,
  TrendingUp,
  Mail,
  Loader2,
  ToggleLeft,
  ToggleRight,
  Info,
  SendHorizonal,
  UserCheck,
  Layers,
  KeyRound,
  Smartphone,
  ListTodo,
  Activity,
} from "lucide-react";
import { notificationService } from "../../../services/notificationService";
import { configService } from "../../../services/configService";

// ── helpers ──────────────────────────────────────────────────────────────────
function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const TYPE_META = {
  "2_day_reminder": {
    label: "2-Day Reminder",
    icon: CalendarClock,
    color: "text-blue-600",
    bg: "bg-blue-50",
    border: "border-blue-200",
    dot: "bg-blue-500",
  },
  same_day_reminder: {
    label: "Same-Day Reminder",
    icon: CalendarCheck,
    color: "text-orange-600",
    bg: "bg-orange-50",
    border: "border-orange-200",
    dot: "bg-orange-500",
  },
  overdue_reminder: {
    label: "Overdue Alert",
    icon: AlertCircle,
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-200",
    dot: "bg-red-500",
  },
  escalation: {
    label: "Escalation",
    icon: TrendingUp,
    color: "text-purple-600",
    bg: "bg-purple-50",
    border: "border-purple-200",
    dot: "bg-purple-500",
  },
};

const STATUS_META = {
  sent: { icon: CheckCircle2, color: "text-green-600", label: "Sent" },
  pending: { icon: Clock, color: "text-amber-500", label: "Pending" },
  failed: { icon: XCircle, color: "text-red-500", label: "Failed" },
};

// ── config toggle row ─────────────────────────────────────────────────────────
function ToggleRow({ label, desc, enabled, loading, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 border-b border-gray-100 last:border-0">
      <div>
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
      </div>
      <button
        onClick={() => onChange(!enabled)}
        disabled={loading}
        className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${
          enabled
            ? "bg-green-50 border-green-200 text-green-700"
            : "bg-gray-50 border-gray-200 text-gray-500"
        } disabled:opacity-50`}
      >
        {enabled ? (
          <ToggleRight className="w-4 h-4 text-green-500" />
        ) : (
          <ToggleLeft className="w-4 h-4 text-gray-400" />
        )}
        {enabled ? "Enabled" : "Disabled"}
      </button>
    </div>
  );
}

// ── main page ─────────────────────────────────────────────────────────────────
export default function NotificationEnginePage() {
  const [notifications, setNotifications] = useState([]);
  const [config, setConfig] = useState(null);
  const [health, setHealth] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [triggerResult, setTriggerResult] = useState(null); // null | { success, message, breakdown }
  const [configSaving, setConfigSaving] = useState(false);
  const [filter, setFilter] = useState("all"); // all | sent | failed

  // test send state
  const [testRoles, setTestRoles] = useState({ team_lead: true, group_head: false, admin: false });
  const [testType, setTestType] = useState("2_day_reminder");
  const [testSending, setTestSending] = useState(false);
  const [testResult, setTestResult] = useState(null); // null | { success, message }

  const fetchData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [notifRes, cfgRes, healthRes] = await Promise.all([
        notificationService.getNotifications({ limit: 50, scope: "system" }),
        configService.getConfig(),
        notificationService.getHealth(),
      ]);
      setNotifications(notifRes.data || []);
      setConfig(cfgRes.data?.notifications || cfgRes.notifications || null);
      setHealth(healthRes.data || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function handleTrigger() {
    setTriggering(true);
    setTriggerResult(null);
    try {
      const res = await notificationService.triggerReminders();
      setTriggerResult(res);
      // Refresh notification list after trigger
      const notifRes = await notificationService.getNotifications({ limit: 50, scope: "system" });
      setNotifications(notifRes.data || []);
    } catch (err) {
      setTriggerResult({
        success: false,
        message: err?.response?.data?.message || err.message || "Trigger failed",
      });
    } finally {
      setTriggering(false);
    }
  }

  async function handleConfigToggle(key, value) {
    if (!config) return;
    setConfigSaving(true);
    try {
      const updated = { ...config, [key]: value };
      await configService.updateConfig({ notifications: updated });
      setConfig(updated);
    } catch (err) {
      console.error(err);
    } finally {
      setConfigSaving(false);
    }
  }

  async function handleSendTest(e) {
    e.preventDefault();
    const roles = Object.entries(testRoles).filter(([, v]) => v).map(([k]) => k);
    if (!roles.length) return;
    setTestSending(true);
    setTestResult(null);
    try {
      const res = await notificationService.sendTest({ roles, type: testType });
      setTestResult(res);
      // Refresh the delivery log so the new test entries appear
      const notifRes = await notificationService.getNotifications({ limit: 50, scope: "system" });
      setNotifications(notifRes.data || []);
    } catch (err) {
      setTestResult({
        success: false,
        message: err?.response?.data?.message || err.message || "Send failed",
      });
    } finally {
      setTestSending(false);
    }
  }

  const filteredNotifications = notifications.filter((n) => {
    if (filter === "all") return true;
    return n.status === filter;
  });

  const counts = {
    total: notifications.length,
    sent: notifications.filter((n) => n.status === "sent").length,
    failed: notifications.filter((n) => n.status === "failed").length,
    pending: notifications.filter((n) => n.status === "pending").length,
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Page header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-green-600" />
            Notification Engine
          </h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Trigger reminders, inspect delivery logs, and manage notification settings.
          </p>
        </div>
        <button
          onClick={fetchData}
          disabled={loadingData}
          className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-500 border border-gray-200 rounded-xl hover:bg-slate-50 transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Left column ── */}
        <div className="lg:col-span-2 space-y-5">

          {/* Trigger panel */}
          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-green-50 border border-green-100 flex items-center justify-center">
                <Play className="w-4 h-4 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Trigger Reminder Run</p>
                <p className="text-xs text-gray-400">Processes all eligible tasks now</p>
              </div>
              <button
                onClick={handleTrigger}
                disabled={triggering}
                className="ml-auto flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white text-sm font-semibold rounded-xl shadow-md shadow-green-600/20 transition-all disabled:opacity-60"
              >
                {triggering ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                {triggering ? "Running..." : "Run Now"}
              </button>
            </div>

            {/* What this does */}
            <div className="px-5 py-3 bg-slate-50/60 border-b border-gray-100">
              <div className="flex items-start gap-2">
                <Info className="w-3.5 h-3.5 text-gray-400 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-gray-500 leading-relaxed">
                  Scans all open tasks (from MOM) and sends emails + push for: <strong>2-day warnings</strong>, <strong>same-day reminders</strong>, <strong>overdue alerts</strong>, and <strong>group-head escalations</strong>. Already-sent notifications are skipped to prevent duplicates.
                </p>
              </div>
            </div>

            {/* Result */}
            {triggerResult && (
              <div
                className={`mx-5 my-4 p-4 rounded-xl border text-sm ${
                  triggerResult.success
                    ? "bg-green-50 border-green-200"
                    : "bg-red-50 border-red-200"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  {triggerResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-500" />
                  )}
                  <span
                    className={`font-semibold ${
                      triggerResult.success ? "text-green-700" : "text-red-600"
                    }`}
                  >
                    {triggerResult.message}
                  </span>
                </div>
                {triggerResult.breakdown && (
                  <div className="flex flex-wrap gap-3 mt-3">
                    <Chip
                      icon={CalendarClock}
                      label="2-Day"
                      value={triggerResult.breakdown.twoDayReminders}
                      color="blue"
                    />
                    <Chip
                      icon={CalendarCheck}
                      label="Same-Day"
                      value={triggerResult.breakdown.sameDayReminders}
                      color="orange"
                    />
                    <Chip
                      icon={AlertCircle}
                      label="Overdue"
                      value={triggerResult.breakdown.overdueReminders}
                      color="red"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Send test message */}
          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center">
                <SendHorizonal className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Send Test Message</p>
                <p className="text-xs text-gray-400">Push a live notification to all devices of the selected roles</p>
              </div>
            </div>

            <form onSubmit={handleSendTest} className="p-5 space-y-4">
              {/* Target roles */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-2">
                  Target roles
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: "team_lead",   label: "Team Lead",   icon: UserCheck },
                    { key: "engineer",    label: "Engineer",    icon: UserCheck },
                    { key: "group_head",  label: "Group Head",  icon: Layers    },
                    { key: "admin",       label: "Admin",       icon: KeyRound  },
                  ].map(({ key, label, icon: Icon }) => {
                    const on = testRoles[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setTestRoles(prev => ({ ...prev, [key]: !prev[key] }))}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
                          on
                            ? "bg-green-50 border-green-400 text-green-700"
                            : "bg-white border-gray-200 text-gray-400 hover:bg-slate-50"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                        {on && <CheckCircle2 className="w-3 h-3 text-green-500" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notification type */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5">
                  Notification type
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { value: "2_day_reminder",    label: "2-Day Reminder",    icon: CalendarClock,  color: "blue"   },
                    { value: "same_day_reminder", label: "Same-Day",          icon: CalendarCheck,  color: "orange" },
                    { value: "overdue_reminder",  label: "Overdue Alert",     icon: AlertCircle,    color: "red"    },
                    { value: "escalation",        label: "Escalation",        icon: TrendingUp,     color: "purple" },
                  ].map(({ value, label, icon: Icon, color }) => {
                    const active = testType === value;
                    const styles = {
                      blue:   active ? "border-blue-400 bg-blue-50 text-blue-700"     : "border-gray-200 bg-white text-gray-500 hover:bg-slate-50",
                      orange: active ? "border-orange-400 bg-orange-50 text-orange-700" : "border-gray-200 bg-white text-gray-500 hover:bg-slate-50",
                      red:    active ? "border-red-400 bg-red-50 text-red-700"         : "border-gray-200 bg-white text-gray-500 hover:bg-slate-50",
                      purple: active ? "border-purple-400 bg-purple-50 text-purple-700": "border-gray-200 bg-white text-gray-500 hover:bg-slate-50",
                    };
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setTestType(value)}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all ${styles[color]}`}
                      >
                        <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Result */}
              {testResult && (
                <div className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-medium ${
                  testResult.success
                    ? "bg-green-50 border-green-200 text-green-700"
                    : "bg-red-50 border-red-200 text-red-600"
                }`}>
                  {testResult.success
                    ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                    : <XCircle className="w-4 h-4 flex-shrink-0" />}
                  {testResult.message}
                </div>
              )}

              <button
                type="submit"
                disabled={testSending || !Object.values(testRoles).some(Boolean)}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-sm font-semibold rounded-xl shadow-md shadow-blue-600/20 transition-all disabled:opacity-50"
              >
                {testSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <SendHorizonal className="w-4 h-4" />
                )}
                {testSending ? "Sending..." : "Send Push Notification"}
              </button>
            </form>
          </div>

          {/* Notification log */}
          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-50 border border-gray-100 flex items-center justify-center">
                <Mail className="w-4 h-4 text-slate-500" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Delivery Log</p>
                <p className="text-xs text-gray-400">Last 50 notifications in the system</p>
              </div>

              {/* Filter tabs */}
              <div className="ml-auto flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                {["all", "sent", "failed"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-all capitalize ${
                      filter === f
                        ? "bg-white text-slate-800 shadow-sm"
                        : "text-gray-500 hover:text-slate-700"
                    }`}
                  >
                    {f}
                    {f !== "all" && (
                      <span className="ml-1 text-[10px] text-gray-400">
                        ({counts[f]})
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {loadingData ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-5 h-5 text-gray-300 animate-spin" />
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                <Bell className="w-8 h-8 mb-2 opacity-30" />
                <p className="text-sm">No notifications found</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {filteredNotifications.map((n) => {
                  const meta = TYPE_META[n.type] || {
                    label: n.type,
                    icon: Bell,
                    color: "text-gray-500",
                    bg: "bg-gray-50",
                    border: "border-gray-200",
                    dot: "bg-gray-400",
                  };
                  const status = STATUS_META[n.status] || STATUS_META.pending;
                  const StatusIcon = status.icon;
                  const TypeIcon = meta.icon;

                  return (
                    <div
                      key={n._id}
                      className="px-5 py-3.5 flex items-center gap-3 hover:bg-slate-50/50 transition-colors"
                    >
                      <div
                        className={`w-8 h-8 rounded-lg ${meta.bg} border ${meta.border} flex items-center justify-center flex-shrink-0`}
                      >
                        <TypeIcon className={`w-4 h-4 ${meta.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-bold ${meta.color}`}>
                            {meta.label}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                              n.status === "sent"
                                ? "bg-green-100 text-green-700"
                                : n.status === "failed"
                                ? "bg-red-100 text-red-600"
                                : "bg-amber-100 text-amber-600"
                            }`}
                          >
                            <StatusIcon className="w-2.5 h-2.5" />
                            {status.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 truncate mt-0.5">
                          {n.recipient?.name ? (
                            <span className="font-medium text-slate-700">
                              {n.recipient.name}
                            </span>
                          ) : null}
                          {n.recipient?.name && (n.task?.title || n.metadata?.source === "test") && (
                            <span className="text-gray-300">{" · "}</span>
                          )}
                          {n.task?.title || (n.metadata?.source === "test" ? "Test send" : "—")}
                          {n.task?.projectName && (
                            <span className="text-gray-400">
                              {" · "}
                              {n.task.projectName}
                            </span>
                          )}
                        </p>
                        {n.error && (
                          <p className="text-[11px] text-red-500 mt-0.5 truncate">{n.error}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-[11px] text-gray-400">
                          {timeAgo(n.sentAt || n.createdAt)}
                        </span>
                        <span
                          className="w-2 h-2 rounded-full bg-green-400"
                          title="push"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ── Right column ── */}
        <div className="space-y-5">

          {/* System Health */}
          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
              <Activity className="w-4 h-4 text-green-600" />
              <p className="text-sm font-bold text-slate-900">System Health</p>
            </div>
            {loadingData ? (
              <div className="flex justify-center py-6">
                <Loader2 className="w-4 h-4 text-gray-300 animate-spin" />
              </div>
            ) : health ? (
              <div className="px-5 py-4 space-y-4">
                {/* Notifications */}
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Notifications (all-time)</p>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="text-center">
                      <p className="text-lg font-bold text-slate-900">{health.notifications.total}</p>
                      <p className="text-[10px] text-gray-400">Total</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold text-green-600">{health.notifications.sent}</p>
                      <p className="text-[10px] text-gray-400">Sent</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold text-red-500">{health.notifications.failed}</p>
                      <p className="text-[10px] text-gray-400">Failed</p>
                    </div>
                  </div>
                  {health.notifications.deliveryRate !== null && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] text-gray-400">Delivery rate</span>
                        <span className="text-[10px] font-bold text-green-700">{health.notifications.deliveryRate}%</span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 rounded-full transition-all"
                          style={{ width: `${health.notifications.deliveryRate}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-gray-100 pt-3">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Push Notifications</p>
                  <div className="flex items-center gap-2 mb-2">
                    <Smartphone className="w-4 h-4 text-blue-500 flex-shrink-0" />
                    <span className="text-sm font-semibold text-slate-800">{health.push.totalEnabled} device{health.push.totalEnabled !== 1 ? "s" : ""} registered</span>
                  </div>
                  <div className="space-y-1">
                    {[
                      { role: "team_lead",  label: "Team Leads"  },
                      { role: "engineer",   label: "Engineers"   },
                      { role: "group_head", label: "Group Heads" },
                      { role: "admin",      label: "Admins"      },
                    ].map(({ role, label }) => {
                      const n = health.push.byRole[role] || 0;
                      return (
                        <div key={role} className="flex items-center justify-between text-xs">
                          <span className="text-gray-500">{label}</span>
                          <span className={`font-semibold ${n > 0 ? "text-slate-800" : "text-gray-300"}`}>{n}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-3">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Tasks</p>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <ListTodo className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-xs text-gray-500 flex-1">Open tasks</span>
                      <span className="text-xs font-bold text-slate-800">{health.tasks.open}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-3.5 h-3.5 text-red-400" />
                      <span className="text-xs text-gray-500 flex-1">Overdue</span>
                      <span className="text-xs font-bold text-red-600">{health.tasks.overdue}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      <span className="text-xs text-gray-500 flex-1">Due in 7 days</span>
                      <span className="text-xs font-bold text-amber-600">{health.tasks.dueSoon}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="py-4 text-xs text-gray-400 text-center">Could not load health data</p>
            )}
          </div>

          {/* Stats (last 50 fetched) */}
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Total" value={counts.total} color="text-slate-900" />
            <StatCard label="Sent" value={counts.sent} color="text-green-600" />
            <StatCard label="Failed" value={counts.failed} color="text-red-500" />
            <StatCard label="Pending" value={counts.pending} color="text-amber-500" />
          </div>

          {/* Notification Settings */}
          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-gray-100">
              <p className="text-sm font-bold text-slate-900">Notification Settings</p>
              <p className="text-xs text-gray-400 mt-0.5">Enable or disable reminder types</p>
            </div>
            <div className="px-5">
              {config === null && loadingData ? (
                <div className="py-6 flex justify-center">
                  <Loader2 className="w-4 h-4 text-gray-300 animate-spin" />
                </div>
              ) : config ? (
                <>
                  <ToggleRow
                    label="2-Day Warning"
                    desc="Email when due in 2 days"
                    enabled={config.twoDayReminder !== false}
                    loading={configSaving}
                    onChange={(v) => handleConfigToggle("twoDayReminder", v)}
                  />
                  <ToggleRow
                    label="Same-Day Reminder"
                    desc="Email on the due date"
                    enabled={config.sameDayReminder !== false}
                    loading={configSaving}
                    onChange={(v) => handleConfigToggle("sameDayReminder", v)}
                  />
                  <ToggleRow
                    label="Overdue Alert"
                    desc="Email when 1+ day overdue"
                    enabled={config.overdueReminder !== false}
                    loading={configSaving}
                    onChange={(v) => handleConfigToggle("overdueReminder", v)}
                  />
                  <div className="py-3.5">
                    <p className="text-sm font-semibold text-slate-800 mb-1">Digest Time</p>
                    <p className="text-xs text-gray-400 mb-2">Daily overdue digest at (HH:MM)</p>
                    <input
                      type="time"
                      defaultValue={config.overdueDigestTime || "09:00"}
                      onBlur={(e) =>
                        handleConfigToggle("overdueDigestTime", e.target.value)
                      }
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-500/25 focus:border-green-500 transition-all"
                    />
                  </div>
                </>
              ) : (
                <p className="py-4 text-xs text-gray-400 text-center">
                  Could not load config
                </p>
              )}
            </div>
          </div>

          {/* Legend */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
            <p className="text-xs font-bold text-slate-800 mb-3 uppercase tracking-wider">
              Types
            </p>
            <div className="space-y-2">
              {Object.entries(TYPE_META).map(([key, m]) => {
                const Icon = m.icon;
                return (
                  <div key={key} className="flex items-center gap-2.5">
                    <div className={`w-6 h-6 rounded-md ${m.bg} border ${m.border} flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-3 h-3 ${m.color}`} />
                    </div>
                    <span className="text-xs text-gray-600">{m.label}</span>
                    <div className={`ml-auto w-1.5 h-1.5 rounded-full ${m.dot}`} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm text-center">
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-gray-400 mt-0.5">{label}</p>
    </div>
  );
}

function Chip({ icon: Icon, label, value, color }) {
  const colors = {
    blue: "bg-blue-50 border-blue-200 text-blue-700",
    orange: "bg-orange-50 border-orange-200 text-orange-700",
    red: "bg-red-50 border-red-200 text-red-700",
  };
  return (
    <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${colors[color]}`}>
      <Icon className="w-3.5 h-3.5" />
      {label}: <strong>{value}</strong>
    </div>
  );
}
