
import { apiRequest } from "./api";

// Fetch backend health status
export const getBackendHealth = async () => {
  try {
    const response = await apiRequest("/api/health");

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

// Fetch PostgreSQL database status
export const getDatabaseHealth = async () => {
  try {
    const response = await apiRequest("/api/health/database");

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