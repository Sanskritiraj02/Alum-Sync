import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, LogOut, Menu, Moon, Search, Sun, X } from "lucide-react";
import { UserContext } from "../../context/UserContext";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../../context/AuthContext";
import Logo from "./Logo";

const Navbar = ({ sidebarOpen, onToggleSidebar }) => {
  const { userData, notifications, basePath, searchQuery, setSearchQuery } = useContext(UserContext);
  const { theme, toggleTheme } = useTheme();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const unreadCount = notifications?.filter((n) => !n.read).length || 0;

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="glass-header sticky top-0 z-40 w-full">
      <nav className="relative h-[64px] sm:h-[70px] flex items-center px-3 sm:px-6 lg:px-8 justify-between w-full gap-2 sm:gap-3">
        {/* Left: Sidebar toggle (mobile drawer + tablet collapsible sidebar) + Brand */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={sidebarOpen ? "Collapse navigation menu" : "Open navigation menu"}
            aria-expanded={Boolean(sidebarOpen)}
            className="lg:hidden min-w-[44px] min-h-[44px] rounded-full border border-border-subtle bg-input-bg flex items-center justify-center text-text-main hover:bg-hover-bg transition-all active:scale-95 flex-shrink-0"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to={basePath} className="flex items-center gap-2.5 sm:gap-3 group flex-shrink-0 no-underline">
            <Logo className="w-9 h-9 sm:w-10 sm:h-10 transition-transform group-hover:scale-105 duration-300 shadow-glow" />
            <div className="hidden sm:flex flex-col">
              <span className="font-sora text-lg sm:text-xl font-extrabold tracking-tight text-text-main transition-colors duration-300">
                AlumSync
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Search bar on >= sm */}
        <div className="hidden sm:block flex-1 min-w-0 max-w-sm md:max-w-md lg:max-w-xl mx-2 md:mx-6">
          <div className="relative group">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-primary-violet transition-colors pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search alumni, companies, events..."
              aria-label="Search alumni, companies, events"
              className="w-full bg-input-bg border border-input-border focus:border-primary-violet focus:bg-card-bg rounded-full py-2.5 pl-10 pr-4 outline-none text-sm text-text-main placeholder:text-text-muted transition-all shadow-inner"
            />
          </div>
        </div>

        {/* Right: Mobile search trigger + Alerts + Theme Toggle + Avatar + Sign Out */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label="Toggle search"
            aria-expanded={mobileSearchOpen}
            className="sm:hidden min-w-[44px] min-h-[44px] rounded-full border border-border-subtle bg-input-bg flex items-center justify-center text-text-main hover:bg-hover-bg transition-all active:scale-95 flex-shrink-0"
          >
            {mobileSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>

          <Link
            to={`${basePath}/alerts`}
            aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
            title="Notifications"
            className="relative min-w-[44px] min-h-[44px] rounded-full border border-border-subtle bg-input-bg flex items-center justify-center text-text-main hover:bg-hover-bg transition-all active:scale-95 flex-shrink-0 no-underline"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary-violet text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            title="Toggle theme"
            aria-label="Toggle dark and light theme"
            className="min-w-[44px] min-h-[44px] rounded-full border border-border-subtle bg-input-bg flex items-center justify-center text-text-main hover:bg-hover-bg transition-all active:scale-95 flex-shrink-0"
          >
            {theme === "dark" ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>

          <Link
            to={`${basePath}/profile`}
            aria-label="My Profile"
            className="flex items-center justify-center min-w-[44px] min-h-[44px] cursor-pointer group flex-shrink-0 no-underline"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-primary-violet to-accent-violet flex items-center justify-center text-white font-bold text-xs sm:text-sm ring-2 ring-offset-2 ring-offset-[var(--bg-main)] ring-transparent group-hover:ring-primary transition-all">
              {userData?.avatar || "AS"}
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-full border border-border-subtle bg-input-bg text-xs font-semibold text-text-muted hover:text-destructive hover:bg-hover-bg transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Sign Out</span>
          </button>
        </div>
      </nav>

      {/* Expandable mobile search bar */}
      {mobileSearchOpen && (
        <div className="sm:hidden px-3 pb-3 pt-1 border-t border-border-subtle bg-[var(--surface)]">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search alumni, companies, events..."
              aria-label="Search alumni, companies, events"
              className="w-full bg-input-bg border border-input-border focus:border-primary-violet focus:bg-card-bg rounded-full py-2.5 pl-10 pr-9 outline-none text-sm text-text-main placeholder:text-text-muted transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-text-main"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
