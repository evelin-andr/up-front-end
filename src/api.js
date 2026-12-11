const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export function getToken() {
  return localStorage.getItem("access_token");
}

export function setToken(token) {
  localStorage.setItem("access_token", token);
}

export function clearToken() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("current_user");
}

export async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    clearToken();
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof data.detail === "string"
        ? data.detail
        : "Erro na comunicação com o servidor.";
    throw new Error(message);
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
  });

  setToken(data.access_token);
  const user = await getCurrentUser();
  return { token: data.access_token, user };
}

export async function getCurrentUser() {
  return apiRequest("/auth/me", { method: "GET" });
}

export async function updateCurrentUserProfile(payload) {
  return apiRequest("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function updateCurrentUser(payload) {
  return apiRequest("/users/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function uploadCurrentUserAvatar(file) {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest("/users/me/avatar", {
    method: "POST",
    body: formData,
  });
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
  return apiRequest("/auth/change-password", {
    method: "POST",
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  });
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
  return apiRequest("/users/", { method: "GET" });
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
