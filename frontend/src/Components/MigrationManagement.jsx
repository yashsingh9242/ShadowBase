
import { useState } from "react";
import "./MigrationManagement.css";

function MigrationManagement() {
  const [migrations, setMigrations] = useState([
    {
      id: "MIG-001",
      description: "Create Users Table",
      date: "12 Nov 2026",
      status: "Completed",
    },
    {
      id: "MIG-002",
      description: "Add Email Column",
      date: "13 Nov 2026",
      status: "Pending",
    },
    {
      id: "MIG-003",
      description: "Update Database Schema",
      date: "13 Nov 2026",
      status: "Failed",
    },
  ]);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [sql, setSql] = useState("");

  const total = migrations.length;
  const successful = migrations.filter(
    (item) => item.status === "Completed"
  ).length;
  const failed = migrations.filter(
    (item) => item.status === "Failed"
  ).length;
  const pending = migrations.filter(
    (item) => item.status === "Pending"
  ).length;

  const createMigration = (e) => {
    e.preventDefault();

    if (!name.trim() || !sql.trim()) {
      alert("Please enter migration name and SQL script.");
      return;
    }

    const newMigration = {
      id: `MIG-${String(migrations.length + 1).padStart(3, "0")}`,
      description: name.trim(),
      date: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      status: "Pending",
    };

    setMigrations([...migrations, newMigration]);
    setName("");
    setSql("");
    setShowForm(false);
  };

  return (
    <section className="migration-management">
      <h1>Migration Management</h1>
      <p>Monitor and manage your database migrations.</p>

      <div className="migration-cards">
        <div className="migration-card">
          <h3>Total Migrations</h3>
          <h2>{total}</h2>
        </div>

        <div className="migration-card">
          <h3>Successful</h3>
          <h2>{successful}</h2>
        </div>

        <div className="migration-card">
          <h3>Failed</h3>
          <h2>{failed}</h2>
        </div>

        <div className="migration-card">
          <h3>Pending</h3>
          <h2>{pending}</h2>
        </div>
      </div>

      <div className="migration-heading">
        <h2>Migration History</h2>

        <button onClick={() => setShowForm(!showForm)}>
          + Create Migration
        </button>
      </div>

      {showForm && (
        <form className="migration-form" onSubmit={createMigration}>
          <h3>Create New Migration</h3>

          <input
            type="text"
            placeholder="Migration Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <textarea
            placeholder="Write SQL Script..."
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            rows="5"
            required
          />

          <div className="migration-form-buttons">
            <button type="submit">Create</button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="migration-table">
        <table>
          <thead>
            <tr>
              <th>Migration ID</th>
              <th>Description</th>
              <th>Date</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {migrations.map((migration) => (
              <tr key={migration.id}>
                <td>{migration.id}</td>
                <td>{migration.description}</td>
                <td>{migration.date}</td>
                <td>{migration.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default MigrationManagement;
