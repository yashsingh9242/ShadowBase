import { useState } from "react";
import {
  ArrowUpRightIcon,
  BookIcon,
  CloseIcon,
  DatabaseIcon,
  GitBranchIcon,
  HistoryIcon,
  OverviewIcon,
  SettingsIcon,
  TerminalIcon,
} from "./Icons";
import "./Sidebar.css";

const menuItems = [
  { icon: OverviewIcon, label: "Dashboard" },
  { icon: TerminalIcon, label: "SQL Editor" },
  { icon: GitBranchIcon, label: "Migration Management", countKey: "migrations" },
  { icon: HistoryIcon, label: "Query History", countKey: "history" },
  { icon: SettingsIcon, label: "Settings" },
];

function Sidebar({
  activePage,
  setActivePage,
  workspaceName = "My Database",
  counts = {},
}) {
  const [showHelpModal, setShowHelpModal] = useState(false);

  return (
    <>
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="sidebar-workspace">
          <div className="workspace-icon">
            <DatabaseIcon size={14} />
          </div>

          <div className="workspace-meta">
            <h4 title={workspaceName || "My Database"}>
              {workspaceName || "My Database"}
            </h4>
            <p>PostgreSQL Sandbox</p>
          </div>
        </div>

        <div className="sidebar-section-label">Workbench</div>

        <ul className="sidebar-menu">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.label;
            const badgeCount = item.countKey ? counts[item.countKey] : null;

            return (
              <li
                key={item.label}
                className={`sidebar-item ${isActive ? "active" : ""}`}
                onClick={() => setActivePage(item.label)}
                role="button"
                tabIndex={0}
                aria-current={isActive ? "page" : undefined}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActivePage(item.label);
                  }
                }}
              >
                <span className="sidebar-item-icon">
                  <Icon size={15} />
                </span>
                <span className="sidebar-item-label">{item.label}</span>
                {typeof badgeCount === "number" && badgeCount > 0 && (
                  <span className="sidebar-count-badge">{badgeCount}</span>
                )}
              </li>
            );
          })}
        </ul>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-help-btn"
            onClick={() => setShowHelpModal(true)}
          >
            <BookIcon size={14} />
            <span>Shortcuts & Reference</span>
            <ArrowUpRightIcon size={13} />
          </button>

          <div className="sidebar-version">
            <span className="version-dot" />
            <span>v1.0.0 · local-sandbox</span>
          </div>
        </div>
      </aside>

      {showHelpModal && (
        <div
          className="sidebar-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowHelpModal(false);
          }}
        >
          <div
            className="sidebar-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-modal-title"
          >
            <div className="sidebar-modal-header">
              <div>
                <h2 id="help-modal-title">ShadowBase Quick Reference</h2>
                <p>Keyboard shortcuts and sandbox workflow</p>
              </div>
              <button
                type="button"
                className="sidebar-modal-close"
                onClick={() => setShowHelpModal(false)}
                aria-label="Close reference"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <div className="sidebar-modal-body">
              <div className="help-section">
                <h3>Editor Shortcuts</h3>
                <div className="shortcut-row">
                  <span>Run SQL Validation</span>
                  <kbd>Ctrl + Enter</kbd>
                </div>
                <div className="shortcut-row">
                  <span>Formatter Dialect</span>
                  <span className="help-tag">PostgreSQL</span>
                </div>
              </div>

              <div className="help-section">
                <h3>Local Workspace Storage</h3>
                <p>
                  Saved SQL scripts, validation history, migration drafts, and
                  preferences are stored locally via <code>localStorage</code>.
                  Live database execution connects in the backend phase.
                </p>
              </div>
            </div>

            <div className="sidebar-modal-footer">
              <button
                type="button"
                className="sidebar-modal-done"
                onClick={() => setShowHelpModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Sidebar;
