import { useCallback, useEffect, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import { format } from "sql-formatter";
import {
  AlertIcon,
  CheckIcon,
  CollapseIcon,
  CopyIcon,
  DownloadIcon,
  ExpandIcon,
  FileSqlIcon,
  FormatIcon,
  PlayIcon,
  PlusIcon,
  ResetIcon,
  TerminalIcon,
  TrashIcon,
} from "./Icons";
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

function SQLEditor({
  onQueryExecuted,
  selectedQuery,
  editorFontSize = 14,
  editorAutoSave = true,
  darkMode = true,
}) {
  const [query, setQuery] = useState("SELECT * FROM students;");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle");
  const [isRunning, setIsRunning] = useState(false);
  const [copyStatus, setCopyStatus] = useState(false);
  const [editorLayout, setEditorLayout] = useState("standard");

  const [isNamingQuery, setIsNamingQuery] = useState(false);
  const [newQueryName, setNewQueryName] = useState("");
  const [prevSelectedQuery, setPrevSelectedQuery] = useState(selectedQuery);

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

  if (selectedQuery && selectedQuery !== prevSelectedQuery) {
    setPrevSelectedQuery(selectedQuery);
    setQuery(selectedQuery.query);
    setResult("Previous query loaded successfully. Ready to validate.");
    setError("");
    setStatus("idle");
    setCopyStatus(false);
  }

  const queryStats = {
    lines: query ? query.split("\n").length : 0,
    characters: query.length,
    keywords: [...query.matchAll(/\b[A-Z]+\b/gi)].filter((match) =>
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

  const handleBeforeMount = (monaco) => {
    monaco.editor.defineTheme("shadowbase-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [],
      colors: {
        "editor.background": "#0d1015",
        "editor.lineHighlightBackground": "#161b23",
        "editorLineNumber.foreground": "#525b6d",
        "editorLineNumber.activeForeground": "#cbd5e1",
        "editorGutter.background": "#0d1015",
      },
    });

    monaco.editor.defineTheme("shadowbase-light", {
      base: "vs",
      inherit: true,
      rules: [],
      colors: {
        "editor.background": "#ffffff",
        "editor.lineHighlightBackground": "#f3f5f8",
        "editorLineNumber.foreground": "#9ca3af",
        "editorLineNumber.activeForeground": "#111827",
        "editorGutter.background": "#ffffff",
      },
    });
  };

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
      setResult("SQL query copied to clipboard.");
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
      const exportPayload = savedQueries
        .map(
          (item) =>
            `-- ${item.name}\n-- Saved: ${item.date || "Unknown date"}\n${item.query}`
        )
        .join("\n\n");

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
      setResult("SQL file downloaded successfully.");
    } catch {
      setError("Unable to download SQL file. Please try again.");
      setResult("");
    }
  };

  const finishQuery = useCallback(
    (queryText, queryStatus, message) => {
      setStatus(queryStatus);

      if (queryStatus === "success") {
        setResult(message);
        setError("");
      } else {
        setError(message);
        setResult("");
      }

      if (queryText.trim()) {
        onQueryExecuted?.(queryText.trim(), queryStatus, message);
      }
    },
    [onQueryExecuted]
  );

  const validateQuery = useCallback(
    (trimmedQuery) => {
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
    },
    [finishQuery]
  );

  const runQuery = useCallback(async () => {
    if (isRunning) return;

    setIsRunning(true);
    setStatus("running");
    setResult("");
    setError("");

    const trimmedQuery = query.trim();

    await new Promise((resolve) => setTimeout(resolve, 400));

    validateQuery(trimmedQuery);
    setIsRunning(false);
  }, [query, isRunning, validateQuery]);

  useEffect(() => {
    runQueryRef.current = runQuery;
  }, [runQuery]);

  const startSaveQuery = () => {
    if (!query.trim()) {
      setError("Please enter a SQL query before saving.");
      setResult("");
      return;
    }
    setIsNamingQuery(true);
    setNewQueryName("");
  };

  const confirmSaveQuery = (event) => {
    event.preventDefault();
    const trimmedQuery = query.trim();
    const trimmedName = newQueryName.trim();

    if (!trimmedQuery || !trimmedName) return;

    const newSavedQuery = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: trimmedName,
      query: trimmedQuery,
      date: new Date().toLocaleString(),
    };

    setSavedQueries((previous) => [newSavedQuery, ...previous]);
    setSelectedSavedQuery(newSavedQuery.id);
    setIsNamingQuery(false);
    setNewQueryName("");
    setError("");
    setResult(`Saved script "${trimmedName}".`);
  };

  const handleLoadSavedQuery = (event) => {
    const queryId = event.target.value;
    setSelectedSavedQuery(queryId);

    const foundQuery = savedQueries.find((item) => item.id === queryId);

    if (foundQuery) {
      setQuery(foundQuery.query);
      setResult("Saved query loaded successfully. Ready to validate.");
      setError("");
      setStatus("idle");
      setCopyStatus(false);
    }
  };

  const handleDeleteSavedQuery = () => {
    if (!selectedSavedQuery) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this saved query?"
    );

    if (!confirmed) return;

    setSavedQueries((previous) =>
      previous.filter((item) => item.id !== selectedSavedQuery)
    );

    setSelectedSavedQuery("");
    setResult("Saved query deleted.");
    setError("");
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
          <span className="editor-heading-icon">
            <TerminalIcon size={16} />
          </span>
          <div>
            <h2>SQL Editor</h2>
            <p>Write, format, save, and validate PostgreSQL scripts.</p>
          </div>
        </div>

        <span className="editor-language">
          <span className="language-dot" />
          PostgreSQL
        </span>
      </div>

      {/* Editor Surface */}
      <div className="editor-frame">
        <div className="editor-toolbar">
          <div className="editor-file">
            <FileSqlIcon size={14} />
            <span>query.sql</span>
          </div>

          <div className="editor-toolbar-actions">
            <span className="editor-mode">
              Ctrl + Enter to Validate
            </span>
            <button
              type="button"
              className="editor-layout-toggle"
              onClick={() =>
                setEditorLayout((current) =>
                  current === "standard" ? "expanded" : "standard"
                )
              }
              aria-pressed={editorLayout === "expanded"}
            >
              {editorLayout === "expanded" ? (
                <>
                  <CollapseIcon size={13} />
                  Compact
                </>
              ) : (
                <>
                  <ExpandIcon size={13} />
                  Expand
                </>
              )}
            </button>
          </div>
        </div>

        <div
          className={`editor-container ${
            editorLayout === "expanded" ? "editor-container-expanded" : ""
          }`}
        >
          <Editor
            height={editorLayout === "expanded" ? "500px" : "300px"}
            defaultLanguage="sql"
            theme={darkMode ? "shadowbase-dark" : "shadowbase-light"}
            beforeMount={handleBeforeMount}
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
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
              automaticLayout: true,
              wordWrap: "on",
              scrollBeyondLastLine: false,
              padding: { top: 14, bottom: 14 },
              lineNumbers: "on",
              renderLineHighlight: "line",
              roundedSelection: true,
              cursorBlinking: "smooth",
              smoothScrolling: true,
              tabSize: 2,
            }}
          />
        </div>

        {/* Compact Live Metrics Bar */}
        <div className="editor-metrics-bar">
          <div className="metric-item">
            <span>Lines</span>
            <strong>{queryStats.lines}</strong>
          </div>
          <div className="metric-item">
            <span>Characters</span>
            <strong>{queryStats.characters}</strong>
          </div>
          <div className="metric-item">
            <span>SQL Keywords</span>
            <strong>{queryStats.keywords}</strong>
          </div>
          <div className="metric-item">
            <span>Payload</span>
            <strong>{queryStats.size} KB</strong>
          </div>
        </div>
      </div>

      {/* Saved Scripts Bar */}
      <div className="saved-query-section">
        <div className="saved-query-info">
          <strong>Saved Scripts</strong>
          <span>{savedQueries.length} stored locally</span>
        </div>

        {isNamingQuery ? (
          <form className="save-query-inline-form" onSubmit={confirmSaveQuery}>
            <input
              type="text"
              value={newQueryName}
              onChange={(e) => setNewQueryName(e.target.value)}
              placeholder="Script name (e.g. create_users_index)"
              aria-label="Script name"
              autoFocus
            />
            <button
              type="submit"
              className="save-confirm-btn"
              disabled={!newQueryName.trim()}
            >
              Save
            </button>
            <button
              type="button"
              className="save-cancel-btn"
              onClick={() => {
                setIsNamingQuery(false);
                setNewQueryName("");
              }}
            >
              Cancel
            </button>
          </form>
        ) : (
          <div className="saved-query-controls">
            <select
              value={selectedSavedQuery}
              onChange={handleLoadSavedQuery}
              className="saved-query-select"
              aria-label="Select a saved SQL query"
            >
              <option value="">Select saved script...</option>
              {savedQueries.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="editor-secondary-btn"
              onClick={startSaveQuery}
              disabled={isRunning}
            >
              <PlusIcon size={14} />
              Save Script
            </button>

            <button
              type="button"
              className="editor-secondary-btn"
              onClick={handleExportSavedQueries}
              disabled={savedQueries.length === 0 || isRunning}
            >
              <DownloadIcon size={14} />
              Export All
            </button>

            <button
              type="button"
              className="editor-danger-btn"
              onClick={handleDeleteSavedQuery}
              disabled={!selectedSavedQuery || isRunning}
              aria-label="Delete selected saved query"
            >
              <TrashIcon size={14} />
              Delete
            </button>
          </div>
        )}
      </div>

      {/* Action Toolbar */}
      <div className="sql-action-area">
        <div className={`sql-editor-hint status-${status}`}>
          <span className="hint-dot" />
          <span>
            {isRunning
              ? "Validating SQL syntax..."
              : status === "success"
              ? "Validation passed"
              : status === "error"
              ? "Validation failed"
              : "Ready to validate"}
          </span>
        </div>

        <div className="sql-buttons">
          <button
            type="button"
            className="editor-secondary-btn"
            onClick={clearQuery}
            disabled={isRunning}
          >
            <ResetIcon size={14} />
            Clear
          </button>

          <button
            type="button"
            className="editor-secondary-btn"
            onClick={handleFormatQuery}
            disabled={isRunning}
          >
            <FormatIcon size={14} />
            Format SQL
          </button>

          <button
            type="button"
            className="editor-secondary-btn"
            onClick={handleCopyQuery}
            disabled={isRunning}
          >
            {copyStatus ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
            {copyStatus ? "Copied" : "Copy SQL"}
          </button>

          <button
            type="button"
            className="editor-secondary-btn"
            onClick={handleDownloadSQL}
            disabled={isRunning}
          >
            <DownloadIcon size={14} />
            Download .sql
          </button>

          <button
            type="button"
            className="run-btn"
            onClick={() => runQueryRef.current?.()}
            disabled={isRunning}
          >
            {isRunning ? (
              <>
                <span className="run-spinner" />
                Running...
              </>
            ) : (
              <>
                <PlayIcon size={12} />
                Run Query
              </>
            )}
          </button>
        </div>
      </div>

      {/* Results & Error Details Split Grid */}
      <div className="sql-output-grid">
        <div className="sql-output results-panel">
          <div className="output-heading">
            <div className="output-title">
              <span className="output-icon result-icon">
                <CheckIcon size={14} />
              </span>
              <h3>Results</h3>
            </div>

            <span className={`output-status ${status === "success" ? "success" : "neutral"}`}>
              {isRunning ? "Running" : status === "success" ? "Success" : "Idle"}
            </span>
          </div>

          <p className="output-body">
            {isRunning
              ? "Please wait while your query is being validated..."
              : result ||
                "Validation output and script status will appear here."}
          </p>
        </div>

        <div className="sql-output error-panel">
          <div className="output-heading">
            <div className="output-title">
              <span className="output-icon error-icon">
                <AlertIcon size={14} />
              </span>
              <h3>Error Details</h3>
            </div>

            <span className={`output-status ${error ? "error" : "success"}`}>
              {isRunning ? "Checking" : error ? "Error" : "No Errors"}
            </span>
          </div>

          {isRunning ? (
            <p className="output-body">Checking query for validation errors...</p>
          ) : error ? (
            <div className="output-error-content">
              <p className="output-body">{error}</p>
              <small>
                Reported by frontend SQL validation. Live database execution is not connected yet.
              </small>
            </div>
          ) : (
            <p className="output-body">
              No errors detected. Your query is ready for validation.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default SQLEditor;
