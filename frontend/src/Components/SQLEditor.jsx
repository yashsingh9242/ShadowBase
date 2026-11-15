import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import "./SQLEditor.css";

function SQLEditor({ onQueryExecuted, selectedQuery }) {
  const [query, setQuery] = useState("SELECT * FROM students;");
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    if (selectedQuery) {
      setQuery(selectedQuery.query);
      setOutput("Previous query loaded successfully. Ready to validate.");
      setStatus("idle");
    }
  }, [selectedQuery]);

  const finishQuery = (queryText, result, message) => {
    setOutput(message);
    setStatus(result);

    if (queryText.trim()) {
      onQueryExecuted?.(queryText.trim(), result);
    }
  };

  const runQuery = () => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setOutput("Please enter a SQL query.");
      setStatus("error");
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
        "Error: Parentheses do not match."
      );
      return;
    }

    const incompletePatterns = [
      /^SELECT\s+(\*|[\w,\s.]+)\s+FROM\s*;?$/i,
      /^INSERT\s+INTO\s*;?$/i,
      /^UPDATE\s+\w+\s+SET\s*;?$/i,
      /^DELETE\s+FROM\s*;?$/i,
      /^CREATE\s+TABLE\s*;?$/i,
    ];

    if (incompletePatterns.some((pattern) => pattern.test(trimmedQuery))) {
      finishQuery(
        trimmedQuery,
        "error",
        "Error: SQL query appears incomplete."
      );
      return;
    }

    finishQuery(
      trimmedQuery,
      "success",
      "Basic validation passed! Actual database execution is not connected yet."
    );
  };

  const clearQuery = () => {
    setQuery("");
    setOutput("");
    setStatus("idle");
  };

  return (
    <section className="sql-editor">
      <div className="editor-header">
        <div className="editor-heading">
          <div className="editor-icon">⌘</div>
          <div>
            <h2>SQL Editor</h2>
            <p>Write, edit and validate your SQL queries.</p>
          </div>
        </div>

        <span className="editor-language">
          <span className="language-dot"></span>
          SQL
        </span>
      </div>

      <div className="editor-toolbar">
        <div className="editor-file">
          <span>▤</span>
          <span>query.sql</span>
        </div>
        <span className="editor-mode">SQL Language Mode</span>
      </div>

      <div className="editor-container">
        <Editor
          height="320px"
          defaultLanguage="sql"
          theme="vs-dark"
          value={query}
          onChange={(value) => setQuery(value || "")}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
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

      <div className="sql-action-area">
        <div className="sql-editor-hint">
          <span className="hint-dot"></span>
          Ready to validate your query
        </div>

        <div className="sql-buttons">
          <button className="clear-btn" onClick={clearQuery}>
            <span>↻</span> Clear
          </button>

          <button className="run-btn" onClick={runQuery}>
            <span>▶</span> Run Query
          </button>
        </div>
      </div>

      <div className={`sql-output ${status}`}>
        <div className="output-heading">
          <div className="output-title">
            <span className="output-icon">
              {status === "success"
                ? "✓"
                : status === "error"
                ? "!"
                : "⌁"}
            </span>
            <h3>Query Output</h3>
          </div>

          <span className={`output-status ${status}`}>
            {status === "success"
              ? "Success"
              : status === "error"
              ? "Error"
              : "Waiting"}
          </span>
        </div>

        <p>
          {output || "Your query results and validation messages will appear here."}
        </p>
      </div>
    </section>
  );
}

export default SQLEditor;
