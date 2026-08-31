"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import StrudTrackLogo from "../../components/StrudTrackLogo";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  AlertTriangle,
  BarChart3,
  ListTodo,
  Settings,
  LogOut,
  Menu,
  X,
  User,
  Bell,
} from "lucide-react";
import useAuthStore from "../../store/useAuthStore";
import { useFcmToken } from "../../hooks/useFcmToken";
import NotificationPermissionBanner from "../../components/NotificationPermissionBanner";
import { dashboardService } from "../../services/dashboardService";
import { taskService } from "../../services/taskService";

function initials(name = "") {
  return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
}

export default function GroupHeadLayout({ children }) {
  const pathname  = usePathname();
  const router    = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const { user, logout, checkAuth, isAuthenticated } = useAuthStore();
  const { showBanner, registering, requestPermission, dismissBanner } = useFcmToken();

  // badge counts
  const [pendingCount,  setPendingCount]  = useState(null);
  const [overdueCount,  setOverdueCount]  = useState(null);
  const [unreadCount,   setUnreadCount]   = useState(null);

  // Verify the token on mount; if it's missing or expired, bounce to /login
  // instead of rendering an empty dashboard with 0s everywhere.
  useEffect(() => {
    checkAuth().then((ok) => {
      if (!ok) {
        router.replace("/login");
      } else {
        setAuthReady(true);
      }
    });
  }, []);

  useEffect(() => {
    if (!authReady) return;
    taskService.getTasks({ status: "pending_review", limit: 1 })
      .then(r => setPendingCount(r.pagination?.total ?? 0))
      .catch(() => {});
    dashboardService.getSummary()
      .then(r => setOverdueCount(r.data?.byStatus?.overdue ?? 0))
      .catch(() => {});
    import("../../services/notificationService").then(({ notificationService }) =>
      notificationService.getNotifications({ unreadOnly: "true", limit: 1 })
        .then(r => setUnreadCount(r.unreadCount ?? 0))
        .catch(() => {})
    );
  }, [authReady]);

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  const NAV = [
    { label: "Group Dashboard", href: "/group-head",              icon: LayoutDashboard },
    { label: "Task List",       href: "/group-head/tasks",        icon: ListTodo },
    { label: "Team Leads",      href: "/group-head/team-leads",   icon: Users },
    { label: "Acknowledge",     href: "/group-head/acknowledge",  icon: CheckSquare,   badge: pendingCount },
    { label: "Escalations",     href: "/group-head/escalations",  icon: AlertTriangle, badge: overdueCount },
    { label: "Notifications",   href: "/group-head/notifications", icon: Bell,         badge: unreadCount },
    { label: "Analytics",       href: "/group-head/analytics",    icon: BarChart3 },
    { label: "Settings",        href: "/group-head/settings",     icon: Settings },
  ];

  // Hold the UI until auth resolves so we don't flash an empty dashboard
  // before the redirect fires.
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-green-50/10 to-emerald-50/10">
        <div className="w-8 h-8 rounded-full border-4 border-slate-200 border-t-green-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50/10 to-emerald-50/10 flex">

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-white border-r border-gray-200/60 z-40 flex flex-col shadow-xl shadow-black/5 transition-transform duration-300
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0 lg:static lg:shadow-none`}
      >
        {/* Logo */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <StrudTrackLogo variant="dark" size="md" />
          </Link>
          <button className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100" onClick={() => setSidebarOpen(false)}>
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* Role badge */}
        <div className="mx-4 mt-4 px-4 py-3 bg-green-50 border border-green-100 rounded-xl">
          <div className="flex items-center gap-2 mb-0.5">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <p className="text-[10px] font-bold text-green-600 uppercase tracking-widest">Group Head</p>
          </div>
          <p className="text-sm font-bold text-slate-900">{user?.name || "—"}</p>
          <p className="text-xs text-gray-400">{user?.department || "Group Head"}</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {NAV.map(({ label, href, icon: Icon, badge }) => {
            const active = href === "/group-head" ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all
                  ${active
                    ? "bg-green-600 text-white shadow-lg shadow-green-600/25"
                    : "text-gray-600 hover:bg-green-50 hover:text-green-700"
                  }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px] flex-shrink-0" />
                  {label}
                </div>
                {badge > 0 && (
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${active ? "bg-white/25 text-white" : "bg-green-100 text-green-700"}`}>
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 space-y-2">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-50">
            <div className="w-8 h-8 bg-gradient-to-br from-green-600 to-green-700 rounded-full flex items-center justify-center flex-shrink-0 shadow text-white text-xs font-bold">
              {user?.name ? initials(user.name) : <User className="w-4 h-4" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{user?.name || "—"}</p>
              <p className="text-[11px] text-gray-400">Group Head</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 w-full px-4 py-2.5 text-sm font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile top bar */}
        <header className="lg:hidden sticky top-0 z-20 bg-white/90 backdrop-blur-xl border-b border-gray-200/50 px-4 py-3 flex items-center gap-3">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg hover:bg-gray-100">
            <Menu className="w-5 h-5 text-gray-600" />
          </button>
          <StrudTrackLogo variant="dark" size="sm" />
          <div className="ml-auto flex items-center gap-1.5 px-2.5 py-1 bg-green-50 border border-green-100 rounded-full">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs font-semibold text-green-700">Group Head</span>
          </div>
        </header>

        {showBanner && (
          <NotificationPermissionBanner
            registering={registering}
            onEnable={requestPermission}
            onDismiss={dismissBanner}
          />
        )}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
