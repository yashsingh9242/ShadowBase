import { useState } from "react";
import { TerminalIcon, TrashIcon } from "./Icons";
import "./MigrationConsole.css";

function MigrationConsole({ logs = [] }) {
  const [activeTab, setActiveTab] = useState("execution");
  const [clearBoundaryId, setClearBoundaryId] = useState(null);
  const consoleStatus = "local";

  const clearIndex = clearBoundaryId
    ? logs.findIndex((log) => log.id === clearBoundaryId)
    : -1;
  const visibleLogs =
    clearBoundaryId && clearIndex >= 0 ? logs.slice(0, clearIndex) : logs;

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
        title: "No error output recorded",
        description:
          "Frontend SQL validation errors will appear here. Database errors will be added after backend integration.",
      };
    }

    if (activeTab === "system") {
      return {
        title: "No system messages recorded",
        description:
          "Workspace events will appear here as you create and manage migration drafts.",
      };
    }

    return {
      title: "No execution logs yet",
      description:
        "Run SQL validation in the editor to stream activity here. Database execution will be enabled in the backend integration phase.",
    };
  };

  const emptyContent = getEmptyContent();

  return (
    <div className="migration-console">
      <div className="console-header">
        <div>
          <h3>Migration Console</h3>
          <p>Live stream of SQL validation activity and workspace events.</p>
        </div>

        <div className={`console-status console-${consoleStatus}`}>
          <span className="console-status-dot" />
          Frontend Preview
        </div>
      </div>

      <div className="console-window">
        <div className="console-window-header">
          <div className="console-window-title">
            <TerminalIcon size={14} />
            <span>shadowbase-console</span>
          </div>

          <button
            type="button"
            className="console-clear-btn"
            onClick={clearConsole}
            disabled={filteredLogs.length === 0}
          >
            <TrashIcon size={13} />
            Clear
          </button>
        </div>

        <div className="console-toolbar">
          <div
            className="console-tabs"
            role="tablist"
            aria-label="Console log categories"
          >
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
            {filteredLogs.length} {filteredLogs.length === 1 ? "log" : "logs"}
          </span>
        </div>

        <div className="console-output" aria-live="polite">
          <div className="console-welcome">
            <span className="console-prompt">$</span>
            <span>ShadowBase console ready (local validation mode)</span>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="console-empty">
              <strong>{emptyContent.title}</strong>
              <p>{emptyContent.description}</p>
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div
                className={`console-log ${getLogClass(log.type)}`}
                key={log.id}
              >
                <span className="console-log-time">{log.time}</span>

                <span className="console-log-type">
                  {String(log.type).toUpperCase()}
                </span>

                <div className="console-log-content">
                  <span className="console-log-message">{log.message}</span>
                  {log.query && (
                    <pre className="console-log-query">{log.query}</pre>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="console-footer">
          <span>Frontend activity preview</span>
          <span>UTF-8 · PostgreSQL Dialect</span>
        </div>
      </div>
    </div>
  );
}

export default MigrationConsole;
