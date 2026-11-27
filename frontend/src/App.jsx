import { useState } from "react";

import Navbar from "./Components/Navbar";
import Dashboard from "./Components/Dashboard";
import Sidebar from "./Components/Sidebar";
import Settings from "./Components/Settings";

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
    return { ...DEFAULT_SETTINGS, ...(saved && typeof saved === "object" ? saved : {}) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const initialConnectionStatus = {
  backend: { status: "pending", message: "Backend integration follows frontend finalization" },
  database: { status: "pending", message: "Database integration follows frontend finalization" },
};

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [connectionStatus] = useState(initialConnectionStatus);
  const [settings, setSettings] = useState(readSettings);

  const handleSettingsChange = (nextSettings) => {
    setSettings((previous) => ({ ...previous, ...nextSettings }));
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

    return (
      <Dashboard
        activePage={activePage}
        connectionStatus={connectionStatus}
        editorFontSize={Number(settings.fontSize) || 14}
        editorAutoSave={settings.autoSave}
      />
    );
  };

  return (
    <div className={`app-container ${settings.darkMode ? "theme-dark" : "theme-light"}`}>
      <Navbar
        workspaceName={settings.workspaceName}
        connectionStatus={connectionStatus}
      />

      <div className="main-layout">
        <Sidebar activePage={activePage} setActivePage={setActivePage} />
        <main className="main-content">{renderPage()}</main>
      </div>
    </div>
  );
}

export default App;