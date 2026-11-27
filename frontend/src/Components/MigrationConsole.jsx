
import { useState } from "react";
import "./MigrationConsole.css";

function MigrationConsole({ logs = [] }) {
  const [activeTab, setActiveTab] = useState("execution");
  const [clearBoundaryId, setClearBoundaryId] = useState(null);
  // Frontend-only activity console. Backend execution is intentionally deferred.
  const consoleStatus = "local";

  const clearIndex = clearBoundaryId
    ? logs.findIndex((log) => log.id === clearBoundaryId)
    : -1;
  const visibleLogs = clearBoundaryId && clearIndex >= 0
    ? logs.slice(0, clearIndex)
    : logs;

  const filteredLogs = visibleLogs.filter((log) => {
    if (activeTab === "execution") return log.type !== "system";
    if (activeTab === "errors") return log.type === "error";
    if (activeTab === "system") return log.type === "system";
    return true;
  });

  const clearConsole = () => {
    setClearBoundaryId(logs[0]?.id || null);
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
        description: "Frontend validation errors will appear here. Database errors will be added after backend integration.",
      };
    }

    if (activeTab === "system") {
      return {
        title: "No system messages available",
        description: "Workspace events will appear here as you create and manage migration drafts.",
      };
    }

    return {
      title: "No execution logs available",
      description: "Run SQL validation or create a migration draft to see frontend activity here. Database execution will be enabled during the backend integration phase.",
    };
  };

  const emptyContent = getEmptyContent();

  return (
    <section className="migration-console">
      <div className="console-header">
        <div>
          <span className="console-eyebrow">DEVELOPER TOOLS</span>
          <h2>Migration Console</h2>
          <p>Review SQL validation activity, migration drafts and workspace messages.</p>
        </div>

        <div className={`console-status console-${consoleStatus}`}>
          <span className="console-status-dot"></span>
          {consoleStatus === "local" ? "Frontend Preview" : "Offline"}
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
            <span>Backend and database integration will follow the finalized frontend.</span>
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
                Frontend preview · No database execution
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

                <div className="console-log-content">
                  <span className="console-log-message">
                    {log.message}
                  </span>
                  {log.query && (
                    <pre className="console-log-query">{log.query}</pre>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="console-footer">
          <span>
            <span className="console-footer-dot"></span>
            Frontend activity preview
          </span>

          <span>UTF-8 · SQL Console</span>
        </div>
      </div>
    </section>
  );
}

export default MigrationConsole;