
import "./Sidebar.css";

const menuItems = [
  { icon: "▦", label: "Dashboard" },
  { icon: "⌘", label: "SQL Editor" },
  { icon: "⇄", label: "Migration Management" },
  { icon: "◷", label: "Query History" },
  { icon: "⚙", label: "Settings" },
];

function Sidebar({ activePage, setActivePage }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-workspace">
        <div className="workspace-icon">DB</div>

        <div>
          <h4>Workspace</h4>
          <p>Personal Environment</p>
        </div>
      </div>

      <div className="sidebar-section-label">
        MAIN MENU
      </div>

      <ul className="sidebar-menu">
        {menuItems.map((item) => (
          <li
            key={item.label}
            className={`sidebar-item ${
              activePage === item.label ? "active" : ""
            }`}
            onClick={() => setActivePage(item.label)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setActivePage(item.label);
              }
            }}
          >
            <span className="sidebar-item-icon">
              {item.icon}
            </span>

            <span>{item.label}</span>

            {activePage === item.label && (
              <span className="active-indicator"></span>
            )}
          </li>
        ))}
      </ul>

      <div className="sidebar-bottom">
        <div className="sidebar-help-icon">?</div>

        <div>
          <h4>Need Help?</h4>
          <p>Explore documentation</p>
        </div>

        <span className="help-arrow">↗</span>
      </div>

      <div className="sidebar-version">
        <span className="version-dot"></span>
        ShadowBase v1.0.0
      </div>
    </aside>
  );
}

export default Sidebar;