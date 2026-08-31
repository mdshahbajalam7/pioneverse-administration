"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePathname } from "next/navigation";
import StrudTrackLogo from "../../components/StrudTrackLogo";
import {
  Command,
  Users,
  FileText,
  Shield,
  Settings,
  LogOut,
  Menu,
  X,
  User,
  ListTodo,
  Bell,
} from "lucide-react";
import useAuthStore from "../../store/useAuthStore";
import { useFcmToken } from "../../hooks/useFcmToken";
import NotificationPermissionBanner from "../../components/NotificationPermissionBanner";

const NAV = [
  { label: "Command Center",  href: "/admin",           icon: Command  },
  { label: "Task List",       href: "/admin/tasks",     icon: ListTodo },
  { label: "User Management", href: "/admin/users",     icon: Users    },
  { label: "Reports",         href: "/admin/reports",   icon: FileText },
  { label: "Compliance",      href: "/admin/compliance",icon: Shield   },
  { label: "Notification Engine", href: "/admin/notifications", icon: Bell },
  { label: "System Settings", href: "/admin/settings",  icon: Settings },
];

const ROLE_LABELS = {
  super_admin: "Super Admin",
  admin:       "Administrator",
  group_head:  "Group Head",
  team_lead:   "Team Lead",
  engineer:    "Engineer",
};

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const router   = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const { user, checkAuth, logout } = useAuthStore();
  const { showBanner, registering, requestPermission, dismissBanner } = useFcmToken();

  // Verify token on every admin page mount; redirect to login if invalid/expired
  useEffect(() => {
    checkAuth().then((ok) => {
      if (!ok) {
        router.replace("/login");
      } else {
        setAuthReady(true);
      }
    });
  }, []);

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  const displayName = user?.name || "Loading…";
  const roleLabel   = ROLE_LABELS[user?.role] || user?.role || "";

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
            <p className="text-[10px] font-bold text-green-600 uppercase tracking-widest">
              {roleLabel || "Admin"}
            </p>
          </div>
          <p className="text-sm font-bold text-slate-900">{displayName}</p>
          <p className="text-xs text-gray-400">Full org-wide control</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {NAV.map(({ label, href, icon: Icon }) => {
            const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all
                  ${active
                    ? "bg-green-600 text-white shadow-lg shadow-green-600/25"
                    : "text-gray-600 hover:bg-green-50 hover:text-green-700"
                  }`}
              >
                <Icon className="w-[18px] h-[18px] flex-shrink-0" />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Footer — real logged-in user */}
        <div className="p-4 border-t border-gray-100 space-y-2">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-50">
            <div className="w-8 h-8 bg-gradient-to-br from-green-600 to-green-800 rounded-full flex items-center justify-center flex-shrink-0 shadow">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{displayName}</p>
              <p className="text-[11px] text-gray-400">{roleLabel}</p>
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
            <span className="text-xs font-semibold text-green-700">{roleLabel || "Admin"}</span>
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
          {authReady ? children : (
            <div className="flex items-center justify-center h-64">
              <div className="w-6 h-6 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
