
import { apiRequest } from "./api";

// Execute SQL against the selected database
export const executeSQLQuery = async (query, connectionId) => {
  if (!query?.trim()) {
    throw new Error("Please enter a SQL query.");
  }

  if (!connectionId) {
    throw new Error("Please select a database connection.");
  }

  return apiRequest("/api/query/execute", {
    method: "POST",
    body: JSON.stringify({
      query: query.trim(),
      connectionId,
    }),
  });
};

// Retrieve query history
export const getQueryHistory = async (connectionId = null) => {
  const endpoint = connectionId
    ? `/api/query/history?connectionId=${encodeURIComponent(connectionId)}`
    : "/api/query/history";

  return apiRequest(endpoint);
};

// Retrieve one history record
export const getQueryHistoryById = async (id) => {
  return apiRequest(`/api/query/history/${id}`);
};

// Delete one history record
export const deleteQueryHistory = async (id) => {
  return apiRequest(`/api/query/history/${id}`, {
    method: "DELETE",
  });
};

// Clear connection history
export const clearQueryHistory = async (connectionId) => {
  return apiRequest(
    `/api/query/history/connection/${connectionId}`,
    { method: "DELETE" }
  );
};
