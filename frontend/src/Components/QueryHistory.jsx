import { useState } from "react";
import {
  ArrowUpRightIcon,
  DownloadIcon,
  HistoryIcon,
  SearchIcon,
  TrashIcon,
} from "./Icons";
import "./QueryHistory.css";

function QueryHistory({ history = [], onReuse, onClear, onDelete }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);

  const queriesPerPage = 5;

  const filteredHistory = history.filter((item) => {
    const matchesSearch = item.query
      ?.toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      item.status?.toLowerCase() === statusFilter;

    return matchesSearch && matchesStatus;
  });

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

  const totalPages = Math.ceil(sortedHistory.length / queriesPerPage);
  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));
  const startIndex = (safeCurrentPage - 1) * queriesPerPage;
  const currentQueries = sortedHistory.slice(
    startIndex,
    startIndex + queriesPerPage
  );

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
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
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

  const handleDeleteQuery = (queryId) => {
    onDelete?.(queryId);
  };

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
        <div className="history-title-group">
          <span className="history-heading-icon">
            <HistoryIcon size={16} />
          </span>
          <div>
            <h2>Query History</h2>
            <p>Search, filter, reuse, and export previous SQL validations.</p>
          </div>
        </div>

        <div className="history-header-actions">
          <button
            type="button"
            className="export-history-btn"
            onClick={handleExportCSV}
          >
            <DownloadIcon size={14} />
            Export CSV
          </button>

          <button
            type="button"
            className="clear-history-btn"
            onClick={handleClearHistory}
            disabled={history.length === 0}
          >
            <TrashIcon size={14} />
            Clear History
          </button>
        </div>
      </div>

      {/* Inline Summary Strip */}
      <div className="history-stats">
        <div className="history-stat-card">
          <span>Total Queries</span>
          <h3>{totalQueries}</h3>
        </div>

        <div className="history-stat-card">
          <span>Successful</span>
          <h3 className="text-success">{successfulQueries}</h3>
        </div>

        <div className="history-stat-card">
          <span>Failed</span>
          <h3 className="text-danger">{failedQueries}</h3>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="history-filters">
        <div className="history-search-box">
          <SearchIcon size={14} />
          <input
            type="text"
            className="history-search-input"
            placeholder="Filter by SQL statement..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="history-selects">
          <select
            className="history-filter-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter by status"
          >
            <option value="all">All Status</option>
            <option value="success">Success</option>
            <option value="error">Error</option>
          </select>

          <select
            className="history-filter-select"
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Sort query history"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="success">Successful First</option>
            <option value="error">Failed First</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="history-table-wrapper">
        <table className="history-table">
          <thead>
            <tr>
              <th>SQL Query</th>
              <th>Status</th>
              <th>Timestamp</th>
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
                      <span className="history-status-dot" />
                      {item.status}
                    </span>
                  </td>

                  <td className="history-date-cell">{item.date}</td>

                  <td>
                    <div className="history-action-buttons">
                      <button
                        type="button"
                        className="reuse-query-btn"
                        onClick={() => onReuse?.(item.query)}
                      >
                        Reuse
                        <ArrowUpRightIcon size={12} />
                      </button>

                      <button
                        type="button"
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
                    ? "No query history available yet. Run a query in the SQL Editor above."
                    : "No matching queries found for the current filters."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination & Footer */}
      <div className="history-footer-row">
        <div className="history-footer">
          Showing {sortedHistory.length > 0 ? startIndex + 1 : 0}–
          {Math.min(startIndex + queriesPerPage, sortedHistory.length)} of{" "}
          {sortedHistory.length} queries
        </div>

        {totalPages > 1 && (
          <div className="history-pagination">
            <button
              type="button"
              onClick={() =>
                setCurrentPage((page) => Math.max(page - 1, 1))
              }
              disabled={safeCurrentPage === 1}
            >
              Previous
            </button>

            <span>
              Page {safeCurrentPage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() =>
                setCurrentPage((page) => Math.min(page + 1, totalPages))
              }
              disabled={safeCurrentPage === totalPages}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default QueryHistory;
