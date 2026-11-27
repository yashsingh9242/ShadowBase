import { useEffect, useRef, useState } from "react";

import Navbar from "./Components/Navbar";
import Dashboard from "./Components/Dashboard";
import Sidebar from "./Components/Sidebar";
import Settings from "./Components/Settings";
import SQLEditor from "./Components/SQLEditor";
import QueryHistory from "./Components/QueryHistory";
import MigrationManagement from "./Components/MigrationManagement";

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
    const saved = JSON.parse(localStorage.getItem("shadowbase_settings"));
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
    message: "Backend integration follows frontend finalization",
  },
  database: {
    status: "pending",
    message: "Database integration follows frontend finalization",
  },
};

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [connectionStatus] = useState(initialConnectionStatus);
  const [settings, setSettings] = useState(readSettings);

  // Shared workspace state preserved across view switches
  const [queryHistory, setQueryHistory] = useState(() =>
    readLocalArray("shadowbase_query_history")
  );
  const [migrations, setMigrations] = useState(() =>
    readLocalArray("shadowbase_migrations")
  );
  const [savedQueries, setSavedQueries] = useState(() =>
    readLocalArray("shadowbase_saved_queries")
  );
  const [consoleLogs, setConsoleLogs] = useState([]);
  const [editorQuery, setEditorQuery] = useState("SELECT * FROM students;");
  const [selectedQuerySignal, setSelectedQuerySignal] = useState(null);
  const reuseVersionRef = useRef(0);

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

  useEffect(() => {
    try {
      localStorage.setItem("shadowbase_migrations", JSON.stringify(migrations));
    } catch (error) {
      console.error("Error saving migrations:", error);
    }
  }, [migrations]);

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

  const handleSettingsChange = (nextSettings) => {
    setSettings((previous) => ({ ...previous, ...nextSettings }));
  };

  const handleToggleTheme = () => {
    setSettings((previous) => {
      const next = { ...previous, darkMode: !previous.darkMode };
      try {
        localStorage.setItem("shadowbase_settings", JSON.stringify(next));
      } catch {
        // Ignore storage errors on quick theme toggle
      }
      return next;
    });
  };

  const handleQueryExecuted = (query, status, message = "") => {
    const newHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      query,
      status,
      errorMessage: status === "error" ? message : "",
      date: new Date().toLocaleString(),
    };

    setQueryHistory((previousHistory) => [newHistoryItem, ...previousHistory]);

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
    setEditorQuery(query);
    setSelectedQuerySignal({
      query,
      version: reuseVersionRef.current,
    });

    if (activePage !== "Dashboard" && activePage !== "SQL Editor") {
      setActivePage("SQL Editor");
    } else if (activePage === "Dashboard") {
      document.getElementById("sql-editor-section")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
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

  const handleCreateMigration = (newMigration) => {
    setMigrations((prev) => [...prev, newMigration]);
    setConsoleLogs((prev) =>
      [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          time: new Date().toLocaleTimeString(),
          type: "system",
          message: `Migration draft ${newMigration.id} (${newMigration.description}) created locally.`,
          query: newMigration.sql,
        },
        ...prev,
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
            variant="full"
            query={editorQuery}
            onQueryChange={setEditorQuery}
            onQueryExecuted={handleQueryExecuted}
            selectedQuery={selectedQuerySignal}
            savedQueries={savedQueries}
            onSavedQueriesChange={setSavedQueries}
            editorFontSize={Number(settings.fontSize) || 14}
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
            history={queryHistory}
            onReuse={handleReuseQuery}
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
        connectionStatus={connectionStatus}
        queryHistory={queryHistory}
        migrations={migrations}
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
        <main className="main-content">{renderPage()}</main>
      </div>
    </div>
  );
}

export default App;
