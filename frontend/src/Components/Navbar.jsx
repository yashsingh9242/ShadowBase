
import "./Navbar.css";

function Navbar({ workspaceName }) {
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

      <div className="nav-center">
        <div className="nav-status backend-checking">
          <span className="status-dot"></span>
          Backend Checking...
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