import { useEffect, useRef, useState } from "react";
import {
  BellIcon,
  CloseIcon,
  DatabaseIcon,
  MoonIcon,
  ShadowBaseLogo,
  SunIcon,
} from "./Icons";
import "./Navbar.css";

function Navbar({
  workspaceName,
  connectionStatus = {},
  darkMode = true,
  onToggleTheme,
  notificationsEnabled = true,
  onNavigate,
}) {
  const [showNotifications, setShowNotifications] = useState(false);
  const popoverRef = useRef(null);

  const backendStatus = connectionStatus.backend?.status || "pending";
  const databaseStatus = connectionStatus.database?.status || "pending";

  const getStatusLabel = (status) => {
    if (status === "connected") return "Connected";
    if (status === "disconnected") return "Disconnected";
    return "Deferred";
  };

  useEffect(() => {
    if (!showNotifications) return;

    const handleClickOutside = (event) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowNotifications(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showNotifications]);

  return (
    <header className="navbar">
      <div className="nav-left">
        <button
          type="button"
          className="brand-home-btn"
          onClick={() => onNavigate?.("Dashboard")}
          title="Go to Dashboard"
        >
          <span className="brand-mark">
            <ShadowBaseLogo size={17} />
          </span>
          <span className="brand-name">ShadowBase</span>
        </button>

        <span className="brand-divider">/</span>

        <span
          className="nav-workspace-pill"
          title={workspaceName || "My Database"}
        >
          <DatabaseIcon size={12} />
          <span>{workspaceName || "My Database"}</span>
        </span>
      </div>

      <div className="nav-center nav-status-group">
        <div
          className={`nav-status status-${backendStatus}`}
          title={connectionStatus.backend?.message || "Backend status"}
        >
          <span className="status-dot" />
          <span className="status-key">Backend</span>
          <span className="status-value">{getStatusLabel(backendStatus)}</span>
        </div>

        <div
          className={`nav-status status-${databaseStatus}`}
          title={connectionStatus.database?.message || "PostgreSQL status"}
        >
          <span className="status-dot" />
          <span className="status-key">PostgreSQL</span>
          <span className="status-value">{getStatusLabel(databaseStatus)}</span>
        </div>
      </div>

      <div className="nav-right">
        {onToggleTheme && (
          <button
            className="nav-icon-btn"
            type="button"
            onClick={onToggleTheme}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {darkMode ? <SunIcon size={15} /> : <MoonIcon size={15} />}
          </button>
        )}

        <div className="nav-notification-wrapper" ref={popoverRef}>
          <button
            className="nav-icon-btn notification-btn"
            aria-label="Notifications"
            aria-expanded={showNotifications}
            type="button"
            onClick={() => setShowNotifications((open) => !open)}
          >
            <BellIcon size={15} />
            {notificationsEnabled && <span className="notification-dot" />}
          </button>

          {showNotifications && (
            <div
              className="nav-popover"
              role="dialog"
              aria-label="Workspace notifications"
            >
              <div className="nav-popover-header">
                <strong>Notifications</strong>
                <button
                  type="button"
                  className="nav-popover-close"
                  onClick={() => setShowNotifications(false)}
                  aria-label="Close notifications"
                >
                  <CloseIcon size={14} />
                </button>
              </div>

              {notificationsEnabled ? (
                <ul className="nav-popover-list">
                  <li>
                    <span className="popover-dot status-pending" />
                    <div>
                      <strong>Local Sandbox Active</strong>
                      <p>
                        SQL validation and migration drafts persist locally in
                        this browser until backend integration is enabled.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span className="popover-dot status-connected" />
                    <div>
                      <strong>PostgreSQL Dialect Ready</strong>
                      <p>
                        Formatter and validation rules are tuned for PostgreSQL.
                      </p>
                    </div>
                  </li>
                </ul>
              ) : (
                <p className="nav-popover-empty">
                  Notifications are muted. Enable them anytime in Settings.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="nav-profile">
          <div className="profile-avatar">A</div>
          <div className="profile-info">
            <strong>Admin</strong>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
