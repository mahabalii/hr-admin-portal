import { useState, useContext } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Menu, X, Sun, Moon, LogOut } from "lucide-react";
import { Avatar } from "@astryxdesign/core/Avatar";

import type { RootState, AppDispatch } from "../../store/store";
import { clearUser } from "../../store/slices/authSlice";
import {
  clearRequestsCache,
  clearAuditCache,
} from "../../services/requestService";

import Sidebar from "./Sidebar";
import { ThemeContext } from "../../context/ThemeContext";

function DashboardLayout() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  const themeContext = useContext(ThemeContext);

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const user = useSelector((state: RootState) => state.auth.user);

  if (!themeContext) {
    throw new Error("ThemeProvider is missing");
  }

  const { theme, toggleTheme } = themeContext;

  const handleLogout = () => {
    clearRequestsCache();
    clearAuditCache();
    sessionStorage.removeItem("hr_admin_auth");
    dispatch(clearUser());
    setSidebarOpen(false);
    navigate("/login", { replace: true });
  };

  return (
    <div className="dashboard-layout">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`mobile-sidebar ${
          sidebarOpen ? "mobile-sidebar-open" : ""
        }`}
        onClick={() => setSidebarOpen(false)}
      >
        <Sidebar />
      </aside>

      {/* Main Section */}
      <div className="main-section">
        {/* Header */}
        <header className="dashboard-header">
          <div className="header-left">
            <button
              className="menu-toggle"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle navigation menu"
            >
              {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
            </button>

            <h2>HR Admin Portal</h2>
          </div>

          <div className="user-info">
            {/* Theme Toggle */}
            <button
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={
                theme === "light"
                  ? "Switch to dark mode"
                  : "Switch to light mode"
              }
              title={
                theme === "light"
                  ? "Switch to Dark Mode"
                  : "Switch to Light Mode"
              }
            >
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>

            {/* User Avatar + Info */}
            <div className="user-profile">
              <Avatar name={user?.name} size="md" />
              <div className="user-profile-text">
                <p>{user?.name}</p>
                <span>{user?.role}</span>
              </div>
            </div>

            <button className="logout-btn" onClick={handleLogout}>
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;