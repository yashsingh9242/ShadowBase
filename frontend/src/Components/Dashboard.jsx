
import { useEffect } from "react";

import SQLEditor from "./SQLEditor";
import MigrationManagement from "./MigrationManagement";
import QueryHistory from "./QueryHistory";
import ConnectionManagement from "./ConnectionManagement";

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
  connectionId,
  onConnectionSelect,
  queryHistory = [],
  historyLoading = false,
  historyError = "",
  onHistoryRefresh,
  onClearHistory,
  onDeleteQuery,
  migrations = [],
  onCreateMigration,
  savedQueries = [],
  consoleLogs = [],
  editorQuery,
  onEditorQueryChange,
  selectedQuery,
  onSavedQueriesChange,
  onQueryExecuted,
  onReuseQuery,
  onNavigate,
  editorFontSize = 14,
  editorAutoSave = true,
  darkMode = true,
}) {
  const backendStatus =
    connectionStatus.backend?.status || "pending";

  const databaseStatus =
    connectionStatus.database?.status || "pending";

  const getStatusLabel = (status) => {
    if (status === "connected") return "Connected";
    if (status === "disconnected") return "Disconnected";
    return "Deferred";
  };

  // Dashboard statistics use backend history from App
  const failedQueries = queryHistory.filter(
    (item) =>
      String(item.status).toUpperCase() === "ERROR" ||
      String(item.status).toUpperCase() === "FAILED"
  ).length;

  const totalQueries = queryHistory.length;

  const errorRate =
    totalQueries > 0
      ? Math.round((failedQueries / totalQueries) * 100)
      : 0;

  const recentErrors = queryHistory
    .filter(
      (item) =>
        String(item.status).toUpperCase() === "ERROR" ||
        String(item.status).toUpperCase() === "FAILED"
    )
    .slice(0, 3);

  // Navigate to the selected dashboard section
  useEffect(() => {
    const sectionMap = {
      "SQL Editor": "sql-editor-section",
      "Query History": "query-logs-section",
      "Migration Management": "migration-history-section",
    };

    const targetId = sectionMap[activePage];

    if (!targetId) {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
      return;
    }

    const timer = setTimeout(() => {
      document
        .getElementById(targetId)
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 80);

    return () => clearTimeout(timer);
  }, [activePage]);

  return (
    <div className="dashboard">
      {/* Dashboard Header */}
      <header className="dashboard-header">
        <div>
          <div className="dashboard-breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-sep">/</span>
            <span>Overview</span>
          </div>

          <h1>ShadowBase Workbench</h1>

          <p>
            Manage database connections, execute SQL queries,
            track query history, and organize schema migrations.
          </p>
        </div>

        <div className="dashboard-connection-status">
          <div
            className={`dashboard-status-item status-${backendStatus}`}
          >
            <span className="dashboard-status-dot" />
            <span className="status-label">Backend</span>
            <strong>{getStatusLabel(backendStatus)}</strong>
          </div>

          <div
            className={`dashboard-status-item status-${databaseStatus}`}
          >
            <span className="dashboard-status-dot" />
            <span className="status-label">Database</span>
            <strong>{getStatusLabel(databaseStatus)}</strong>
          </div>
        </div>
      </header>

      {/* KPI Metrics */}
      <section
        className="dashboard-stats"
        aria-label="Workspace summary"
      >
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Total Queries</span>
            <span className="stat-icon-muted">
              <TerminalIcon size={15} />
            </span>
          </div>

          <div className="stat-value">{totalQueries}</div>

          <p className="stat-caption">
            Queries recorded in this workspace
          </p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Query Error Rate</span>

            <span
              className={`stat-pill ${
                failedQueries > 0
                  ? "pill-danger"
                  : "pill-neutral"
              }`}
            >
              {failedQueries} failed
            </span>
          </div>

          <div className="stat-value">{errorRate}%</div>

          <p className="stat-caption">
            Percentage of failed SQL executions
          </p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Execution Target</span>
            <span className="stat-icon-muted">
              <GitBranchIcon size={15} />
            </span>
          </div>

          <div className="stat-value">
            {connectionId ? "Database" : "Not Selected"}
          </div>

          <p className="stat-caption">
            {connectionId
              ? "A database connection is selected"
              : "Select a database connection to execute SQL"}
          </p>
        </div>
      </section>

      {/* Database Connection Management */}
      <ConnectionManagement
        selectedConnectionId={connectionId}
        onConnectionSelect={onConnectionSelect}
      />

      {/* Validation Monitor */}
      <section className="panel-card dashboard-error-section">
        <div className="panel-header">
          <div className="panel-title-group">
            <span
              className={`status-badge-icon ${
                failedQueries === 0 ? "is-clear" : "is-error"
              }`}
            >
              {failedQueries > 0 ? (
                <AlertIcon size={15} />
              ) : (
                <CheckIcon size={15} />
              )}
            </span>

            <div>
              <h2>Validation Monitor</h2>
              <p>
                SQL execution failures and error details
                will appear here.
              </p>
            </div>
          </div>

          <div className="dashboard-error-summary">
            <span
              className={`count-chip ${
                failedQueries > 0 ? "is-error" : "is-clear"
              }`}
            >
              <span className="chip-dot" />
              {failedQueries}{" "}
              {failedQueries === 1 ? "Error" : "Errors"}
            </span>

            {failedQueries > 0 && (
              <span className="dashboard-error-latest">
                Latest 3 shown
              </span>
            )}
          </div>
        </div>

        {recentErrors.length > 0 ? (
          <div className="dashboard-error-list">
            {recentErrors.map((item, index) => (
              <article
                className="dashboard-error-item"
                key={item.id}
              >
                <div className="error-item-top">
                  <div className="error-item-meta">
                    <span className="error-index">
                      #{String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="error-tag">
                      SQL Execution Failed
                    </span>

                    <span className="error-source">
                      Backend
                    </span>
                  </div>

                  <time className="error-timestamp">
                    {item.executedAt
                      ? new Date(item.executedAt).toLocaleString()
                      : "Date unavailable"}
                  </time>
                </div>

                <p className="error-message-text">
                  {item.errorMessage ||
                    item.message ||
                    "Execution failed. No additional details were recorded."}
                </p>

                <div className="error-code-block">
                  <div className="error-code-bar">
                    <span>query.sql</span>

                    <button
                      type="button"
                      className="error-reopen-btn"
                      onClick={() =>
                        onReuseQuery?.(item.queryText || item.query || "")
                      }
                      disabled={!(item.queryText || item.query)}
                    >
                      Open in Editor
                      <ArrowUpRightIcon size={13} />
                    </button>
                  </div>

                  <pre>
                    <code>
                      {(item.queryText || item.query)
                        ? (item.queryText || item.query).length > 220
                          ? `${(item.queryText || item.query).slice(0, 220)}...`
                          : item.queryText || item.query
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
              <strong>No execution errors recorded</strong>
              <p>SQL execution errors will appear here.</p>
            </div>

            <span className="empty-status-tag">All Clear</span>
          </div>
        )}

        <div className="panel-footer-bar">
          <span>Loaded from backend query history</span>
          <span>{failedQueries} total failed queries</span>
        </div>
      </section>

      {/* SQL Editor */}
      <section
        className="dashboard-section"
        id="sql-editor-section"
      >
        <SQLEditor
          connectionId={connectionId}
          onQueryExecuted={onQueryExecuted}
          selectedQuery={selectedQuery}
          editorFontSize={editorFontSize}
          editorAutoSave={editorAutoSave}
          darkMode={darkMode}
        />
      </section>

      {/* Query History */}
      <section
        className="dashboard-section"
        id="query-logs-section"
      >
        <QueryHistory
          connectionId={connectionId}
          history={queryHistory}
          loading={historyLoading}
          error={historyError}
          onReuse={onReuseQuery}
          onRefresh={onHistoryRefresh}
          onClear={onClearHistory}
          onDelete={onDeleteQuery}
        />
      </section>

      {/* Migration Management */}
      <section
        className="dashboard-section"
        id="migration-history-section"
      >
        <MigrationManagement
          migrations={migrations}
          onCreateMigration={onCreateMigration}
          consoleLogs={consoleLogs}
        />
      </section>
    </div>
  );
}

export default Dashboard;
