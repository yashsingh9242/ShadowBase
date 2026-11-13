import SQLEditor from "./SQLEditor";
import MigrationManagement from "./MigrationManagement";

function Dashboard() {
  return (
    <main className="dashboard">
      <h1>Dashboard</h1>

      <p>Welcome to ShadowBase Migration Sandbox.</p>

      <div className="cards">
        <div className="card">
          <h3>Total Queries</h3>
          <h2>0</h2>
        </div>

        <div className="card">
          <h3>Error Rate</h3>
          <h2>0%</h2>
        </div>

        <div className="card">
          <h3>Migration Status</h3>
          <h2>Pending</h2>
        </div>
      </div>

      <SQLEditor />
      <MigrationManagement />
    </main>
  );
}

export default Dashboard;