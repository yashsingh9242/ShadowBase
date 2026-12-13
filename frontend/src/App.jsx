
import { useEffect, useRef, useState } from "react";

import Navbar from "./Components/Navbar";
import Dashboard from "./Components/Dashboard";
import Sidebar from "./Components/Sidebar";
import Settings from "./Components/Settings";
import SQLEditor from "./Components/SQLEditor";
import QueryHistory from "./Components/QueryHistory";
import MigrationManagement from "./Components/MigrationManagement";

import {
  getQueryHistory,
  deleteQueryHistory,
  clearQueryHistory,
} from "./services/queryService";
import { getConnectionStatuses } from "./services/healthService";

import "./App.css";

const DEFAULT_SETTINGS = {
  workspaceName: "My Database",
  timezone: "Asia/Kolkata",
  fontSize: "14",
  autoSave: true,
  darkMode: true,
  notifications: true,
};

function readSettings() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("shadowbase_settings")
    );

    return {
      ...DEFAULT_SETTINGS,
      ...(saved && typeof saved === "object" ? saved : {}),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function readLocalArray(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const initialConnectionStatus = {
  backend: {
    status: "pending",
    message: "Backend connection not checked yet",
  },
  database: {
    status: "pending",
    message: "Select and test a database connection",
  },
};

function normalizeHistoryItem(item) {
  if (!item || typeof item !== "object") return item;

  const queryText = item.queryText ?? item.query ?? "";
  const normalizedStatus = String(item.status || "").toUpperCase();
  const isFailed =
    normalizedStatus === "FAILED" || normalizedStatus === "ERROR";

  return {
    ...item,
    queryText,
    query: item.query ?? queryText,
    errorMessage:
      item.errorMessage ?? (isFailed ? item.message || null : null),
  };
}

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  const [connectionStatus, setConnectionStatus] = useState(
    initialConnectionStatus
  );

  const [settings, setSettings] = useState(readSettings);

  // Selected database connection
  const [selectedConnectionId, setSelectedConnectionId] =
    useState(null);

  // Backend query history: single source of truth
  const [queryHistory, setQueryHistory] = useState([]);

  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const [migrations, setMigrations] = useState(() =>
    readLocalArray("shadowbase_migrations")
  );

  const [savedQueries, setSavedQueries] = useState(() =>
    readLocalArray("shadowbase_saved_queries")
  );

  const [consoleLogs, setConsoleLogs] = useState([]);

  const [editorQuery, setEditorQuery] = useState(
    "SELECT * FROM students;"
  );

  const [selectedQuerySignal, setSelectedQuerySignal] =
    useState(null);

  const reuseVersionRef = useRef(0);

  // Check backend and database health status
  useEffect(() => {
    let cancelled = false;

    const loadHealthStatus = async () => {
      try {
        const statuses = await getConnectionStatuses();
        if (!cancelled) {
          setConnectionStatus(statuses);
        }
      } catch {
        // Keep previous status if health check fails unexpectedly.
      }
    };

    loadHealthStatus();

    return () => {
      cancelled = true;
    };
  }, [historyRefreshKey]);

  // Fetch query history from the backend
  useEffect(() => {
    let cancelled = false;

    const loadBackendHistory = async () => {
      try {
        setHistoryLoading(true);
        setHistoryError("");

        const data = await getQueryHistory(selectedConnectionId);

        if (!cancelled) {
          setQueryHistory(
            Array.isArray(data) ? data.map(normalizeHistoryItem) : []
          );
        }
      } catch (error) {
        if (!cancelled) {
          setHistoryError(
            error.message || "Unable to load query history."
          );
          setQueryHistory([]);
          console.error("History API error:", error);
        }
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      }
    };

    loadBackendHistory();

    return () => {
      cancelled = true;
    };
  }, [selectedConnectionId, historyRefreshKey]);

  // Save migrations locally
  useEffect(() => {
    try {
      localStorage.setItem(
        "shadowbase_migrations",
        JSON.stringify(migrations)
      );
    } catch (error) {
      console.error("Error saving migrations:", error);
    }
  }, [migrations]);

  // Save scripts locally
  useEffect(() => {
    if (!settings.autoSave) return;

    try {
      localStorage.setItem(
        "shadowbase_saved_queries",
        JSON.stringify(savedQueries)
      );
    } catch (error) {
      console.error("Unable to save queries:", error);
    }
  }, [savedQueries, settings.autoSave]);

  // Save application settings
  useEffect(() => {
    try {
      localStorage.setItem(
        "shadowbase_settings",
        JSON.stringify(settings)
      );
    } catch (error) {
      console.error("Unable to save settings:", error);
    }
  }, [settings]);

  const handleSettingsChange = (nextSettings) => {
    setSettings((previous) => ({
      ...previous,
      ...nextSettings,
    }));
  };

  const handleToggleTheme = () => {
    setSettings((previous) => ({
      ...previous,
      darkMode: !previous.darkMode,
    }));
  };

  // Refresh history from the backend
  const refreshQueryHistory = () => {
    setHistoryRefreshKey((previous) => previous + 1);
  };

  // Called after SQL execution
  const handleQueryExecuted = (
    query,
    status,
    message = "",
    response = null
  ) => {
    const successful = status === "success";

    const newHistoryItem = {
      id: response?.id || `${Date.now()}`,
      connectionId: response?.connectionId || selectedConnectionId,
      queryText: query,
      status: successful ? "SUCCESS" : "FAILED",
      rowCount: response?.rowCount ?? 0,
      updateCount: response?.updateCount ?? 0,
      executionTimeMs: response?.executionTimeMs ?? 0,
      errorMessage: successful
        ? null
        : response?.errorMessage || message,
      message,
      executedAt: response?.executedAt || new Date().toISOString(),
    };

    // Immediately show the execution result
    setQueryHistory((previous) => [
      newHistoryItem,
      ...previous.filter(
        (item) => item.id !== newHistoryItem.id
      ),
    ]);

    // Fetch authoritative history from backend
    refreshQueryHistory();

    // Add execution to application console
    setConsoleLogs((previous) =>
      [
        {
          id: newHistoryItem.id,
          time: new Date().toLocaleTimeString(),
          type: successful ? "info" : "error",
          message:
            message ||
            (successful
              ? "SQL query executed successfully."
              : "SQL execution failed."),
          query,
        },
        ...previous,
      ].slice(0, 200)
    );
  };

  // Reuse a previous SQL query
  const handleReuseQuery = (query) => {
    if (!query) return;

    reuseVersionRef.current += 1;

    setEditorQuery(query);

    setSelectedQuerySignal({
      query,
      version: reuseVersionRef.current,
    });

    if (
      activePage !== "Dashboard" &&
      activePage !== "SQL Editor"
    ) {
      setActivePage("SQL Editor");
    } else if (activePage === "Dashboard") {
      setTimeout(() => {
        document
          .getElementById("sql-editor-section")
          ?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
      }, 50);
    }
  };

  // Clear backend history
  const handleClearHistory = async () => {
    if (!selectedConnectionId) {
      setHistoryError(
        "Select a database connection to clear its history."
      );
      return;
    }

    try {
      await clearQueryHistory(selectedConnectionId);

      setQueryHistory((previous) =>
        previous.filter(
          (item) => item.connectionId !== selectedConnectionId
        )
      );

      setHistoryError("");
    } catch (error) {
      setHistoryError(
        error.message || "Unable to clear query history."
      );
    }
  };

  // Delete a backend history record
  const handleDeleteQuery = async (queryId) => {
    try {
      await deleteQueryHistory(queryId);

      setQueryHistory((previous) =>
        previous.filter((item) => item.id !== queryId)
      );

      setHistoryError("");
    } catch (error) {
      setHistoryError(
        error.message || "Unable to delete query."
      );
      throw error;
    }
  };

  // Create a migration draft
  const handleCreateMigration = (newMigration) => {
    setMigrations((previous) => [
      ...previous,
      newMigration,
    ]);

    setConsoleLogs((previous) =>
      [
        {
          id: `${Date.now()}`,
          time: new Date().toLocaleTimeString(),
          type: "system",
          message: `Migration draft ${newMigration.id} created locally.`,
          query: newMigration.sql,
        },
        ...previous,
      ].slice(0, 200)
    );
  };

  const renderPage = () => {
    if (activePage === "Settings") {
      return (
        <Settings
          settings={settings}
          onSettingsChange={handleSettingsChange}
        />
      );
    }

    if (activePage === "SQL Editor") {
      return (
        <div className="focused-page">
          <header className="focused-page-header">
            <div>
              <div className="page-breadcrumb">
                <span>Workspace</span>
                <span>/</span>
                <span>SQL Editor</span>
              </div>

              <h1>SQL Workbench</h1>
            </div>
          </header>

          <SQLEditor
            connectionId={selectedConnectionId}
            onQueryExecuted={handleQueryExecuted}
            selectedQuery={selectedQuerySignal}
            editorFontSize={Number(settings.fontSize) || 14}
            editorAutoSave={settings.autoSave}
            darkMode={settings.darkMode}
          />
        </div>
      );
    }

    if (activePage === "Query History") {
      return (
        <div className="focused-page">
          <header className="focused-page-header">
            <div>
              <div className="page-breadcrumb">
                <span>Workspace</span>
                <span>/</span>
                <span>Query History</span>
              </div>

              <h1>Query History</h1>
            </div>
          </header>

          <QueryHistory
            connectionId={selectedConnectionId}
            history={queryHistory}
            loading={historyLoading}
            error={historyError}
            onReuse={handleReuseQuery}
            onRefresh={refreshQueryHistory}
            onClear={handleClearHistory}
            onDelete={handleDeleteQuery}
          />
        </div>
      );
    }

    if (activePage === "Migration Management") {
      return (
        <div className="focused-page">
          <header className="focused-page-header">
            <div>
              <div className="page-breadcrumb">
                <span>Workspace</span>
                <span>/</span>
                <span>Migrations</span>
              </div>

              <h1>Migration Management</h1>
            </div>
          </header>

          <MigrationManagement
            migrations={migrations}
            onCreateMigration={handleCreateMigration}
            consoleLogs={consoleLogs}
          />
        </div>
      );
    }

    return (
      <Dashboard
        activePage={activePage}
        connectionStatus={connectionStatus}
        connectionId={selectedConnectionId}
        onConnectionSelect={setSelectedConnectionId}
        queryHistory={queryHistory}
        historyLoading={historyLoading}
        historyError={historyError}
        onHistoryRefresh={refreshQueryHistory}
        onClearHistory={handleClearHistory}
        onDeleteQuery={handleDeleteQuery}
        migrations={migrations}
        onCreateMigration={handleCreateMigration}
        savedQueries={savedQueries}
        consoleLogs={consoleLogs}
        editorQuery={editorQuery}
        onEditorQueryChange={setEditorQuery}
        selectedQuery={selectedQuerySignal}
        onSavedQueriesChange={setSavedQueries}
        onQueryExecuted={handleQueryExecuted}
        onReuseQuery={handleReuseQuery}
        onNavigate={setActivePage}
        editorFontSize={Number(settings.fontSize) || 14}
        editorAutoSave={settings.autoSave}
        darkMode={settings.darkMode}
      />
    );
  };

  return (
    <div
      className={`app-container ${
        settings.darkMode ? "theme-dark" : "theme-light"
      }`}
    >
      <Navbar
        workspaceName={settings.workspaceName}
        connectionStatus={connectionStatus}
        darkMode={settings.darkMode}
        onToggleTheme={handleToggleTheme}
        notificationsEnabled={settings.notifications}
        onNavigate={setActivePage}
      />

      <div className="main-layout">
        <Sidebar
          activePage={activePage}
          setActivePage={setActivePage}
          workspaceName={settings.workspaceName}
          counts={{
            history: queryHistory.length,
            migrations: migrations.length,
          }}
        />

        <main className="main-content">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}

export default App;
