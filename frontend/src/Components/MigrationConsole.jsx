
import { useState } from "react";
import "./MigrationConsole.css";

function MigrationConsole() {
  const [activeTab, setActiveTab] = useState("execution");
  const [logs, setLogs] = useState([]);

  // Backend API connect hone tak console waiting state mein rahega.
  const consoleStatus = "waiting";

  const filteredLogs = logs.filter((log) => {
    if (activeTab === "execution") return log.type !== "system";
    if (activeTab === "errors") return log.type === "error";
    if (activeTab === "system") return log.type === "system";
    return true;
  });

  const clearConsole = () => {
    setLogs([]);
  };

  const getLogClass = (type) => {
    if (type === "error") return "console-log-error";
    if (type === "success") return "console-log-success";
    if (type === "warning") return "console-log-warning";
    if (type === "system") return "console-log-system";
    return "console-log-info";
  };

  const tabs = [
    { id: "execution", label: "Execution Logs" },
    { id: "errors", label: "Error Output" },
    { id: "system", label: "System" },
  ];

  const getEmptyContent = () => {
    if (activeTab === "errors") {
      return {
        title: "No error output available",
        description: "Migration errors will appear here when execution API is connected.",
      };
    }

    if (activeTab === "system") {
      return {
        title: "No system messages available",
        description: "System events and connection updates will appear here.",
      };
    }

    return {
      title: "No execution logs available",
      description: "Execution logs will appear here when the backend API is connected.",
    };
  };

  const emptyContent = getEmptyContent();

  return (
    <section className="migration-console">
      <div className="console-header">
        <div>
          <span className="console-eyebrow">DEVELOPER TOOLS</span>
          <h2>Migration Console</h2>
          <p>Monitor migration execution logs, errors and system messages.</p>
        </div>

        <div className={`console-status console-${consoleStatus}`}>
          <span className="console-status-dot"></span>
          {consoleStatus === "connected" ? "Connected" : "Waiting for API"}
        </div>
      </div>

      <div className="console-window">
        <div className="console-window-header">
          <div className="console-window-title">
            <span className="console-terminal-icon">⌘</span>

            <div>
              <strong>ShadowBase Terminal</strong>
              <small>Migration execution environment</small>
            </div>
          </div>

          <button
            type="button"
            className="console-clear-btn"
            onClick={clearConsole}
          >
            <span>⌫</span> Clear Console
          </button>
        </div>

        <div className="console-toolbar">
          <div className="console-tabs" role="tablist" aria-label="Console log categories">
            {tabs.map((tab) => (
              <button
                type="button"
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                className={activeTab === tab.id ? "active" : ""}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="console-log-count">
            {filteredLogs.length} LOGS
          </span>
        </div>

        <div className="console-output" aria-live="polite">
          <div className="console-welcome">
            <span className="console-prompt">$</span>
            <span>ShadowBase Migration Console initialized.</span>
          </div>

          <div className="console-welcome">
            <span className="console-prompt">$</span>
            <span>Backend connection: Waiting for API configuration.</span>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="console-empty">
              <span className="console-empty-icon">
                {activeTab === "errors" ? "⚠" : activeTab === "system" ? "⚙" : "⌁"}
              </span>

              <strong>{emptyContent.title}</strong>
              <p>{emptyContent.description}</p>

              <span className="console-empty-status">
                <span className="console-status-dot"></span>
                Waiting for backend integration
              </span>
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div
                className={`console-log ${getLogClass(log.type)}`}
                key={log.id}
              >
                <span className="console-log-time">{log.time}</span>

                <span className="console-log-type">
                  [{String(log.type).toUpperCase()}]
                </span>

                <span className="console-log-message">
                  {log.message}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="console-footer">
          <span>
            <span className="console-footer-dot"></span>
            Backend integration pending
          </span>

          <span>UTF-8 · SQL Console</span>
        </div>
      </div>
    </section>
  );
}

export default MigrationConsole;