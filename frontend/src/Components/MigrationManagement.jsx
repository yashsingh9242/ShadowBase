import { useEffect, useState } from "react";
import MigrationConsole from "./MigrationConsole";
import {
  ArrowUpRightIcon,
  CloseIcon,
  FileSqlIcon,
  GitBranchIcon,
  PlusIcon,
  SearchIcon,
} from "./Icons";
import "./MigrationManagement.css";

function MigrationManagement({ consoleLogs = [] }) {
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

    return [];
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

  useEffect(() => {
    if (!selectedMigration) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedMigration(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selectedMigration]);

  const totalMigrations = migrations.length;

  const successfulMigrations = migrations.filter(
    (m) => m.status === "Completed"
  ).length;

  const failedMigrations = migrations.filter(
    (m) => m.status === "Failed"
  ).length;

  const pendingMigrations = migrations.filter(
    (m) => m.status === "Pending" || m.status === "Draft"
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
      status: "Draft",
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
      statusFilter === "All" || migration.status === statusFilter;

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
    <section className="migration-management">
      <div className="migration-top-header">
        <div className="migration-title-group">
          <span className="migration-heading-icon">
            <GitBranchIcon size={16} />
          </span>
          <div>
            <h2>Migration Management</h2>
            <p>
              Organize schema migration drafts, inspect SQL scripts, and monitor console output.
            </p>
          </div>
        </div>

        <div className="migration-header-actions">
          <div className="migration-live-status">
            <span className="migration-live-dot" />
            Local Workspace
          </div>

          <button
            className="create-migration-btn"
            type="button"
            onClick={() => {
              setShowForm((open) => !open);
              setFormError("");
            }}
          >
            {showForm ? (
              <>
                <CloseIcon size={14} />
                Close Form
              </>
            ) : (
              <>
                <PlusIcon size={14} />
                Create Migration
              </>
            )}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="migration-cards">
        <div className="migration-card total-migrations">
          <span>Total Migrations</span>
          <strong>{totalMigrations}</strong>
        </div>

        <div className="migration-card successful-migrations">
          <span>Completed</span>
          <strong>{successfulMigrations}</strong>
        </div>

        <div className="migration-card failed-migrations">
          <span>Failed</span>
          <strong>{failedMigrations}</strong>
        </div>

        <div className="migration-card pending-migrations">
          <span>Draft / Pending</span>
          <strong>{pendingMigrations}</strong>
        </div>
      </div>

      {/* Create Migration Form */}
      {showForm && (
        <form className="migration-form" onSubmit={createMigration}>
          <div className="migration-form-heading">
            <div>
              <h3>New Migration Draft</h3>
              <p>Draft a schema change script to track locally.</p>
            </div>
          </div>

          <div className="migration-form-field">
            <label htmlFor="migration-name">Migration Name</label>
            <input
              id="migration-name"
              type="text"
              placeholder="e.g. Add users email index"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="migration-form-field">
            <label htmlFor="migration-sql">SQL Script</label>
            <textarea
              id="migration-sql"
              placeholder="CREATE INDEX CONCURRENTLY idx_users_email ON users (email);"
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              rows={5}
            />
          </div>

          {formError && (
            <div className="migration-form-error" role="alert">
              {formError}
            </div>
          )}

          <div className="migration-form-buttons">
            <button
              type="button"
              className="cancel-migration-btn"
              onClick={closeForm}
            >
              Cancel
            </button>
            <button type="submit" className="save-migration-btn">
              Save Migration
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Toolbar */}
      <div className="migration-toolbar">
        <div className="migration-search">
          <SearchIcon size={14} />
          <input
            type="text"
            placeholder="Search by migration ID or name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          {searchTerm && (
            <button
              type="button"
              className="search-clear-btn"
              aria-label="Clear search"
              onClick={() => setSearchTerm("")}
            >
              <CloseIcon size={13} />
            </button>
          )}
        </div>

        <div className="migration-toolbar-right">
          <span className="migration-record-count">
            {filteredMigrations.length} of {totalMigrations}
          </span>

          <select
            className="migration-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter migrations by status"
          >
            <option value="All">All Status</option>
            <option value="Completed">Completed</option>
            <option value="Draft">Draft</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
          </select>
        </div>
      </div>

      {/* Migrations Table */}
      <div className="migration-table">
        <table>
          <thead>
            <tr>
              <th>Migration ID</th>
              <th>Name</th>
              <th>Created</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredMigrations.length > 0 ? (
              filteredMigrations.map((migration) => (
                <tr key={migration.id}>
                  <td>
                    <span className="migration-id">{migration.id}</span>
                  </td>

                  <td>
                    <div className="migration-name-cell">
                      <FileSqlIcon size={14} />
                      <span>{migration.description}</span>
                    </div>
                  </td>

                  <td className="migration-date-cell">{migration.date}</td>

                  <td>
                    <span
                      className={`migration-status ${getStatusClass(
                        migration.status
                      )}`}
                    >
                      <span className="status-indicator" />
                      {migration.status}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="view-migration-btn"
                      onClick={() => setSelectedMigration(migration)}
                    >
                      Details
                      <ArrowUpRightIcon size={12} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="migration-empty">
                  <strong>No migrations found</strong>
                  <p>
                    {totalMigrations === 0
                      ? "Create your first migration draft to track schema changes."
                      : "Try adjusting your search or status filter."}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Migration Details Modal */}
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
                <span className="modal-eyebrow">Migration Record</span>
                <h2 id="migration-modal-title">
                  {selectedMigration.description}
                </h2>
              </div>

              <button
                type="button"
                className="modal-close-btn"
                aria-label="Close details"
                onClick={() => setSelectedMigration(null)}
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <div className="migration-detail-grid">
              <div className="migration-detail-item">
                <span>Migration ID</span>
                <strong className="mono">{selectedMigration.id}</strong>
              </div>

              <div className="migration-detail-item">
                <span>Date Created</span>
                <strong>{selectedMigration.date}</strong>
              </div>

              <div className="migration-detail-item">
                <span>Status</span>
                <div>
                  <span
                    className={`migration-status ${getStatusClass(
                      selectedMigration.status
                    )}`}
                  >
                    <span className="status-indicator" />
                    {selectedMigration.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="migration-sql-section">
              <div className="migration-sql-heading">
                <span>SQL Script</span>
                <span className="sql-lang-tag">PostgreSQL</span>
              </div>

              <pre>
                <code>
                  {selectedMigration.sql || "No SQL script available."}
                </code>
              </pre>
            </div>

            <div className="migration-modal-footer">
              <button
                type="button"
                className="modal-done-btn"
                onClick={() => setSelectedMigration(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <MigrationConsole logs={consoleLogs} />
    </section>
  );
}

export default MigrationManagement;
