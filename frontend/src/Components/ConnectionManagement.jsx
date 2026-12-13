
import React, { useCallback, useEffect, useState } from "react";
import {
  getConnections,
  createConnection,
  testConnection,
  deleteConnection,
} from "../services/connectionService";

const initialForm = {
  name: "",
  databaseType: "POSTGRESQL",
  host: "",
  port: 5432,
  databaseName: "",
  username: "",
  password: "",
};

function ConnectionManagement({
  selectedConnectionId,
  onConnectionSelect,
}) {
  const [connections, setConnections] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [connectionStatuses, setConnectionStatuses] = useState({});

  const loadConnections = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getConnections();
      setConnections(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load connections.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConnections();
  }, [loadConnections]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === "port" ? Number(value) : value,
    }));
  };

  const handleCreate = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await createConnection({
        ...form,
        port: Number(form.port),
      });

      await loadConnections();

      if (response?.id) {
        onConnectionSelect?.(response.id);
      }

      setForm(initialForm);
      setShowForm(false);
      setMessage("Database connection saved successfully.");
    } catch (err) {
      setError(err.message || "Unable to save connection.");
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (id) => {
    try {
      setTestingId(id);
      setError("");
      setMessage("");

      const response = await testConnection(id);

      setConnectionStatuses((previous) => ({
        ...previous,
        [id]: response,
      }));

      if (response.status === "SUCCESS") {
        onConnectionSelect?.(id);
        setMessage(response.message || "Connection successful.");
      } else {
        setError(response.message || "Database connection failed.");
      }
    } catch (err) {
      setError(err.message || "Unable to test connection.");
    } finally {
      setTestingId(null);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this database connection?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      await deleteConnection(id);

      setConnections((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setConnectionStatuses((previous) => {
        const updated = { ...previous };
        delete updated[id];
        return updated;
      });

      if (selectedConnectionId === id) {
        onConnectionSelect?.(null);
      }

      setMessage("Connection deleted successfully.");
    } catch (err) {
      setError(err.message || "Unable to delete connection.");
    }
  };

  return (
    <section
      className="panel-card"
      style={{ padding: "22px", marginBottom: "24px" }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Database Connections</h2>
          <p style={{ marginTop: "6px" }}>
            Connect ShadowBase to your PostgreSQL or MySQL database.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((previous) => !previous)}
        >
          {showForm ? "Cancel" : "+ Add Connection"}
        </button>
      </div>

      {error && (
        <p role="alert" style={{ color: "#dc2626", marginTop: "16px" }}>
          {error}
        </p>
      )}

      {message && (
        <p role="status" style={{ color: "#059669", marginTop: "16px" }}>
          {message}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "14px",
            marginTop: "22px",
            padding: "18px",
            border: "1px solid var(--border-color, #d1d5db)",
            borderRadius: "10px",
          }}
        >
          <label>
            Connection Name
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Neon Production"
              required
              maxLength={100}
            />
          </label>

          <label>
            Database Type
            <select
              name="databaseType"
              value={form.databaseType}
              onChange={handleChange}
              required
            >
              <option value="POSTGRESQL">PostgreSQL</option>
              <option value="MYSQL">MySQL</option>
            </select>
          </label>

          <label>
            Host
            <input
              name="host"
              value={form.host}
              onChange={handleChange}
              placeholder="ep-example.region.aws.neon.tech"
              required
            />
          </label>

          <label>
            Port
            <input
              type="number"
              name="port"
              value={form.port}
              onChange={handleChange}
              min="1"
              max="65535"
              required
            />
          </label>

          <label>
            Database Name
            <input
              name="databaseName"
              value={form.databaseName}
              onChange={handleChange}
              placeholder="neondb"
              required
            />
          </label>

          <label>
            Username
            <input
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="Database username"
              required
            />
          </label>

          <label style={{ gridColumn: "1 / -1" }}>
            Password
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Database password"
              required
            />
          </label>

          <div style={{ gridColumn: "1 / -1" }}>
            <button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Connection"}
            </button>
          </div>
        </form>
      )}

      <div style={{ marginTop: "20px" }}>
        {loading ? (
          <p>Loading connections...</p>
        ) : connections.length === 0 ? (
          <p>No saved database connections. Add your first connection.</p>
        ) : (
          connections.map((connection) => {
            const selected = selectedConnectionId === connection.id;
            const status = connectionStatuses[connection.id];

            return (
              <div
                key={connection.id}
                style={{
                  padding: "16px",
                  marginBottom: "12px",
                  border: selected
                    ? "2px solid #2563eb"
                    : "1px solid var(--border-color, #d1d5db)",
                  borderRadius: "10px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "14px",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <strong>{connection.name}</strong>
                  <p style={{ margin: "5px 0" }}>
                    {connection.databaseType} · {connection.host}:
                    {connection.port}/{connection.databaseName}
                  </p>
                  <small>Username: {connection.username}</small>

                  {status && (
                    <p
                      style={{
                        color:
                          status.status === "SUCCESS"
                            ? "#059669"
                            : "#dc2626",
                        marginBottom: 0,
                      }}
                    >
                      {status.status}: {status.message}
                    </p>
                  )}

                  {selected && (
                    <p style={{ color: "#2563eb", marginBottom: 0 }}>
                      Selected for SQL execution
                    </p>
                  )}
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleTest(connection.id)}
                    disabled={testingId === connection.id}
                  >
                    {testingId === connection.id ? "Testing..." : "Test"}
                  </button>

                  <button
                    type="button"
                    onClick={() => onConnectionSelect?.(connection.id)}
                  >
                    Select
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(connection.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        )}

        <button
          type="button"
          onClick={loadConnections}
          disabled={loading}
        >
          Refresh Connections
        </button>
      </div>
    </section>
  );
}

export default ConnectionManagement;
