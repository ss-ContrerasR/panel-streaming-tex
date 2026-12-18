/**
 * Cliente HTTP del panel.
 *
 * Todas las peticiones van a `/api/...`, que Next.js reenvía al backend
 * (ver `rewrites` en next.config.ts). Así el navegador siempre habla con el
 * mismo dominio: no hay problemas de CORS ni en local ni en Vercel.
 */
import type {
  Account,
  AccountRef,
  AssignResult,
  AssignableRole,
  Credentials,
  FinanceSummary,
  Movement,
  MovementType,
  Paginated,
  Role,
  SessionUser,
  StatsOverview,
  User,
  UserDetail,
} from "./types";

const API_BASE = "/api";
export const TOKEN_KEY = "streaming-panel.token";

/** Evento que se emite cuando la sesión expira (401) para que el AuthProvider cierre sesión. */
export const SESSION_EXPIRED_EVENT = "streaming-panel:session-expired";

/** Error con el mensaje legible que devuelve la API (`{ message }`). */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Query = Record<string, string | number | undefined | null>;

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
}

function buildUrl(path: string, query?: Query) {
  const params = new URLSearchParams();
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  });
  const qs = params.toString();
  return `${API_BASE}${path}${qs ? `?${qs}` : ""}`;
}

/** Petición genérica: añade el token, serializa JSON y normaliza los errores. */
async function request<T>(path: string, { method = "GET", body, query }: RequestOptions = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "No se pudo conectar con el servidor. ¿Está encendido el backend?");
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && token) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    const message = (data && typeof data === "object" && "message" in data && String(data.message)) || "Ocurrió un error inesperado";
    throw new ApiError(response.status, message);
  }
  return data as T;
}

/** Extrae un mensaje legible de cualquier error. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Ocurrió un error inesperado";
}

/* ───────────────────────── Endpoints agrupados por módulo ───────────────────────── */

export interface UserPayload {
  fullName?: string;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  role?: AssignableRole;
  username?: string | null;
  password?: string | null;
}

export const api = {
  auth: {
    login: (identifier: string, password: string) =>
      request<{ token: string; user: SessionUser }>("/auth/login", { method: "POST", body: { identifier, password } }),
    me: () => request<SessionUser>("/auth/me"),
  },

  users: {
    list: (query: { search?: string; page?: number; pageSize?: number; role?: Role }) =>
      request<Paginated<User>>("/users", { query }),
    get: (id: number) => request<UserDetail>(`/users/${id}`),
    create: (body: UserPayload) => request<User>("/users", { method: "POST", body }),
    register: (body: UserPayload) =>
      request<{ user: User; credentials: Credentials }>("/users/register", { method: "POST", body }),
    update: (id: number, body: UserPayload) => request<User>(`/users/${id}`, { method: "PATCH", body }),
    resetPassword: (id: number) =>
      request<{ user: User; credentials: Credentials }>(`/users/${id}/reset-password`, { method: "POST" }),
    remove: (id: number) => request<{ id: number }>(`/users/${id}`, { method: "DELETE" }),
  },

  accounts: {
    list: (query: { search?: string; page?: number; pageSize?: number }) =>
      request<Paginated<Account>>("/accounts", { query }),
    options: (search?: string) => request<AccountRef[]>("/accounts/options", { query: { search } }),
    assign: (userId: number, emails: string) =>
      request<AssignResult>("/accounts/assign", { method: "POST", body: { userId, emails } }),
    unassign: (userId: number, accountIds: number[]) =>
      request<{ removed: number }>("/accounts/unassign", { method: "POST", body: { userId, accountIds } }),
    remove: (id: number) => request<{ id: number }>(`/accounts/${id}`, { method: "DELETE" }),
  },

  stats: {
    overview: () => request<StatsOverview>("/stats/overview"),
  },

  finances: {
    summary: () => request<FinanceSummary>("/finances/summary"),
    movements: (query: { page?: number; pageSize?: number; type?: MovementType }) =>
      request<Paginated<Movement>>("/finances/movements", { query }),
    create: (body: { type: MovementType; amount: number; description?: string | null; occurredOn: string }) =>
      request<Movement>("/finances/movements", { method: "POST", body }),
    remove: (id: number) => request<{ id: number }>(`/finances/movements/${id}`, { method: "DELETE" }),
  },
};
