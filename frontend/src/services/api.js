const base = import.meta.env.VITE_API_URL || "/api";
export async function api(path, options = {}) {
  const token = sessionStorage.getItem("worklane_token");
  let response;
  try {
    response = await fetch(`${base}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error(
      "Unable to connect to the server. Please check your connection and try again.",
    );
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({
    message: [502, 503, 504].includes(response.status)
      ? "The backend server is unavailable. Please start the server and try again."
      : "The server returned an invalid response.",
  }));
  if (!response.ok) {
    if (response.status === 401 && path !== "/auth/login")
      window.dispatchEvent(new Event("session-expired"));
    throw new Error(data.message || "Request failed.");
  }
  return data;
}
export const send = (method, body) => ({ method, body: JSON.stringify(body) });
