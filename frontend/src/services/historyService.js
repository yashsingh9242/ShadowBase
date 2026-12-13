
import { apiRequest } from "./api";

// Get all history records
export const getHistory = async (connectionId = null) => {
  const endpoint = connectionId
    ? `/api/history?connectionId=${encodeURIComponent(connectionId)}`
    : "/api/history";

  return await apiRequest(endpoint);
};

// Get one history record by ID
export const getHistoryById = async (id) => {
  return await apiRequest(`/api/history/${id}`);
};

// Delete one history record
export const deleteHistory = async (id) => {
  return await apiRequest(`/api/history/${id}`, {
    method: "DELETE",
  });
};

// Clear history for a connection
export const clearHistory = async (connectionId) => {
  return await apiRequest(
    `/api/history/connection/${connectionId}`,
    {
      method: "DELETE",
    }
  );
};
