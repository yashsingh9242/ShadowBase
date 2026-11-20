import "./Navbar.css";

function Navbar({
  workspaceName,
  connectionStatus = {},
}) {
  const backendStatus =
    connectionStatus.backend?.status || "pending";

  const databaseStatus =
    connectionStatus.database?.status || "pending";

  const getStatusLabel = (status) => {
    if (status === "connected") return "Connected";
    if (status === "disconnected") return "Disconnected";
    return "Waiting for API";
  };

  return (
    <nav className="navbar">
      <div className="nav-left">
        <div className="brand-icon">
          <span>✦</span>
        </div>

        <div className="brand-info">
          <h2>
            Shadow<span>Base</span>
          </h2>
          <p>DATABASE MANAGEMENT PLATFORM</p>
        </div>
      </div>

      <div className="nav-center nav-status-group">
        <div className={`nav-status status-${backendStatus}`}>
          <span className="status-dot"></span>
          Backend: {getStatusLabel(backendStatus)}
        </div>

        <div className={`nav-status status-${databaseStatus}`}>
          <span className="status-dot"></span>
          PostgreSQL: {getStatusLabel(databaseStatus)}
        </div>
      </div>

      <div className="nav-right">
        <div className="nav-database">
          <span className="database-icon">◈</span>

          <div>
            <small>WORKSPACE</small>
            <strong>{workspaceName || "My Database"}</strong>
          </div>
        </div>

        <button
          className="notification-btn"
          aria-label="Notifications"
          type="button"
        >
          ♧
          <span className="notification-dot"></span>
        </button>

        <div className="nav-profile">
          <div className="profile-avatar">A</div>

          <div className="profile-info">
            <strong>Admin</strong>
            <small>Administrator</small>
          </div>

          <span className="profile-arrow">⌄</span>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;