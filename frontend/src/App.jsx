import { useState } from "react";

import Navbar from "./Components/Navbar";
import Dashboard from "./Components/Dashboard";
import Sidebar from "./Components/Sidebar";
import Settings from "./Components/Settings";

import "./App.css";

const initialConnectionStatus = {
  backend: {
    status: "pending",
    message: "Backend integration planned after Week 4",
  },
  database: {
    status: "pending",
    message: "Database integration planned after Week 4",
  },
};

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  const [connectionStatus, setConnectionStatus] = useState(
    initialConnectionStatus
  );

  const [workspaceName, setWorkspaceName] = useState(() => {
    try {
      const savedSettings = JSON.parse(
        localStorage.getItem("shadowbase_settings")
      );

      return savedSettings?.workspaceName || "My Database";
    } catch {
      return "My Database";
    }
  });

  const renderPage = () => {
    switch (activePage) {
      case "Settings":
        return (
          <Settings
            onWorkspaceNameChange={setWorkspaceName}
          />
        );

      case "Dashboard":
      case "SQL Editor":
      case "Query Logs":
      case "Migration History":
      default:
        return (
          <Dashboard
            activePage={activePage}
            connectionStatus={connectionStatus}
          />
        );
    }
  };

  return (
    <div className="app-container">
      <Navbar
        workspaceName={workspaceName}
        connectionStatus={connectionStatus}
      />

      <div className="main-layout">
        <Sidebar
          activePage={activePage}
          setActivePage={setActivePage}
        />

        <main className="main-content">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}

export default App;