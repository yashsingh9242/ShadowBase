
import { useEffect, useState } from "react";
import "./QueryHistory.css";

function QueryHistory({ history = [], onReuse, onClear, onDelete }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);

  const queriesPerPage = 5;

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, sortOrder]);

  // Search and filter
  const filteredHistory = history.filter((item) => {
    const matchesSearch = item.query
      ?.toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      item.status?.toLowerCase() === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Sorting
  const sortedHistory = [...filteredHistory].sort((a, b) => {
    if (sortOrder === "newest") {
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    }

    if (sortOrder === "oldest") {
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    }

    if (sortOrder === "success") {
      return a.status === "success" ? -1 : 1;
    }

    if (sortOrder === "error") {
      return a.status === "error" ? -1 : 1;
    }

    return 0;
  });

  // Pagination
  const totalPages = Math.ceil(
    sortedHistory.length / queriesPerPage
  );

  const startIndex = (currentPage - 1) * queriesPerPage;

  const currentQueries = sortedHistory.slice(
    startIndex,
    startIndex + queriesPerPage
  );

  // Correct page after deletion or filtering
  useEffect(() => {
    const lastPage = Math.max(totalPages, 1);

    if (currentPage > lastPage) {
      setCurrentPage(lastPage);
    }
  }, [currentPage, totalPages]);

  // Export CSV
  const handleExportCSV = () => {
    if (sortedHistory.length === 0) {
      alert("No query history available to export.");
      return;
    }

    const headers = ["Query", "Status", "Date"];

    const rows = sortedHistory.map((item) => [
      item.query,
      item.status,
      item.date,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row
          .map(
            (value) =>
              `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "shadowbase-query-history.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  // Clear all history with confirmation
  const handleClearHistory = () => {
    if (history.length === 0) {
      alert("No query history to clear.");
      return;
    }

    const confirmClear = window.confirm(
      "Are you sure you want to clear all query history? This action cannot be undone."
    );

    if (!confirmClear) return;

    onClear?.();
    setCurrentPage(1);
  };

  // Delete individual query
  const handleDeleteQuery = (queryId) => {
    onDelete?.(queryId);
  };

  // Statistics
  const totalQueries = history.length;

  const successfulQueries = history.filter(
    (item) => item.status?.toLowerCase() === "success"
  ).length;

  const failedQueries = history.filter(
    (item) => item.status?.toLowerCase() === "error"
  ).length;

  return (
    <section className="query-history-section">

      {/* Header */}
      <div className="history-header">
        <div>
          <h2>Query History</h2>
          <p>View, search and manage your previous SQL queries.</p>
        </div>

        <div className="history-header-actions">
          <button
            className="export-history-btn"
            onClick={handleExportCSV}
          >
            Export CSV
          </button>

          <button
            className="clear-history-btn"
            onClick={handleClearHistory}
          >
            Clear History
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="history-stats">
        <div className="history-stat-card">
          <span>Total Queries</span>
          <h3>{totalQueries}</h3>
        </div>

        <div className="history-stat-card">
          <span>Successful</span>
          <h3>{successfulQueries}</h3>
        </div>

        <div className="history-stat-card">
          <span>Failed</span>
          <h3>{failedQueries}</h3>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="history-filters">
        <input
          type="text"
          className="history-search-input"
          placeholder="Search SQL queries..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <select
          className="history-filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Status</option>
          <option value="success">Success</option>
          <option value="error">Error</option>
        </select>

        <select
          className="history-filter-select"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="success">Successful First</option>
          <option value="error">Failed First</option>
        </select>
      </div>

      {/* Query Table */}
      <div className="history-table-wrapper">
        <table className="history-table">
          <thead>
            <tr>
              <th>SQL Query</th>
              <th>Status</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {currentQueries.length > 0 ? (
              currentQueries.map((item) => (
                <tr key={item.id}>
                  <td className="history-query-cell">
                    <code>{item.query}</code>
                  </td>

                  <td>
                    <span
                      className={`history-status ${
                        item.status?.toLowerCase() === "success"
                          ? "success"
                          : "error"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td className="history-date-cell">
                    {item.date}
                  </td>

                  <td>
                    <div className="history-action-buttons">
                      <button
                        className="reuse-query-btn"
                        onClick={() => onReuse?.(item.query)}
                      >
                        Reuse
                      </button>

                      <button
                        className="delete-query-btn"
                        onClick={() => handleDeleteQuery(item.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4" className="history-empty">
                  {history.length === 0
                    ? "No query history available yet."
                    : "No matching queries found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="history-pagination">
          <button
            onClick={() =>
              setCurrentPage((page) => Math.max(page - 1, 1))
            }
            disabled={currentPage === 1}
          >
            ← Previous
          </button>

          <span>
            Page {currentPage} of {totalPages}
          </span>

          <button
            onClick={() =>
              setCurrentPage((page) =>
                Math.min(page + 1, totalPages)
              )
            }
            disabled={currentPage === totalPages}
          >
            Next →
          </button>
        </div>
      )}

      {/* Footer */}
      <div className="history-footer">
        Showing {sortedHistory.length > 0 ? startIndex + 1 : 0}
        {" - "}
        {Math.min(startIndex + queriesPerPage, sortedHistory.length)}
        {" of "}
        {sortedHistory.length} queries
      </div>

    </section>
  );
}

export default QueryHistory;
