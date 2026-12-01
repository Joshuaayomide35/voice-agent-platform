// Small client for /platform/api. Writes send the X-Platform header the server requires.
export class ApiError extends Error {
  constructor(status, data) {
    super((data && data.problems && data.problems[0]) || (data && data.error) || "Request failed");
    this.status = status;
    this.data = data || {};
    this.problems = (data && data.problems) || [];
  }
}

export async function api(method, path, body) {
  const r = await fetch("/platform/api" + path, {
    method,
    credentials: "same-origin",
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
export const del = (p) => api("DELETE", p);

export function formatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) + " · " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

// Raw file upload (Word, markdown, pictures, videos, PDF).
export async function upload(path, file) {
  const r = await fetch("/platform/api" + path, { method: "POST", credentials: "same-origin", headers: { "X-Platform": "1", "Content-Type": "application/octet-stream" }, body: file });
  let data = null;
  try { data = await r.json(); } catch (_) {}
  if (!r.ok) throw new ApiError(r.status, data);
  return data;
}
