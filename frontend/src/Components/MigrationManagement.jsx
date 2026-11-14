
import { useState, useEffect } from "react";
import "./MigrationManagement.css";

function MigrationManagement() {
  // Load migrations from Local Storage
  const [migrations, setMigrations] = useState(() => {
    try {
      const savedMigrations = localStorage.getItem(
        "shadowbase_migrations"
      );

      if (savedMigrations) {
        const parsedMigrations = JSON.parse(savedMigrations);

        if (Array.isArray(parsedMigrations)) {
          return parsedMigrations;
        }
      }
    } catch (error) {
      console.error("Error loading migrations:", error);
    }

    return [
      {
        id: "MIG-001",
        description: "Create Users Table",
        date: "12 Nov 2026",
        status: "Completed",
        sql: "CREATE TABLE users (id INT PRIMARY KEY, name VARCHAR(100));",
      },
      {
        id: "MIG-002",
        description: "Add Email Column",
        date: "13 Nov 2026",
        status: "Pending",
        sql: "ALTER TABLE users ADD email VARCHAR(100);",
      },
      {
        id: "MIG-003",
        description: "Update Database Schema",
        date: "13 Nov 2026",
        status: "Failed",
        sql: "ALTER TABLE students ADD age INT;",
      },
    ];
  });

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [sql, setSql] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Save migrations whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(
        "shadowbase_migrations",
        JSON.stringify(migrations)
      );
    } catch (error) {
      console.error("Error saving migrations:", error);
    }
  }, [migrations]);

  // Migration counts
  const totalMigrations = migrations.length;

  const successfulMigrations = migrations.filter(
    (m) => m.status === "Completed"
  ).length;

  const failedMigrations = migrations.filter(
    (m) => m.status === "Failed"
  ).length;

  const pendingMigrations = migrations.filter(
    (m) => m.status === "Pending"
  ).length;

  // Create new migration
  const createMigration = (e) => {
    e.preventDefault();

    if (!name.trim() || !sql.trim()) {
      alert("Please enter migration name and SQL script.");
      return;
    }

    const newMigration = {
      id: `MIG-${String(Date.now()).slice(-6)}`,
      description: name.trim(),
      date: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      status: "Pending",
      sql: sql.trim(),
    };

    setMigrations((prev) => [...prev, newMigration]);

    setName("");
    setSql("");
    setShowForm(false);
  };

  // View migration details
  const viewDetails = (migration) => {
    alert(
      `Migration Details\n\n` +
      `ID: ${migration.id}\n` +
      `Name: ${migration.description}\n` +
      `Date: ${migration.date}\n` +
      `Status: ${migration.status}\n\n` +
      `SQL Script:\n${migration.sql || "No SQL script available"}`
    );
  };

  // Search and status filter
  const filteredMigrations = migrations.filter((migration) => {
    const search = searchTerm.toLowerCase().trim();

    const matchesSearch =
      migration.id.toLowerCase().includes(search) ||
      migration.description.toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "All" ||
      migration.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="migration-management">
      <h1>Migration Management</h1>
      <p>Manage and monitor your database migrations.</p>

      {/* Migration Summary Cards */}
      <div className="migration-cards">
        <div className="migration-card">
          <h3>Total Migrations</h3>
          <h2>{totalMigrations}</h2>
        </div>

        <div className="migration-card">
          <h3>Successful</h3>
          <h2>{successfulMigrations}</h2>
        </div>

        <div className="migration-card">
          <h3>Failed</h3>
          <h2>{failedMigrations}</h2>
        </div>

        <div className="migration-card">
          <h3>Pending</h3>
          <h2>{pendingMigrations}</h2>
        </div>
      </div>

      {/* Migration Heading */}
      <div className="migration-heading">
        <h2>Migration History</h2>

        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? "Close Form" : "+ Create Migration"}
        </button>
      </div>

      {/* Create Migration Form */}
      {showForm && (
        <form
          className="migration-form"
          onSubmit={createMigration}
        >
          <h3>Create New Migration</h3>

          <input
            type="text"
            placeholder="Enter migration name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <textarea
            placeholder="Enter SQL script"
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            rows="5"
          />

          <div className="migration-form-buttons">
            <button type="submit">
              Save Migration
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setName("");
                setSql("");
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search */}
      <div className="migration-search">
        <input
          type="text"
          placeholder="Search by Migration ID or Name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Status Filter */}
      <div className="migration-filter">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Status</option>
          <option value="Completed">Completed</option>
          <option value="Pending">Pending</option>
          <option value="Failed">Failed</option>
        </select>
      </div>

      {/* Migration Table */}
      <div className="migration-table">
        <table>
          <thead>
            <tr>
              <th>Migration ID</th>
              <th>Migration Name</th>
              <th>Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredMigrations.length > 0 ? (
              filteredMigrations.map((migration) => (
                <tr key={migration.id}>
                  <td>{migration.id}</td>
                  <td>{migration.description}</td>
                  <td>{migration.date}</td>
                  <td>{migration.status}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => viewDetails(migration)}
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5">
                  No migrations found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default MigrationManagement;
