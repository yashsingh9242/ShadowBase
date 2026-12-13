
import React, { useState } from "react";

function QueryHistory({
  history = [],
  loading = false,
  error = "",
  connectionId,
  onReuse,
  onRefresh,
  onClear,
  onDelete,
}) {
  const [actionError, setActionError] = useState("");

  const handleDelete = async (id) => {
    if (!onDelete) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this query?"
    );

    if (!confirmed) return;

    try {
      setActionError("");
      await onDelete(id);
    } catch (err) {
      setActionError(
        err.message || "Failed to delete query."
      );
    }
  };

  const handleClear = async () => {
    if (!connectionId) {
      setActionError(
        "Select a connection before clearing history."
      );
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to clear query history for this connection?"
    );

    if (!confirmed) return;

    try {
      setActionError("");
      await onClear?.();
    } catch (err) {
      setActionError(
        err.message || "Failed to clear query history."
      );
    }
  };

  return (
    <div className="query-history">
      <h2>Query History</h2>

      {(error || actionError) && (
        <p role="alert" style={{ color: "red" }}>
          {actionError || error}
        </p>
      )}

      <div className="query-history-actions">
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading || !onRefresh}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>

        <button
          type="button"
          onClick={handleClear}
          disabled={
            !connectionId ||
            history.length === 0 ||
            !onClear
          }
        >
          Clear History
        </button>
      </div>

      {loading ? (
        <p>Loading query history...</p>
      ) : history.length === 0 ? (
        <p>No query history found.</p>
      ) : (
        history.map((item) => (
          <div
            className="query-history-item"
            key={item.id}
          >
            <h4>
              {item.queryText || item.query || "Untitled query"}
            </h4>

            <p>Status: {item.status}</p>

            <p>Rows: {item.rowCount ?? 0}</p>

            <p>Updates: {item.updateCount ?? 0}</p>

            <p>
              Execution: {item.executionTimeMs ?? 0} ms
            </p>

            <p>
              Executed at:{" "}
              {item.executedAt
                ? new Date(item.executedAt).toLocaleString()
                : "N/A"}
            </p>

            {item.errorMessage && (
              <p role="alert" style={{ color: "red" }}>
                {item.errorMessage}
              </p>
            )}

            {item.message && <p>{item.message}</p>}

            <div className="query-history-item-actions">
              <button
                type="button"
                onClick={() => onReuse?.(item.queryText || item.query)}
                disabled={!(item.queryText || item.query) || !onReuse}
              >
                Reuse Query
              </button>

              <button
                type="button"
                onClick={() => handleDelete(item.id)}
                disabled={!onDelete}
              >
                Delete
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default QueryHistory;
