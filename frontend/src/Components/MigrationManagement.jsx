
import { useState, useEffect } from "react";
import "./MigrationManagement.css";

function MigrationManagement() {
  const [migrations, setMigrations] = useState(() => {
    try {
      const saved = localStorage.getItem("shadowbase_migrations");

      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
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
  const [selectedMigration, setSelectedMigration] = useState(null);
  const [formError, setFormError] = useState("");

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

  const createMigration = (e) => {
    e.preventDefault();

    if (!name.trim() || !sql.trim()) {
      setFormError("Please enter both migration name and SQL script.");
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
    setFormError("");
    setShowForm(false);
  };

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

  const getStatusClass = (status) =>
    String(status || "Pending").toLowerCase();

  const closeForm = () => {
    setShowForm(false);
    setName("");
    setSql("");
    setFormError("");
  };

  return (
    <div className="migration-management">
      {/* Header */}
      <div className="migration-top-header">
        <div>
          <span className="migration-eyebrow">
            DATABASE OPERATIONS
          </span>
          <h2>Migration Overview</h2>
          <p>
            Monitor, organize and manage your database schema changes.
          </p>
        </div>

        <div className="migration-live-status">
          <span className="migration-live-dot"></span>
          Local Workspace
        </div>
      </div>

      {/* Statistics */}
      <div className="migration-cards">
        <div className="migration-card total-migrations">
          <div className="migration-stat-top">
            <span className="migration-stat-icon">▦</span>
            <span className="migration-stat-label">ALL RECORDS</span>
          </div>
          <h3>Total Migrations</h3>
          <h2>{totalMigrations}</h2>
          <p>All migration records</p>
        </div>

        <div className="migration-card successful-migrations">
          <div className="migration-stat-top">
            <span className="migration-stat-icon">✓</span>
            <span className="migration-stat-label">SUCCESS RATE</span>
          </div>
          <h3>Successful</h3>
          <h2>{successfulMigrations}</h2>
          <p>Completed migrations</p>
        </div>

        <div className="migration-card failed-migrations">
          <div className="migration-stat-top">
            <span className="migration-stat-icon">!</span>
            <span className="migration-stat-label">ATTENTION</span>
          </div>
          <h3>Failed</h3>
          <h2>{failedMigrations}</h2>
          <p>Failed migration records</p>
        </div>

        <div className="migration-card pending-migrations">
          <div className="migration-stat-top">
            <span className="migration-stat-icon">◷</span>
            <span className="migration-stat-label">IN QUEUE</span>
          </div>
          <h3>Pending</h3>
          <h2>{pendingMigrations}</h2>
          <p>Waiting for execution</p>
        </div>
      </div>

      {/* Migration History */}
      <div className="migration-heading">
        <div>
          <span className="migration-eyebrow">ACTIVITY CENTER</span>
          <h2>Migration History</h2>
          <p>View and manage all your migration records.</p>
        </div>

        <button
          className="create-migration-btn"
          type="button"
          onClick={() => {
            setShowForm(!showForm);
            setFormError("");
          }}
        >
          {showForm ? "✕ Close Form" : "+ Create Migration"}
        </button>
      </div>

      {/* Create Form */}
      {showForm && (
        <form className="migration-form" onSubmit={createMigration}>
          <div className="migration-form-heading">
            <div>
              <span className="migration-eyebrow">
                NEW DATABASE CHANGE
              </span>
              <h3>Create New Migration</h3>
            </div>
            <span className="form-icon">✦</span>
          </div>

          <label htmlFor="migration-name">Migration Name</label>
          <input
            id="migration-name"
            type="text"
            placeholder="e.g. Add Users Table"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <label htmlFor="migration-sql">SQL Script</label>
          <textarea
            id="migration-sql"
            placeholder="Write your SQL migration script here..."
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            rows={6}
          />

          {formError && (
            <div className="migration-form-error">
              {formError}
            </div>
          )}

          <div className="migration-form-buttons">
            <button type="submit" className="save-migration-btn">
              Save Migration
            </button>

            <button
              type="button"
              className="cancel-migration-btn"
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search and Filter */}
      <div className="migration-toolbar">
        <div className="migration-search">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search by migration ID or name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          {searchTerm && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchTerm("")}
            >
              ×
            </button>
          )}
        </div>

        <select
          className="migration-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter migrations by status"
        >
          <option value="All">All Status</option>
          <option value="Completed">Completed</option>
          <option value="Pending">Pending</option>
          <option value="Failed">Failed</option>
        </select>
      </div>

      {/* Table Information */}
      <div className="migration-table-info">
        <div>
          <h3>All Migrations</h3>
          <p>
            Showing {filteredMigrations.length} of {totalMigrations} records
          </p>
        </div>

        <span className="migration-record-count">
          {filteredMigrations.length} RECORDS
        </span>
      </div>

      {/* Migration Table */}
      <div className="migration-table">
        <table>
          <thead>
            <tr>
              <th>Migration ID</th>
              <th>Migration Name</th>
              <th>Date Created</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredMigrations.length > 0 ? (
              filteredMigrations.map((migration) => (
                <tr key={migration.id}>
                  <td>
                    <span className="migration-id">
                      {migration.id}
                    </span>
                  </td>

                  <td>
                    <div className="migration-name-cell">
                      <span className="migration-row-icon">▤</span>
                      <span>{migration.description}</span>
                    </div>
                  </td>

                  <td>{migration.date}</td>

                  <td>
                    <span
                      className={`migration-status ${getStatusClass(
                        migration.status
                      )}`}
                    >
                      <span className="status-indicator"></span>
                      {migration.status}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="view-migration-btn"
                      onClick={() => setSelectedMigration(migration)}
                    >
                      View Details <span>↗</span>
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="migration-empty">
                  <span className="empty-icon">⌕</span>
                  <strong>No migrations found</strong>
                  <p>Try changing your search or status filter.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Details Modal */}
      {selectedMigration && (
        <div
          className="migration-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedMigration(null);
            }
          }}
        >
          <div
            className="migration-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="migration-modal-title"
          >
            <div className="migration-modal-header">
              <div>
                <span className="migration-eyebrow">
                  MIGRATION DETAILS
                </span>
                <h2 id="migration-modal-title">
                  Migration Information
                </h2>
              </div>

              <button
                type="button"
                className="modal-close-btn"
                aria-label="Close details"
                onClick={() => setSelectedMigration(null)}
              >
                ×
              </button>
            </div>

            <div className="migration-detail-grid">
              <div className="migration-detail-item">
                <span>Migration ID</span>
                <strong>{selectedMigration.id}</strong>
              </div>

              <div className="migration-detail-item">
                <span>Date Created</span>
                <strong>{selectedMigration.date}</strong>
              </div>

              <div className="migration-detail-item full-detail">
                <span>Migration Name</span>
                <strong>{selectedMigration.description}</strong>
              </div>

              <div className="migration-detail-item full-detail">
                <span>Status</span>
                <strong>
                  <span
                    className={`migration-status ${getStatusClass(
                      selectedMigration.status
                    )}`}
                  >
                    <span className="status-indicator"></span>
                    {selectedMigration.status}
                  </span>
                </strong>
              </div>
            </div>

            <div className="migration-sql-section">
              <div className="migration-sql-heading">
                <h3>SQL Script</h3>
                <span>SQL</span>
              </div>

              <pre>
                {selectedMigration.sql || "No SQL script available."}
              </pre>
            </div>

            <button
              type="button"
              className="modal-done-btn"
              onClick={() => setSelectedMigration(null)}
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default MigrationManagement;
