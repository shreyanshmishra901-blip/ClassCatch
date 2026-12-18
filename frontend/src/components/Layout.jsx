import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import {
  Calendar,
  CheckSquare,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  Menu,
  Mic,
  UserCheck,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useTasks } from "../context/useTasks";

export default function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { tasks, backendConnected, backendError, user } = useTasks();

  const pendingCount = tasks.filter((t) => t.status === "pending").length;
  const unapprovedCalendarCount = tasks.filter(
    (t) => t.status === "pending" && t.deadline && !t.calendarApproved
  ).length;

  const navItems = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard },
    { to: "/capture", label: "Capture Input", icon: Mic },
    { to: "/tasks", label: "Tasks", icon: CheckSquare, badge: pendingCount },
    {
      to: "/calendar",
      label: "Calendar & Reminders",
      icon: Calendar,
      badge: unapprovedCalendarCount,
    },
  ];

  const linkClasses = ({ isActive }) =>
    `flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? "bg-indigo-600 text-white shadow-sm"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight text-slate-900">ClassCatch</h1>
            <p className="text-xs text-slate-500">Never Miss a Classroom Task</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <nav className="space-y-1.5 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          {navItems.map(({ to, label, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setMobileMenuOpen(false)}
              className={linkClasses}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4" />
                {label}
              </span>
              {badge > 0 && (
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                  {badge}
                </span>
              )}
            </NavLink>
          ))}
          <NavLink
            to="/auth"
            onClick={() => setMobileMenuOpen(false)}
            className={linkClasses}
          >
            <span className="flex items-center gap-3">
              {user ? <UserCheck className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
              {user ? user.email : "Student Sign In"}
            </span>
          </NavLink>
        </nav>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:justify-between lg:border-r lg:border-slate-200 lg:bg-white lg:p-5">
        <div>
          <div className="mb-8 flex items-center gap-3 px-1">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">ClassCatch</h1>
              <p className="text-xs text-slate-500">Never Miss a Classroom Task</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map(({ to, label, icon: Icon, badge }) => (
              <NavLink key={to} to={to} end={to === "/"} className={linkClasses}>
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {label}
                </span>
                {badge > 0 && (
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                    {badge}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="space-y-3">
          <Link
            to="/auth"
            className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {user ? (
              <>
                <UserCheck className="h-4 w-4 text-emerald-600" />
                <span className="truncate">{user.email}</span>
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4 text-indigo-600" />
                <span>Sign In / Student Account</span>
              </>
            )}
          </Link>

          <div
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
              backendConnected
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {backendConnected ? (
              <>
                <Wifi className="h-4 w-4 shrink-0" />
                <span>Backend API connected</span>
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4 shrink-0" />
                <span className="truncate" title={backendError}>
                  Backend offline
                </span>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main Page Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">
          {!backendConnected && backendError && (
            <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <strong>Backend not reachable:</strong> {backendError}. Start the backend server in{" "}
              <code>backend/</code> with <code>npm run dev</code>.
            </div>
          )}
          <Outlet />
        </div>
      </main>
    </div>
  );
}
