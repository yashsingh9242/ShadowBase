import { apiRequest } from "./api";

// Execute SQL query through Spring Boot API
export const executeSQLQuery = async (query) => {
  try {
    if (!query || !query.trim()) {
      throw new Error("Please enter a SQL query.");
    }

    const response = await apiRequest("/api/query/execute", {
      method: "POST",
      body: JSON.stringify({
        query: query.trim(),
      }),
    });

    return {
      success: true,
      data: response,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
};