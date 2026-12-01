// Small client for /platform/api. Writes send the X-Platform header the server requires.

// Where the Nicky service lives.
//   Azure / local: not set -> same address as this page.
//   Vercel preview: VITE_API_URL=https://<service>.onrender.com
// VITE_API_PROXY=1 (recommended on Vercel): API calls stay on this page's address
// and vercel.json forwards them, so the sign-in cookie is first-party (works on
// iPhone Safari too). The test chat (WebSocket) always goes to VITE_API_URL.
const ENV = import.meta.env || {};
export const BACKEND_URL = String(ENV.VITE_API_URL || "").trim().replace(/\/$/, "");
const VIA_PROXY = ENV.VITE_API_PROXY === "1";
const API_BASE = VIA_PROXY ? "" : BACKEND_URL;
const CREDENTIALS = API_BASE ? "include" : "same-origin";
export const apiUrl = (path) => API_BASE + "/platform/api" + path;
// Origin of the chat window (/widget/) and its WebSocket.
export const BACKEND_ORIGIN = BACKEND_URL ? new URL(BACKEND_URL).origin : window.location.origin;
// Links to files served by the service (/kb-files/...).
export const fileUrl = (u) => (u && u.startsWith("/") && API_BASE ? API_BASE + u : u);
export const fetchApi = (path, opts = {}) => fetch(apiUrl(path), { credentials: CREDENTIALS, ...opts });
export class ApiError extends Error {
  constructor(status, data) {
    super((data && data.problems && data.problems[0]) || (data && data.error) || "Request failed");
    this.status = status;
    this.data = data || {};
    this.problems = (data && data.problems) || [];
  }
}

export async function api(method, path, body) {
  const r = await fetchApi(path, {
    method,
    headers: { "Content-Type": "application/json", "X-Platform": "1" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try { data = await r.json(); } catch (_) {}
  if (!r.ok) throw new ApiError(r.status, data);
  return data;
}

export const get = (p) => api("GET", p);
export const post = (p, b) => api("POST", p, b || {});
export const patch = (p, b) => api("PATCH", p, b || {});
export const put = (p, b) => api("PUT", p, b || {});
export const del = (p) => api("DELETE", p);

export function formatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) + " · " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

// Raw file upload (Word, markdown, pictures, videos, PDF).
export async function upload(path, file) {
  const r = await fetchApi(path, { method: "POST", headers: { "X-Platform": "1", "Content-Type": "application/octet-stream" }, body: file });
  let data = null;
  try { data = await r.json(); } catch (_) {}
  if (!r.ok) throw new ApiError(r.status, data);
  return data;
}
