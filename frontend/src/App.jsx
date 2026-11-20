import { useEffect, useState } from "react";

import Navbar from "./Components/Navbar";
import Dashboard from "./Components/Dashboard";
import Sidebar from "./Components/Sidebar";
import Settings from "./Components/Settings";

import { getConnectionStatuses } from "./services/healthService";

import "./App.css";

const initialConnectionStatus = {
  backend: {
    status: "pending",
    message: "Waiting for API",
  },
  database: {
    status: "pending",
    message: "Waiting for API",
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

  // Check Backend and Database Connectivity
  useEffect(() => {
    let isMounted = true;

    const checkConnections = async () => {
      const result = await getConnectionStatuses();

      if (isMounted) {
        setConnectionStatus(result);
      }
    };

    checkConnections();

    const intervalId = setInterval(checkConnections, 10000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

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