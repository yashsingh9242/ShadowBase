
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"
).replace(/\/+$/, "");

export async function apiRequest(endpoint, options = {}) {
  try {
    const headers = new Headers(options.headers || {});

    const isFormData =
      typeof FormData !== "undefined" &&
      options.body instanceof FormData;

    // Only send JSON content type when a request has a body.
    if (options.body && !isFormData && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 204) {
      return null;
    }

    const text = await response.text();
    let data = text;

    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        // Keep non-JSON responses as text.
      }
    }

    if (!response.ok) {
      const message =
        typeof data === "string"
          ? data
          : data.message ||
            data.error ||
            `Request failed: ${response.status}`;

      throw new Error(message);
    }

    return data;
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
}

export default API_BASE_URL;
