import { apiRequest } from "./client.js";

export async function getCurrentAdmin() {
  try {
    return await apiRequest("/admin/auth/me");
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

export function adminSignIn({ email, password }) {
  return apiRequest("/admin/auth/login", {
    method: "POST",
    body: { email: email.trim(), password },
  });
}

export function adminSignOut() {
  return apiRequest("/admin/auth/logout", { method: "POST" });
}

export function getStats() {
  return apiRequest("/admin/stats");
}

export function listSchools({ status = "", q = "" } = {}) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (q.trim()) params.set("q", q.trim());
  const query = params.toString();
  return apiRequest(`/admin/schools${query ? `?${query}` : ""}`);
}

export function getSchool(schoolId) {
  return apiRequest(`/admin/schools/${encodeURIComponent(schoolId)}`);
}

export function updateSchool(schoolId, changes) {
  return apiRequest(`/admin/schools/${encodeURIComponent(schoolId)}`, {
    method: "PATCH",
    body: changes,
  });
}

export function getAuditLog(limit = 100) {
  return apiRequest(`/admin/audit-log?limit=${limit}`);
}
