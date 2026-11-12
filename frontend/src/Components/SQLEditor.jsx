import { useState } from "react";
import Editor from "@monaco-editor/react";
import "./SQLEditor.css";

function SQLEditor() {
  const [query, setQuery] = useState(
    "SELECT * FROM students;"
  );

  const [output, setOutput] = useState("");
  const [status, setStatus] = useState("idle");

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
      setOutput("Invalid SQL query. Please check your statement.");
      setStatus("error");
      return;
    }

    const openBrackets = (trimmedQuery.match(/\(/g) || []).length;
    const closeBrackets = (trimmedQuery.match(/\)/g) || []).length;

    if (openBrackets !== closeBrackets) {
      setOutput("Error: Parentheses do not match.");
      setStatus("error");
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
      setOutput("Error: SQL query appears incomplete.");
      setStatus("error");
      return;
    }

    setOutput(
      "Basic validation passed! Actual database execution is not connected yet."
    );
    setStatus("success");
  };

  const clearQuery = () => {
    setQuery("");
    setOutput("");
    setStatus("idle");
  };

  return (
    <div className="sql-editor">
      <div className="editor-header">
        <div>
          <h1>SQL Editor</h1>
          <p>Write and validate your SQL queries.</p>
        </div>
        <span className="editor-language">SQL</span>
      </div>

      <div className="editor-container">
        <Editor
          height="300px"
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
            padding: { top: 15 },
          }}
        />
      </div>

      <div className="sql-buttons">
        <button onClick={runQuery}>
          Run Query
        </button>

        <button onClick={clearQuery}>
          Clear
        </button>
      </div>

      <div className={`sql-output ${status}`}>
        <h3>Query Output</h3>
        <p>{output || "No query executed yet."}</p>
      </div>
    </div>
  );
}

export default SQLEditor;