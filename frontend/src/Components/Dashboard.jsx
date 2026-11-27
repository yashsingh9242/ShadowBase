
import { useEffect, useState } from "react";
import SQLEditor from "./SQLEditor";
import MigrationManagement from "./MigrationManagement";
import QueryHistory from "./QueryHistory";
import "./Dashboard.css";

function Dashboard({
  activePage = "Dashboard",
  connectionStatus = {},
  editorFontSize = 14,
  editorAutoSave = true,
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

    setConsoleLogs((previousLogs) => [
      {
        id: newHistoryItem.id,
        time: new Date().toLocaleTimeString(),
        type: status === "error" ? "error" : "info",
        message: status === "error"
          ? message || "SQL validation failed."
          : "SQL validation passed. Database execution is not enabled yet.",
        query,
      },
      ...previousLogs,
    ].slice(0, 200));
  };

  const handleReuseQuery = (query) => {
    setSelectedQuery({
      query,
      version: Date.now(),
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
    }, 100);

    return () => clearTimeout(timer);
  }, [activePage]);

  return (
    <main className="dashboard">
      {/* Dashboard Header */}
      <section className="dashboard-header">
        <div>
          <div className="dashboard-breadcrumb">
            WORKSPACE <span>/</span> OVERVIEW
          </div>

          <h1>
            Welcome to <span>ShadowBase</span>
          </h1>

          <p>
            Manage SQL scripts, review validation activity and organize migration drafts.
          </p>
        </div>

        <div className="dashboard-connection-status">
          <div className={`dashboard-status-item status-${backendStatus}`}>
            <span className="dashboard-status-dot"></span>
            <span>Backend</span>
            <strong>{getStatusLabel(backendStatus)}</strong>
          </div>

          <div className={`dashboard-status-item status-${databaseStatus}`}>
            <span className="dashboard-status-dot"></span>
            <span>Database</span>
            <strong>{getStatusLabel(databaseStatus)}</strong>
          </div>
        </div>
      </section>

      {/* Dashboard Statistics */}
      <section className="dashboard-stats">
        <div className="stat-card queries-card">
          <div className="stat-top">
            <div className="stat-icon blue-icon">⌘</div>
            <span className="stat-label">QUERY ACTIVITY</span>
          </div>

          <h2>{totalQueries}</h2>
          <h3>Total Queries</h3>
          <p>Queries validated in this workspace</p>
          <div className="stat-decoration blue-decoration"></div>
        </div>

        <div className="stat-card errors-card">
          <div className="stat-top">
            <div className="stat-icon purple-icon">%</div>
            <span className="stat-label">PERFORMANCE</span>
          </div>

          <h2>{errorRate}%</h2>
          <h3>Error Rate</h3>
          <p>Percentage of failed validations</p>
          <div className="stat-decoration purple-decoration"></div>
        </div>

        <div className="stat-card migration-card">
          <div className="stat-top">
            <div className="stat-icon cyan-icon">⇄</div>
            <span className="stat-label">DATABASE STATUS</span>
          </div>

          <h2>Local</h2>
          <h3>Migration Workspace</h3>
          <p>Backend integration is planned after frontend finalization</p>
          <div className="stat-decoration cyan-decoration"></div>
        </div>
      </section>

      {/* Improved Recent Errors */}
      <section className="dashboard-error-section">
        <div className="dashboard-error-heading">
          <div className="dashboard-error-title">
            <div className={`dashboard-error-icon ${failedQueries === 0 ? "error-icon-clear" : ""}`}>
              {failedQueries > 0 ? "!" : "✓"}
            </div>

            <div>
              <span className="section-eyebrow">
                VALIDATION MONITOR
              </span>
              <h2>Recent Errors</h2>
              <p>
                Review frontend SQL validation failures. Database execution errors will be included after backend integration.
              </p>
            </div>
          </div>

          <div className="dashboard-error-summary">
            <span className="dashboard-error-count">
              <span className="error-count-dot"></span>
              {failedQueries} {failedQueries === 1 ? "ERROR" : "ERRORS"}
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
              <article className="dashboard-error-item" key={item.id}>
                <div className="dashboard-error-card-header">
                  <div className="dashboard-error-card-label">
                    <span className="dashboard-error-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div>
                      <span className="dashboard-error-label">
                        <span className="error-mini-dot"></span>
                        SQL VALIDATION FAILED
                      </span>
                      <span className="dashboard-error-type">
                        Frontend validation
                      </span>
                    </div>
                  </div>

                  <span className="dashboard-error-date">
                    <span className="error-date-icon">◷</span>
                    {item.date || "Date unavailable"}
                  </span>
                </div>

                <div className="dashboard-error-message-box">
                  <div className="dashboard-error-message-heading">
                    <span className="error-message-symbol">!</span>
                    <span>Error message</span>
                  </div>

                  <p className="dashboard-error-message">
                    {item.errorMessage ||
                      "Validation failed. No additional details were recorded."}
                  </p>
                </div>

                <div className="dashboard-error-query">
                  <div className="dashboard-error-query-heading">
                    <span className="query-preview-dot"></span>
                    <span>SQL QUERY PREVIEW</span>
                    <span className="query-file-name">query.sql</span>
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

                <div className="dashboard-error-card-footer">
                  <span className="dashboard-error-footer-note">
                    Review this query in the SQL workspace
                  </span>

                  <button
                    type="button"
                    className="dashboard-error-retry"
                    onClick={() => handleReuseQuery(item.query || "")}
                    disabled={!item.query}
                  >
                    Open in SQL Editor
                    <span>↗</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="dashboard-error-empty">
            <div className="dashboard-empty-icon">✓</div>
            <div>
              <strong>All Clear!</strong>
              <p>
                No failed query validations found. Any future validation
                errors will appear here.
              </p>
            </div>
            <span className="dashboard-empty-status">SYSTEM CLEAR</span>
          </div>
        )}

        <div className="dashboard-error-bottom">
          <span>
            <span className="dashboard-error-bottom-dot"></span>
            Frontend validation history · Stored in this browser
          </span>
          <span>{failedQueries} total failed validations</span>
        </div>
      </section>

      {/* Workspace Banner */}
      <section className="workspace-banner">
        <div className="workspace-banner-icon">✦</div>

        <div>
          <h3>Your Database Workspace</h3>
          <p>
            Write SQL queries, validate statements and manage schema migrations
            from one place.
          </p>
        </div>

        <div className="workspace-tag">DEVELOPMENT</div>
      </section>

      {/* SQL Workspace */}
      <section className="dashboard-section" id="sql-editor-section">
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">DEVELOPMENT TOOL</span>
            <h2>SQL Workspace</h2>
            <p>Write and validate your SQL queries.</p>
          </div>

          <span className="section-badge">SQL EDITOR</span>
        </div>

        <div className="dashboard-component">
          <SQLEditor
            onQueryExecuted={handleQueryExecuted}
            selectedQuery={selectedQuery}
            editorFontSize={editorFontSize}
            editorAutoSave={editorAutoSave}
          />
        </div>
      </section>

      {/* Query History */}
      <section className="dashboard-section" id="query-logs-section">
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">WORKSPACE ACTIVITY</span>
            <h2>Query History</h2>
            <p>Review and reuse your previous SQL queries.</p>
          </div>

          <span className="section-badge">QUERY HISTORY</span>
        </div>

        <div className="dashboard-component">
          <QueryHistory
            history={queryHistory}
            onReuse={handleReuseQuery}
            onClear={handleClearHistory}
            onDelete={handleDeleteQuery}
          />
        </div>
      </section>

      {/* Migration Management */}
      <section
        className="dashboard-section migration-dashboard-section"
        id="migration-history-section"
      >
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">DATABASE CONTROL</span>
            <h2>Migration Management</h2>
            <p>Track and manage your database schema migrations.</p>
          </div>

          <span className="section-badge migration-badge">
            MIGRATIONS
          </span>
        </div>

        <div className="dashboard-component">
          <MigrationManagement
            consoleLogs={consoleLogs}
          />
        </div>
      </section>
    </main>
  );
}

export default Dashboard;