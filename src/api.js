const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

export function getApiUrl() {
  return API_URL;
}

export function resolveMediaUrl(url) {
  if (!url) return null;
  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("data:") ||
    url.startsWith("blob:")
  ) {
    return url;
  }
  const normalized = url.startsWith("/") ? url : `/${url}`;
  return `${API_URL}${normalized}`;
}

export function getToken() {
  return localStorage.getItem("access_token");
}

export function setToken(token) {
  localStorage.setItem("access_token", token);
}

export function setStoredUser(user) {
  if (user) {
    localStorage.setItem("current_user", JSON.stringify(user));
  } else {
    localStorage.removeItem("current_user");
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem("current_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearToken() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("current_user");
}

function formatApiError(data, fallback = "Não foi possível concluir a solicitação.") {
  if (!data) return fallback;
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    const first = data.detail[0];
    if (typeof first === "string") return first;
    if (first?.msg) return String(first.msg);
  }
  if (typeof data.message === "string") return data.message;
  return fallback;
}

export async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const skipAuthClear = Boolean(options.skipAuthClear);

  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {}),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error("Sem conexão com o servidor. Verifique a rede e o endereço da API.");
  }

  const isSessionEndpoint = endpoint === "/auth/me" || endpoint === "/users/me";
  if (response.status === 401 && !skipAuthClear && endpoint !== "/auth/login") {
    if (isSessionEndpoint) {
      clearToken();
    }
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && isSessionEndpoint) {
      clearToken();
    }
    throw new Error(formatApiError(data));
  }

  return data;
}

// ==========================================
// AUTENTICAÇÃO & PERFIL DO USUÁRIO LOGADO
// ==========================================

export async function loginUser(email, password) {
  const data = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    skipAuthClear: true,
  });

  setToken(data.access_token);
  const user = await getCurrentUser();
  const mustChangePassword = Boolean(
    data.must_change_password ?? user?.must_change_password
  );
  const normalizedUser = { ...user, must_change_password: mustChangePassword };
  setStoredUser(normalizedUser);

  return {
    token: data.access_token,
    user: normalizedUser,
    must_change_password: mustChangePassword,
  };
}

export async function getCurrentUser() {
  const user = await apiRequest("/auth/me", { method: "GET" });
  if (user) {
    user.photo_url = resolveMediaUrl(user.photo_url);
    setStoredUser(user);
  }
  return user;
}

export async function updateCurrentUserProfile(payload) {
  const updated = await apiRequest("/users/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  if (updated) {
    updated.photo_url = resolveMediaUrl(updated.photo_url);
    setStoredUser(updated);
  }
  return updated;
}

export async function updateCurrentUser(payload) {
  return updateCurrentUserProfile(payload);
}

export async function uploadCurrentUserAvatar(file) {
  const formData = new FormData();
  formData.append("file", file);
  const updated = await apiRequest("/users/me/avatar", {
    method: "POST",
    body: formData,
  });
  if (updated) {
    updated.photo_url = resolveMediaUrl(updated.photo_url);
    setStoredUser(updated);
  }
  return updated;
}

export async function activateAccount(email, password) {
  return apiRequest("/auth/activate-account", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function forgotPassword(email) {
  return apiRequest("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(email, code, newPassword) {
  return apiRequest("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({
      email,
      code,
      new_password: newPassword,
    }),
  });
}

export async function changePassword(currentPassword, newPassword) {
  const result = await apiRequest("/auth/change-password", {
    method: "POST",
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  });

  const stored = getStoredUser();
  if (stored) {
    setStoredUser({ ...stored, must_change_password: false });
  }

  return result;
}

// ==========================================
// DEPENDENTES
// ==========================================

export async function listDependents() {
  return apiRequest("/dependents/", { method: "GET" });
}

export async function createDependent(payload) {
  return apiRequest("/dependents/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteDependent(dependentId) {
  return apiRequest(`/dependents/${dependentId}`, {
    method: "DELETE",
  });
}

// ==========================================
// AGENDAMENTOS & TIPOS DE ATENDIMENTO
// ==========================================

export async function listAppointments(params = {}) {
  const searchParams = new URLSearchParams();
  if (params.status) searchParams.set("status", params.status);
  if (params.professional_id) searchParams.set("professional_id", String(params.professional_id));
  if (params.patient_id) searchParams.set("patient_id", String(params.patient_id));

  const query = searchParams.toString();
  return apiRequest(`/appointments/${query ? `?${query}` : ""}`, {
    method: "GET",
  });
}

export async function createAppointment(payload) {
  return apiRequest("/appointments/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function cancelAppointment(appointmentId) {
  return apiRequest(`/appointments/${appointmentId}/cancel`, {
    method: "PATCH",
  });
}

export async function deleteAppointment(appointmentId) {
  return apiRequest(`/appointments/${appointmentId}`, {
    method: "DELETE",
  });
}

export async function listAppointmentTypes() {
  return apiRequest("/appointment-types/", { method: "GET" });
}

export async function createAppointmentType(payload) {
  return apiRequest("/appointment-types/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteAppointmentType(typeId) {
  return apiRequest(`/appointment-types/${typeId}`, {
    method: "DELETE",
  });
}

// ==========================================
// PACIENTES, EVOLUÇÕES & CONFIGURAÇÕES
// ==========================================

export async function listPatients() {
  return apiRequest("/users/?role=client", { method: "GET" });
}

export async function listProfessionals() {
  return apiRequest("/users/psychologists", { method: "GET" });
}

export async function listMyProfessionals() {
  return apiRequest("/users/my-professionals", { method: "GET" });
}

export async function createPatientUser(payload) {
  return apiRequest("/users/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updatePatientUser(userId, payload) {
  return apiRequest(`/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deletePatientUser(userId) {
  return apiRequest(`/users/${userId}`, {
    method: "DELETE",
  });
}

export async function listPatientEvolutions(userId) {
  return apiRequest(`/users/${userId}/evolutions`, { method: "GET" });
}

export async function createPatientEvolution(userId, { content, file }) {
  if (file) {
    const formData = new FormData();
    formData.append("content", content);
    formData.append("file", file);
    return apiRequest(`/users/${userId}/evolutions`, {
      method: "POST",
      body: formData,
    });
  }

  return apiRequest(`/users/${userId}/evolutions`, {
    method: "POST",
    body: JSON.stringify({ content }),
  });
}

export async function updateProfessionalSettings(payload) {
  return apiRequest("/professional/settings", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}
