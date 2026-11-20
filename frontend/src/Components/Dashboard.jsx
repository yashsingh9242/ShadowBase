import { useEffect, useState } from "react";
import SQLEditor from "./SQLEditor";
import MigrationManagement from "./MigrationManagement";
import QueryHistory from "./QueryHistory";
import "./Dashboard.css";

function Dashboard({
  activePage = "Dashboard",
  connectionStatus = {},
}) {
  const [queryHistory, setQueryHistory] = useState(() => {
    try {
      const savedHistory = localStorage.getItem(
        "shadowbase_query_history"
      );

      return savedHistory ? JSON.parse(savedHistory) : [];
    } catch {
      return [];
    }
  });

  const [selectedQuery, setSelectedQuery] = useState(null);

  const backendStatus =
    connectionStatus.backend?.status || "pending";

  const databaseStatus =
    connectionStatus.database?.status || "pending";

  const getStatusLabel = (status) => {
    if (status === "connected") return "Connected";
    if (status === "disconnected") return "Disconnected";
    return "Waiting for API";
  };

  // Save Query History in Local Storage
  useEffect(() => {
    localStorage.setItem(
      "shadowbase_query_history",
      JSON.stringify(queryHistory)
    );
  }, [queryHistory]);

  // Add New Query to History
  const handleQueryExecuted = (query, status) => {
    const newHistoryItem = {
      id: `${Date.now()}-${queryHistory.length}`,
      query,
      status,
      date: new Date().toLocaleString(),
    };

    setQueryHistory((previousHistory) => [
      newHistoryItem,
      ...previousHistory,
    ]);
  };

  // Reuse Previous Query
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

  // Clear Complete Query History
  const handleClearHistory = () => {
    setQueryHistory([]);
  };

  // Delete Individual Query
  const handleDeleteQuery = (queryId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this query?"
    );

    if (!confirmDelete) return;

    setQueryHistory((previousHistory) =>
      previousHistory.filter((item) => item.id !== queryId)
    );
  };

  // Dashboard Statistics
  const successfulQueries = queryHistory.filter(
    (item) => item.status === "success"
  ).length;

  const totalQueries = queryHistory.length;

  const errorRate =
    totalQueries > 0
      ? Math.round(
          ((totalQueries - successfulQueries) / totalQueries) * 100
        )
      : 0;

  // Sidebar Navigation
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
            Manage your database migrations and monitor your SQL workspace.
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
            <span>PostgreSQL</span>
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

          <h2>Pending</h2>
          <h3>Migration Status</h3>
          <p>Current migration overview</p>
          <div className="stat-decoration cyan-decoration"></div>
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
      <section
        className="dashboard-section"
        id="sql-editor-section"
      >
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
          />
        </div>
      </section>

      {/* Query History */}
      <section
        className="dashboard-section"
        id="query-logs-section"
      >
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
          <MigrationManagement />
        </div>
      </section>

    </main>
  );
}

export default Dashboard;