const API_URL = import.meta.env.VITE_API_URL || "https://calificaciones-api.alanomar2006.workers.dev";
const AUTH_TOKEN_KEY = "calificaciones_auth_token";
const AUTH_PROFESOR_KEY = "calificaciones_auth_profesor";
const AUTH_ADMIN_KEY = "calificaciones_auth_admin";

export function getAuthToken() {
  return sessionStorage.getItem(AUTH_TOKEN_KEY);
}

export function getProfesorSesion() {
  const profesor = sessionStorage.getItem(AUTH_PROFESOR_KEY);
  try {
    return profesor ? JSON.parse(profesor) : null;
  } catch {
    return null;
  }
}

export function getAdminSesion() {
  const admin = sessionStorage.getItem(AUTH_ADMIN_KEY);
  try {
    return admin ? JSON.parse(admin) : null;
  } catch {
    return null;
  }
}

export function guardarSesionProfesor(token: string, profesor: any) {
  sessionStorage.setItem(AUTH_TOKEN_KEY, token);
  sessionStorage.removeItem(AUTH_ADMIN_KEY);
  sessionStorage.setItem(AUTH_PROFESOR_KEY, JSON.stringify(profesor));
}

export function guardarSesionAdmin(token: string, administrador: any) {
  sessionStorage.setItem(AUTH_TOKEN_KEY, token);
  sessionStorage.removeItem(AUTH_PROFESOR_KEY);
  sessionStorage.setItem(AUTH_ADMIN_KEY, JSON.stringify(administrador));
}

export const guardarSesion = guardarSesionProfesor;

export function cerrarSesion() {
  sessionStorage.removeItem(AUTH_TOKEN_KEY);
  sessionStorage.removeItem(AUTH_PROFESOR_KEY);
  sessionStorage.removeItem(AUTH_ADMIN_KEY);
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const api = {
  loginAdmin: (id: number, password: string) =>
    request<{ ok: boolean; token: string; administrador: any }>("/api/auth/admin/login", {
      method: "POST",
      body: JSON.stringify({ id, password }),
    }),
  loginProfesor: (id: number, password: string) =>
    request<{ ok: boolean; token: string; profesor: any }>("/api/auth/profesores/login", {
      method: "POST",
      body: JSON.stringify({ id, password }),
    }),
  cambiarPasswordAdmin: (id: number, passwordActual: string, passwordNueva: string) =>
    request<{ ok: boolean; mensaje: string }>(`/api/auth/admin/${id}/cambiar-password`, {
      method: "POST",
      body: JSON.stringify({ passwordActual, passwordNueva }),
    }),
  cambiarPasswordProfesor: (id: number, passwordActual: string, passwordNueva: string) =>
    request<{ ok: boolean; mensaje: string }>(`/api/auth/profesores/${id}/cambiar-password`, {
      method: "POST",
      body: JSON.stringify({ passwordActual, passwordNueva }),
    }),
  cursos:      ()                    => {
    const profesor = getProfesorSesion();
    const idProfesor = profesor?.id ? `?idProfesor=${encodeURIComponent(profesor.id)}` : "";
    return request<any[]>(`/api/cursos${idProfesor}`);
  },
  curso:       (id: string)          => request<any>(`/api/cursos/${id}`),
  actualizarMaximosFirmas: (id: number | string, mes: number, maximos: Array<{ grupo: string; maximo: number }>) =>
    request<{ ok: boolean }>(`/api/cursos/${id}/maximos-firmas/${mes}`, {
      method: "PUT",
      body: JSON.stringify({ maximos }),
    }),
  eliminarUltimaFirmaMovil: (id: number | string, idInscripcion: number | string, mes: number) =>
    request<{ ok: boolean; mensaje: string }>(
      `/api/cursos/${id}/alumnos/${idInscripcion}/firmas-moviles/${mes}`,
      { method: "DELETE" }
    ),
  crearCurso:  (data: any)           => request<any>("/api/cursos", { method: "POST", body: JSON.stringify(data) }),
  eliminarCurso: (id: number | string) => request<{ ok: boolean }>(`/api/cursos/${id}`, { method: "DELETE" }),
  exportarCursoExcel: async (id: number | string, mes?: number) => {
    const query = mes ? `?mes=${mes}` : "";
    const token = getAuthToken();
    const res = await fetch(`${API_URL}/api/cursos/${id}/exportar${query}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!res.ok) throw new Error(await res.text());

    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="?(.*?)"?$/);

    return {
      blob,
      filename: match?.[1] || `calificaciones-curso-${id}.xlsx`,
    };
  },
  actualizarCursoExcel: async (id: number | string, archivo: File, importarFirmasExcel = false) => {
    const formData = new FormData();
    formData.append("archivo", archivo);
    formData.append("importarFirmasExcel", String(importarFirmasExcel));

    const token = getAuthToken();
    const res = await fetch(`${API_URL}/api/importar/${id}`, {
      method: "POST",
      body: formData,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    const data = await res.json();
    if (!res.ok) throw data;
    return data;
  },
  profesores:  ()                    => request<any[]>("/api/profesores"),
  adminProfesores: () => request<any[]>("/api/admin/profesores"),
  adminProfesor: (id: number | string) => request<any>(`/api/admin/profesores/${id}`),
  adminCrearProfesor: (data: any) =>
    request<any>("/api/admin/profesores", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  adminActualizarProfesor: (id: number | string, data: any) =>
    request<any>(`/api/admin/profesores/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  adminEliminarProfesor: (id: number | string) =>
    request<any>(`/api/admin/profesores/${id}`, {
      method: "DELETE",
    }),
  carreras:    ()                    => request<any[]>("/api/carreras"),
  alumnos:     ()                    => request<any[]>("/api/alumnos"),
  riesgo:      (cursoId: string, mes: number) => request<any[]>(`/api/reportes/riesgo/${cursoId}/${mes}`),
};
