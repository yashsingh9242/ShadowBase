import { apiRequest } from "./api";

const BACKEND_HEALTH_ENDPOINT =
  import.meta.env.VITE_HEALTH_ENDPOINT || "/api/health/backend";

const DATABASE_HEALTH_ENDPOINT =
  import.meta.env.VITE_DATABASE_HEALTH_ENDPOINT || "/api/health/database";

const checkEndpoint = async (endpoint, serviceName) => {
  if (!endpoint) {
    return {
      status: "pending",
      message: "API endpoint not configured",
    };
  }

  try {
    await apiRequest(endpoint);

    return {
      status: "connected",
      message: `${serviceName} connected`,
    };
  } catch (error) {
    return {
      status: "disconnected",
      message: error.message || `${serviceName} connection failed`,
    };
  }
};

export const getBackendHealth = () =>
  checkEndpoint(BACKEND_HEALTH_ENDPOINT, "Backend");

export const getDatabaseHealth = () =>
  checkEndpoint(DATABASE_HEALTH_ENDPOINT, "Database");

export const getConnectionStatuses = async () => {
  const [backend, database] = await Promise.all([
    getBackendHealth(),
    getDatabaseHealth(),
  ]);

  return {
    backend,
    database,
  };
};

export const hasHealthEndpoints = () =>
  Boolean(BACKEND_HEALTH_ENDPOINT && DATABASE_HEALTH_ENDPOINT);