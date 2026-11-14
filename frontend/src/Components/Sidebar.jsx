
function Sidebar() {
  const menuItems = [
    "Dashboard",
    "SQL Editor",
    "Migration History",
    "Query Logs",
    "Settings",
  ];

  return (
    <aside className="sidebar">
      <h3>Workspace</h3>

      <ul>
        {menuItems.map((item, index) => (
          <li
            key={item}
            className={index === 0 ? "active" : ""}
          >
            {item}
          </li>
        ))}
      </ul>
    </aside>
  );
}

export default Sidebar;

