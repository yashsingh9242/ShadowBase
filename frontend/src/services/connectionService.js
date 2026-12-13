
import { apiRequest } from "./api";

// Get all saved database connections
export const getConnections = async () => {
  return apiRequest("/api/connections");
};

// Get one database connection
export const getConnectionById = async (id) => {
  if (!id) throw new Error("Connection ID is required.");

  return apiRequest(`/api/connections/${id}`);
};

// Create a database connection
export const createConnection = async (connectionData) => {
  return apiRequest("/api/connections", {
    method: "POST",
    body: JSON.stringify(connectionData),
  });
};

// Test a saved database connection
export const testConnection = async (id) => {
  if (!id) throw new Error("Connection ID is required.");

  return apiRequest(`/api/connections/${id}/test`, {
    method: "POST",
  });
};

// Delete a saved database connection
export const deleteConnection = async (id) => {
  if (!id) throw new Error("Connection ID is required.");

  return apiRequest(`/api/connections/${id}`, {
    method: "DELETE",
  });
};
