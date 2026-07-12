import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useNavigate, Link, useLocation } from "react-router-dom";
import Brand from "../components/Brand";
import GlobalSearch from "../components/GlobalSearch";
import NotificationBell from "../components/NotificationBell";

const NAV_LINKS = {
  student: [
    { to: "/student/dashboard", label: "Dashboard" },
    { to: "/announcements", label: "Announcements" },
    { to: "/student/assignments", label: "Assignments" },
    { to: "/student/quizzes", label: "Quizzes" },
    { to: "/student/results", label: "Results" },
    { to: "/student/live-classes", label: "Live Classes" },
    { to: "/student/library", label: "Library" },
    { to: "/student/fees", label: "Fees" },
    { to: "/projects", label: "Projects" },
    { to: "/internships", label: "Internships" },
    { to: "/placements", label: "Placements" },
    { to: "/certificates", label: "Certificates" },
    { to: "/calendar", label: "Calendar" },
    { to: "/alumni", label: "Alumni" },
    { to: "/feedback", label: "Feedback" },
    { to: "/complaints", label: "Complaints" },
    { to: "/ai-assistant", label: "AI Assistant" },
  ],
  teacher: [
    { to: "/teacher/dashboard", label: "Dashboard" },
    { to: "/announcements", label: "Announcements" },
    { to: "/teacher/assignments", label: "Assignments" },
    { to: "/teacher/attendance", label: "Attendance" },
    { to: "/teacher/materials", label: "Materials" },
    { to: "/teacher/quizzes", label: "Quizzes" },
    { to: "/teacher/live-classes", label: "Live Classes" },
    { to: "/projects", label: "Projects" },
    { to: "/internships", label: "Internships" },
    { to: "/certificates", label: "Certificates" },
    { to: "/calendar", label: "Calendar" },
    { to: "/alumni", label: "Alumni" },
    { to: "/feedback", label: "Feedback" },
    { to: "/complaints", label: "Complaints" },
    { to: "/ai-assistant", label: "AI Assistant" },
  ],
  admin: [
    { to: "/admin/dashboard", label: "Dashboard" },
    { to: "/announcements", label: "Announcements" },
    { to: "/admin/library", label: "Library" },
    { to: "/admin/finance", label: "Finance" },
    { to: "/admin/results", label: "Results" },
    { to: "/projects", label: "Projects" },
    { to: "/internships", label: "Internships" },
    { to: "/placements", label: "Placements" },
    { to: "/certificates", label: "Certificates" },
    { to: "/calendar", label: "Calendar" },
    { to: "/alumni", label: "Alumni" },
    { to: "/feedback", label: "Feedback" },
    { to: "/complaints", label: "Complaints" },
  ],
  library_incharge: [
    { to: "/library/dashboard", label: "Library" },
    { to: "/announcements", label: "Announcements" },
  ],
  fee_manager: [
    { to: "/finance/dashboard", label: "Fee Manager" },
    { to: "/announcements", label: "Announcements" },
  ],
  exam_branch: [
    { to: "/exam/dashboard", label: "Results" },
    { to: "/announcements", label: "Announcements" },
  ],
  superadmin: [
    { to: "/admin/dashboard", label: "Dashboard" },
    { to: "/announcements", label: "Announcements" },
    { to: "/admin/library", label: "Library" },
    { to: "/admin/finance", label: "Finance" },
    { to: "/admin/results", label: "Results" },
    { to: "/projects", label: "Projects" },
    { to: "/internships", label: "Internships" },
    { to: "/placements", label: "Placements" },
    { to: "/certificates", label: "Certificates" },
    { to: "/calendar", label: "Calendar" },
    { to: "/alumni", label: "Alumni" },
    { to: "/feedback", label: "Feedback" },
    { to: "/complaints", label: "Complaints" },
  ],
};

const DashboardLayout = ({ title, children }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const links = NAV_LINKS[user?.role] || [];

  const SidebarLinks = ({ onNavigate }) => (
    <nav className="flex flex-col gap-1">
      {links.map((link) => (
        <Link
          key={link.to}
          to={link.to}
          onClick={onNavigate}
          className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
            location.pathname === link.to
              ? "bg-primary text-white shadow-sm"
              : "text-slate-600 hover:bg-teal-50 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/70 bg-white/85 p-5 backdrop-blur-xl dark:border-slate-700/60 dark:bg-slate-900/90 lg:flex">
        <Brand compact />
        <div className="mt-6 flex-1 overflow-y-auto">
          <SidebarLinks />
        </div>
        <div className="border-t border-slate-100 pt-4 dark:border-slate-700">
          <p className="text-sm font-semibold text-campus-ink dark:text-slate-100">{user?.name}</p>
          <p className="text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">{user?.role}</p>
          <button onClick={handleLogout} className="campus-button-secondary mt-3 w-full">
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile slide-in sidebar + overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[80%] flex-col bg-white p-5 shadow-2xl dark:bg-slate-900">
            <div className="mb-6 flex items-center justify-between">
              <Brand compact />
              <button
                onClick={() => setSidebarOpen(false)}
                aria-label="Close menu"
                className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 dark:border-slate-600 dark:text-slate-300"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SidebarLinks onNavigate={() => setSidebarOpen(false)} />
            </div>
            <div className="border-t border-slate-100 pt-4 dark:border-slate-700">
              <p className="text-sm font-semibold text-campus-ink dark:text-slate-100">{user?.name}</p>
              <p className="text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">{user?.role}</p>
              <button onClick={handleLogout} className="campus-button-secondary mt-3 w-full">
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-h-screen flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-white/70 bg-white/85 px-4 py-4 shadow-sm backdrop-blur-xl dark:border-slate-700/60 dark:bg-slate-900/90 sm:px-6">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
                className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-600 dark:border-slate-600 dark:text-slate-300 lg:hidden"
              >
                <span className="sr-only">Menu</span>
                ☰
              </button>
              <div className="lg:hidden">
                <Brand compact />
              </div>
              <p className="hidden text-sm font-medium text-slate-500 dark:text-slate-400 lg:block">{title}</p>
            </div>

            <div className="hidden flex-1 justify-center md:flex">
              <GlobalSearch />
            </div>

            <div className="flex items-center gap-3">
              <NotificationBell />
              <button
                onClick={toggleTheme}
                aria-label="Toggle dark mode"
                title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-primary hover:text-primary dark:border-slate-600 dark:text-slate-300"
              >
                {theme === "dark" ? "☀️" : "🌙"}
              </button>
              <span className="hidden text-right text-sm text-slate-600 dark:text-slate-300 sm:block">
                <span className="block font-semibold text-campus-ink dark:text-slate-100">{user?.name}</span>
                <span className="text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">{user?.role}</span>
              </span>
              <button onClick={handleLogout} className="campus-button-secondary hidden lg:inline-block">
                Logout
              </button>
            </div>
          </div>
          <div className="mx-auto mt-3 max-w-6xl md:hidden">
            <GlobalSearch />
          </div>
          <p className="mx-auto mt-2 max-w-6xl text-sm font-medium text-slate-500 dark:text-slate-400 lg:hidden">{title}</p>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;
