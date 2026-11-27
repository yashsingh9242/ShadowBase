import { useEffect, useRef, useState } from "react";
import SQLEditor from "./SQLEditor";
import MigrationManagement from "./MigrationManagement";
import QueryHistory from "./QueryHistory";
import {
  AlertIcon,
  ArrowUpRightIcon,
  CheckIcon,
  GitBranchIcon,
  TerminalIcon,
} from "./Icons";
import "./Dashboard.css";

function Dashboard({
  activePage = "Dashboard",
  connectionStatus = {},
  editorFontSize = 14,
  editorAutoSave = true,
  darkMode = true,
}) {
  const [queryHistory, setQueryHistory] = useState(() => {
    try {
      const savedHistory = localStorage.getItem("shadowbase_query_history");
      const parsed = savedHistory ? JSON.parse(savedHistory) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [selectedQuery, setSelectedQuery] = useState(null);
  const [consoleLogs, setConsoleLogs] = useState([]);
  const reuseVersionRef = useRef(0);

  const backendStatus = connectionStatus.backend?.status || "pending";
  const databaseStatus = connectionStatus.database?.status || "pending";

  const getStatusLabel = (status) => {
    if (status === "connected") return "Connected";
    if (status === "disconnected") return "Disconnected";
    return "Deferred";
  };

  useEffect(() => {
    try {
      localStorage.setItem(
        "shadowbase_query_history",
        JSON.stringify(queryHistory)
      );
    } catch (error) {
      console.error("Unable to save query history:", error);
    }
  }, [queryHistory]);

  const handleQueryExecuted = (query, status, message = "") => {
    const newHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      query,
      status,
      errorMessage: status === "error" ? message : "",
      date: new Date().toLocaleString(),
    };

    setQueryHistory((previousHistory) => [
      newHistoryItem,
      ...previousHistory,
    ]);

    setConsoleLogs((previousLogs) =>
      [
        {
          id: newHistoryItem.id,
          time: new Date().toLocaleTimeString(),
          type: status === "error" ? "error" : "info",
          message:
            status === "error"
              ? message || "SQL validation failed."
              : "SQL validation passed. Database execution is not enabled yet.",
          query,
        },
        ...previousLogs,
      ].slice(0, 200)
    );
  };

  const handleReuseQuery = (query) => {
    reuseVersionRef.current += 1;
    setSelectedQuery({
      query,
      version: reuseVersionRef.current,
    });

    document.getElementById("sql-editor-section")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleClearHistory = () => {
    setQueryHistory([]);
  };

  const handleDeleteQuery = (queryId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this query?"
    );

    if (!confirmDelete) return;

    setQueryHistory((previousHistory) =>
      previousHistory.filter((item) => item.id !== queryId)
    );
  };

  const failedQueries = queryHistory.filter(
    (item) => item.status === "error"
  ).length;

  const totalQueries = queryHistory.length;

  const errorRate =
    totalQueries > 0
      ? Math.round((failedQueries / totalQueries) * 100)
      : 0;

  const recentErrors = queryHistory
    .filter((item) => item.status === "error")
    .slice(0, 3);

  useEffect(() => {
    const sectionMap = {
      "SQL Editor": "sql-editor-section",
      "Query History": "query-logs-section",
      "Migration Management": "migration-history-section",
    };

    const targetId = sectionMap[activePage];

    if (!targetId) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const timer = setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);

    return () => clearTimeout(timer);
  }, [activePage]);

  return (
    <div className="dashboard">
      {/* Page Header */}
      <header className="dashboard-header">
        <div>
          <div className="dashboard-breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-sep">/</span>
            <span>Overview</span>
          </div>

          <h1>ShadowBase Workbench</h1>
          <p>
            Validate PostgreSQL queries, track validation logs, and organize schema migration drafts.
          </p>
        </div>

        <div className="dashboard-connection-status">
          <div className={`dashboard-status-item status-${backendStatus}`}>
            <span className="dashboard-status-dot" />
            <span className="status-label">Backend</span>
            <strong>{getStatusLabel(backendStatus)}</strong>
          </div>

          <div className={`dashboard-status-item status-${databaseStatus}`}>
            <span className="dashboard-status-dot" />
            <span className="status-label">Database</span>
            <strong>{getStatusLabel(databaseStatus)}</strong>
          </div>
        </div>
      </header>

      {/* KPI Metrics Row */}
      <section className="dashboard-stats" aria-label="Workspace summary">
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Total Queries</span>
            <span className="stat-icon-muted">
              <TerminalIcon size={15} />
            </span>
          </div>
          <div className="stat-value">{totalQueries}</div>
          <p className="stat-caption">Queries validated in this workspace</p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Validation Error Rate</span>
            <span className={`stat-pill ${failedQueries > 0 ? "pill-danger" : "pill-neutral"}`}>
              {failedQueries} failed
            </span>
          </div>
          <div className="stat-value">{errorRate}%</div>
          <p className="stat-caption">Percentage of failed SQL validations</p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Execution Target</span>
            <span className="stat-icon-muted">
              <GitBranchIcon size={15} />
            </span>
          </div>
          <div className="stat-value">Local</div>
          <p className="stat-caption">Backend integration follows frontend finalization</p>
        </div>
      </section>

      {/* Validation Monitor (Recent Errors) */}
      <section className="panel-card dashboard-error-section">
        <div className="panel-header">
          <div className="panel-title-group">
            <span className={`status-badge-icon ${failedQueries === 0 ? "is-clear" : "is-error"}`}>
              {failedQueries > 0 ? <AlertIcon size={15} /> : <CheckIcon size={15} />}
            </span>
            <div>
              <h2>Validation Monitor</h2>
              <p>
                Frontend SQL validation failures. Database execution errors will appear once backend integration is connected.
              </p>
            </div>
          </div>

          <div className="dashboard-error-summary">
            <span className={`count-chip ${failedQueries > 0 ? "is-error" : "is-clear"}`}>
              <span className="chip-dot" />
              {failedQueries} {failedQueries === 1 ? "Error" : "Errors"}
            </span>
            {failedQueries > 0 && (
              <span className="dashboard-error-latest">Latest 3 shown</span>
            )}
          </div>
        </div>

        {recentErrors.length > 0 ? (
          <div className="dashboard-error-list">
            {recentErrors.map((item, index) => (
              <article className="dashboard-error-item" key={item.id}>
                <div className="error-item-top">
                  <div className="error-item-meta">
                    <span className="error-index">
                      #{String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="error-tag">SQL Validation Failed</span>
                    <span className="error-source">Frontend check</span>
                  </div>
                  <time className="error-timestamp">
                    {item.date || "Date unavailable"}
                  </time>
                </div>

                <p className="error-message-text">
                  {item.errorMessage ||
                    "Validation failed. No additional details were recorded."}
                </p>

                <div className="error-code-block">
                  <div className="error-code-bar">
                    <span>query.sql</span>
                    <button
                      type="button"
                      className="error-reopen-btn"
                      onClick={() => handleReuseQuery(item.query || "")}
                      disabled={!item.query}
                    >
                      Open in Editor
                      <ArrowUpRightIcon size={13} />
                    </button>
                  </div>
                  <pre>
                    <code>
                      {item.query
                        ? item.query.length > 220
                          ? `${item.query.slice(0, 220)}...`
                          : item.query
                        : "No query preview available."}
                    </code>
                  </pre>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="dashboard-error-empty">
            <div className="empty-status-icon">
              <CheckIcon size={16} />
            </div>
            <div className="empty-status-copy">
              <strong>No validation errors recorded</strong>
              <p>
                All recent SQL checks passed. Any syntax or completeness failures will surface here.
              </p>
            </div>
            <span className="empty-status-tag">All Clear</span>
          </div>
        )}

        <div className="panel-footer-bar">
          <span>Stored locally in browser storage</span>
          <span>{failedQueries} total failed validations</span>
        </div>
      </section>

      {/* SQL Workspace */}
      <section className="dashboard-section" id="sql-editor-section">
        <SQLEditor
          onQueryExecuted={handleQueryExecuted}
          selectedQuery={selectedQuery}
          editorFontSize={editorFontSize}
          editorAutoSave={editorAutoSave}
          darkMode={darkMode}
        />
      </section>

      {/* Query History */}
      <section className="dashboard-section" id="query-logs-section">
        <QueryHistory
          history={queryHistory}
          onReuse={handleReuseQuery}
          onClear={handleClearHistory}
          onDelete={handleDeleteQuery}
        />
      </section>

      {/* Migration Management & Console */}
      <section className="dashboard-section" id="migration-history-section">
        <MigrationManagement consoleLogs={consoleLogs} />
      </section>
    </div>
  );
}

export default Dashboard;
