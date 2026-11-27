
import { useEffect, useState, useRef, useCallback } from "react";
import Editor from "@monaco-editor/react";
import { format } from "sql-formatter";
import "./SQLEditor.css";

const STORAGE_KEY = "shadowbase_saved_queries";

const SQL_KEYWORDS = [
  "SELECT", "INSERT", "UPDATE", "DELETE",
  "CREATE", "ALTER", "DROP", "TRUNCATE",
  "FROM", "WHERE", "JOIN", "INNER",
  "LEFT", "RIGHT", "GROUP", "ORDER",
  "BY", "HAVING", "LIMIT", "OFFSET",
  "SET", "VALUES", "INTO", "TABLE", "INDEX",
];

function SQLEditor({ onQueryExecuted, selectedQuery, editorFontSize = 14, editorAutoSave = true }) {
  const [query, setQuery] = useState("SELECT * FROM students;");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle");
  const [isRunning, setIsRunning] = useState(false);
  const [copyStatus, setCopyStatus] = useState(false);
  const [editorLayout, setEditorLayout] = useState("standard");

  const [savedQueries, setSavedQueries] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [selectedSavedQuery, setSelectedSavedQuery] = useState("");
  const runQueryRef = useRef(null);

  const queryStats = {
    lines: query ? query.split("\n").length : 0,
    characters: query.length,
    keywords: [
      ...query.matchAll(/\b[A-Z]+\b/gi),
    ].filter((match) =>
      SQL_KEYWORDS.includes(match[0].toUpperCase())
    ).length,
    size: (new Blob([query]).size / 1024).toFixed(2),
  };

  useEffect(() => {
    if (!editorAutoSave) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedQueries));
    } catch (storageError) {
      console.error("Unable to save queries:", storageError);
    }
  }, [savedQueries, editorAutoSave]);

  useEffect(() => {
    if (selectedQuery) {
      setQuery(selectedQuery.query);
      setResult("Previous query loaded successfully. Ready to validate.");
      setError("");
      setStatus("idle");
      setCopyStatus(false);
    }
  }, [selectedQuery]);

  const handleFormatQuery = () => {
    if (!query.trim()) {
      setError("Please enter a SQL query before formatting.");
      setResult("");
      return;
    }

    try {
      const formattedQuery = format(query, {
        language: "postgresql",
        tabWidth: 2,
        keywordCase: "upper",
      });

      setQuery(formattedQuery);
      setResult("SQL query formatted successfully using PostgreSQL dialect.");
      setError("");
      setStatus("idle");
      setCopyStatus(false);
    } catch (formatError) {
      setError(`SQL formatting failed: ${formatError.message}`);
      setResult("");
      setStatus("error");
    }
  };

  const handleCopyQuery = async () => {
    if (!query.trim()) {
      setError("Please enter a SQL query before copying.");
      setResult("");
      setCopyStatus(false);
      return;
    }

    try {
      await navigator.clipboard.writeText(query);
      setCopyStatus(true);
      setError("");
      setResult("SQL query copied successfully to clipboard!");
    } catch {
      setCopyStatus(false);
      setError("Unable to copy query. Please check clipboard permissions.");
      setResult("");
    }
  };

  const handleExportSavedQueries = () => {
    if (savedQueries.length === 0) {
      setError("There are no saved SQL scripts to export yet.");
      setResult("");
      return;
    }

    try {
      const exportPayload = savedQueries.map((item) =>
        `-- ${item.name}\n-- Saved: ${item.date || "Unknown date"}\n${item.query}`
      ).join("\n\n");

      const blob = new Blob([exportPayload], {
        type: "text/sql;charset=utf-8",
      });
      const downloadUrl = URL.createObjectURL(blob);
      const downloadLink = document.createElement("a");
      downloadLink.href = downloadUrl;
      downloadLink.download = "shadowbase-saved-scripts.sql";
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);

      setError("");
      setResult(`${savedQueries.length} saved SQL script(s) exported successfully.`);
    } catch {
      setError("Unable to export saved SQL scripts. Please try again.");
      setResult("");
    }
  };

  const handleDownloadSQL = () => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setError("Please enter a SQL query before downloading.");
      setResult("");
      return;
    }

    try {
      const blob = new Blob([trimmedQuery], {
        type: "text/sql;charset=utf-8",
      });

      const downloadUrl = URL.createObjectURL(blob);
      const downloadLink = document.createElement("a");

      downloadLink.href = downloadUrl;
      downloadLink.download = "shadowbase-query.sql";

      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);

      setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);
      }, 1000);

      setError("");
      setResult("SQL file downloaded successfully!");
    } catch {
      setError("Unable to download SQL file. Please try again.");
      setResult("");
    }
  };

  // Update Results, Error Details and Dashboard history
  const finishQuery = (queryText, queryStatus, message) => {
    setStatus(queryStatus);

    if (queryStatus === "success") {
      setResult(message);
      setError("");
    } else {
      setError(message);
      setResult("");
    }

    if (queryText.trim()) {
      onQueryExecuted?.(
        queryText.trim(),
        queryStatus,
        message
      );
    }
  };

  const validateQuery = (trimmedQuery) => {
    if (!trimmedQuery) {
      finishQuery("", "error", "Please enter a SQL query.");
      return;
    }

    const sqlPattern =
      /^(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|TRUNCATE)\b/i;

    if (!sqlPattern.test(trimmedQuery)) {
      finishQuery(
        trimmedQuery,
        "error",
        "Invalid SQL query. Please check your statement."
      );
      return;
    }

    const openBrackets = (trimmedQuery.match(/\(/g) || []).length;
    const closeBrackets = (trimmedQuery.match(/\)/g) || []).length;

    if (openBrackets !== closeBrackets) {
      finishQuery(
        trimmedQuery,
        "error",
        "Parentheses do not match. Please check the opening and closing brackets."
      );
      return;
    }

    const incompletePatterns = [
      /^SELECT\s+(?:\*|[\w,\s.]+)\s+FROM\s*;?$/i,
      /^INSERT\s+INTO\s+\w*\s*;?$/i,
      /^UPDATE\s+\w+\s+SET\s*;?$/i,
      /^DELETE\s+FROM\s*;?$/i,
      /^CREATE\s+TABLE\s+\w*\s*;?$/i,
    ];

    if (incompletePatterns.some((pattern) => pattern.test(trimmedQuery))) {
      finishQuery(
        trimmedQuery,
        "error",
        "SQL query appears incomplete. Please complete the statement before running validation."
      );
      return;
    }

    finishQuery(
      trimmedQuery,
      "success",
      "Basic SQL validation passed! Actual database execution is not connected yet."
    );
  };

  const runQuery = useCallback(async () => {
    if (isRunning) return;

    setIsRunning(true);
    setStatus("running");
    setResult("");
    setError("");

    const trimmedQuery = query.trim();

    await new Promise((resolve) => setTimeout(resolve, 500));

    validateQuery(trimmedQuery);
    setIsRunning(false);
  }, [query, isRunning, onQueryExecuted]);

  useEffect(() => {
    runQueryRef.current = runQuery;
  }, [runQuery]);

  const handleSaveQuery = () => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      alert("Please enter a query before saving.");
      return;
    }

    const queryName = window.prompt("Enter a name for your SQL query:");

    if (!queryName || !queryName.trim()) return;

    const newSavedQuery = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: queryName.trim(),
      query: trimmedQuery,
      date: new Date().toLocaleString(),
    };

    setSavedQueries((previous) => [
      newSavedQuery,
      ...previous,
    ]);

    setSelectedSavedQuery(newSavedQuery.id);
    alert("Query saved successfully!");
  };

  const handleLoadSavedQuery = (event) => {
    const queryId = event.target.value;
    setSelectedSavedQuery(queryId);

    const foundQuery = savedQueries.find(
      (item) => item.id === queryId
    );

    if (foundQuery) {
      setQuery(foundQuery.query);
      setResult("Saved query loaded successfully. Ready to validate.");
      setError("");
      setStatus("idle");
      setCopyStatus(false);
    }
  };

  const handleDeleteSavedQuery = () => {
    if (!selectedSavedQuery) {
      alert("Please select a saved query first.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this saved query?"
    );

    if (!confirmed) return;

    setSavedQueries((previous) =>
      previous.filter((item) => item.id !== selectedSavedQuery)
    );

    setSelectedSavedQuery("");
  };

  const clearQuery = () => {
    if (isRunning) return;

    setQuery("");
    setResult("");
    setError("");
    setStatus("idle");
    setCopyStatus(false);
    setSelectedSavedQuery("");
  };

  return (
    <section className="sql-editor">
      <div className="editor-header">
        <div className="editor-heading">
          <div className="editor-icon">⌘</div>
          <div>
            <h2>SQL Editor</h2>
            <p>Write, save, format, export and validate your SQL scripts.</p>
          </div>
        </div>

        <span className="editor-language">
          <span className="language-dot"></span>
          PostgreSQL
        </span>
      </div>

      <div className="editor-toolbar">
        <div className="editor-file">
          <span>▤</span>
          <span>query.sql</span>
        </div>

        <div className="editor-toolbar-actions">
          <span className="editor-mode">
            PostgreSQL Mode · Ctrl + Enter to Validate
          </span>
          <button
            type="button"
            className="editor-layout-toggle"
            onClick={() => setEditorLayout((current) =>
              current === "standard" ? "expanded" : "standard"
            )}
            aria-pressed={editorLayout === "expanded"}
          >
            {editorLayout === "expanded" ? "↙ Compact view" : "↗ Expand editor"}
          </button>
        </div>
      </div>

      {/* Monaco Editor */}
      <div className={`editor-container ${editorLayout === "expanded" ? "editor-container-expanded" : ""}`}>
        <Editor
          height={editorLayout === "expanded" ? "520px" : "320px"}
          defaultLanguage="sql"
          theme="vs-dark"
          value={query}
          onChange={(value) => {
            setQuery(value || "");
            setCopyStatus(false);
          }}
          onMount={(editor, monaco) => {
            editor.addCommand(
              monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
              () => {
                runQueryRef.current?.();
              }
            );
          }}
          options={{
            minimap: { enabled: false },
            fontSize: Number(editorFontSize) || 14,
            automaticLayout: true,
            wordWrap: "on",
            scrollBeyondLastLine: false,
            padding: { top: 18, bottom: 18 },
            lineNumbers: "on",
            renderLineHighlight: "all",
            roundedSelection: true,
            cursorBlinking: "smooth",
            smoothScrolling: true,
            tabSize: 2,
          }}
        />
      </div>

      {/* Query Statistics */}
      <div className="query-statistics">
        <div className="statistics-heading">
          <div>
            <h3>Query Statistics</h3>
            <p>Live analysis of your SQL query</p>
          </div>

          <span className="statistics-live">
            <span></span> LIVE
          </span>
        </div>

        <div className="statistics-grid">
          <div className="query-stat-card query-stat-purple">
            <div className="query-stat-icon">☷</div>
            <div>
              <span>Total Lines</span>
              <h3>{queryStats.lines}</h3>
            </div>
          </div>

          <div className="query-stat-card query-stat-blue">
            <div className="query-stat-icon">Aa</div>
            <div>
              <span>Characters</span>
              <h3>{queryStats.characters}</h3>
            </div>
          </div>

          <div className="query-stat-card query-stat-cyan">
            <div className="query-stat-icon">⌘</div>
            <div>
              <span>SQL Keywords</span>
              <h3>{queryStats.keywords}</h3>
            </div>
          </div>

          <div className="query-stat-card query-stat-green">
            <div className="query-stat-icon">KB</div>
            <div>
              <span>Query Size</span>
              <h3>{queryStats.size} KB</h3>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Queries */}
      <div className="saved-query-section">
        <div className="saved-query-info">
          <div>
            <strong>Saved Queries</strong>
            <small>{savedQueries.length} queries saved</small>
          </div>
        </div>

        <div className="saved-query-controls">
          <select
            value={selectedSavedQuery}
            onChange={handleLoadSavedQuery}
            className="saved-query-select"
          >
            <option value="">Select a saved query</option>

            {savedQueries.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>

          <button
            className="save-query-btn"
            onClick={handleSaveQuery}
            disabled={isRunning}
          >
            + Save Query
          </button>

          <button
            className="export-saved-query-btn"
            type="button"
            onClick={handleExportSavedQueries}
            disabled={savedQueries.length === 0 || isRunning}
          >
            ⤓ Export All
          </button>

          <button
            className="delete-saved-query-btn"
            onClick={handleDeleteSavedQuery}
            disabled={!selectedSavedQuery || isRunning}
          >
            Delete
          </button>
        </div>
      </div>

      {/* SQL Actions */}
      <div className="sql-action-area">
        <div className="sql-editor-hint">
          <span className="hint-dot"></span>

          {isRunning
            ? "Validating your query..."
            : status === "success"
            ? "Query validation successful"
            : status === "error"
            ? "Query validation failed"
            : "Ready to validate your query"}
        </div>

        <div className="sql-buttons">
          <button
            className="clear-btn"
            onClick={clearQuery}
            disabled={isRunning}
          >
            <span>↻</span> Clear
          </button>

          <button
            className="format-query-btn"
            onClick={handleFormatQuery}
            disabled={isRunning}
          >
            ✨ Format SQL
          </button>

          <button
            className="copy-query-btn"
            onClick={handleCopyQuery}
            disabled={isRunning}
          >
            {copyStatus ? "✓ Copied!" : "📋 Copy SQL"}
          </button>

          <button
            className="download-query-btn"
            onClick={handleDownloadSQL}
            disabled={isRunning}
          >
            ⬇ Download SQL
          </button>

          <button
            className="run-btn"
            onClick={() => runQueryRef.current?.()}
            disabled={isRunning}
          >
            {isRunning ? (
              <>
                <span className="run-spinner"></span>
                Running...
              </>
            ) : (
              <>
                <span>▶</span> Run Query
              </>
            )}
          </button>
        </div>
      </div>

      {/* Results Section */}
      <div className="sql-output results-panel">
        <div className="output-heading">
          <div className="output-title">
            <span className="output-icon result-icon">✓</span>
            <h3>Results</h3>
          </div>

          <span className="output-status success">
            {isRunning
              ? "Running"
              : status === "success"
              ? "Success"
              : "Waiting"}
          </span>
        </div>

        <p>
          {isRunning
            ? "Please wait while your query is being validated..."
            : result ||
              "Successful query results will appear here after validation."}
        </p>
      </div>

      {/* Improved Error Details */}
      <div className="sql-output error-panel">
        <div className="output-heading">
          <div className="output-title">
            <span className="output-icon error-icon">!</span>
            <h3>Error Details</h3>
          </div>

          <span className={`output-status ${error ? "error" : "success"}`}>
            {isRunning ? "Checking" : error ? "Error" : "No Errors"}
          </span>
        </div>

        {isRunning ? (
          <p>Checking query for validation errors...</p>
        ) : error ? (
          <div>
            <p>{error}</p>
            <small>
              This message is from frontend validation or an editor action.
              Actual database execution is not connected yet.
            </small>
          </div>
        ) : (
          <p>No errors detected. Your query is ready for validation.</p>
        )}
      </div>
    </section>
  );
}

export default SQLEditor;