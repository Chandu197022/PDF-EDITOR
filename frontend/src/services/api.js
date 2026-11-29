const API_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options);
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      message = body.detail || body.error || message;
    } catch {}
    throw new Error(message);
  }
  return response;
}

export async function inspectPdf(file) {
  const form = new FormData();
  form.append("file", file);
  return (await request("/api/inspect", { method: "POST", body: form })).json();
}

export async function replacePdfText(file, page, bbox, newText) {
  const form = new FormData();
  form.append("file", file);
  form.append("page", String(page));
  form.append("bbox", JSON.stringify(bbox));
  form.append("new_text", newText);
  return request("/api/replace", { method: "POST", body: form });
}

export async function transformPdf(path, files, extra = {}) {
  const form = new FormData();
  files.forEach(file => form.append("files", file));
  Object.entries(extra).forEach(([key, value]) => form.append(key, String(value)));
  return request(path, { method: "POST", body: form });
}

export async function healthCheck() {
  return (await request("/api/health")).json();
}

export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export { API_BASE };