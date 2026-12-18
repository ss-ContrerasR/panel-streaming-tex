/**
 * Tipos de dominio compartidos por todo el backend.
 */

/** Roles del sistema. Solo existe un `superadmin` (creado desde variables de entorno). */
export const ROLES = ["superadmin", "admin", "client"] as const;
export type Role = (typeof ROLES)[number];

/** Roles que se pueden asignar desde el panel (nunca se puede crear otro superadmin). */
export const ASSIGNABLE_ROLES = ["admin", "client"] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

/** Usuario autenticado que realiza la petición. */
export interface SessionUser {
  id: number;
  fullName: string;
  username: string | null;
  email: string | null;
  role: Role;
}

/** Parámetros de paginación normalizados. */
export interface Pagination {
  page: number;
  pageSize: number;
}

/** Respuesta paginada estándar. */
export interface Paginated<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}

/** Construye la respuesta paginada. */
export function paginate<T>(data: T[], total: number, { page, pageSize }: Pagination): Paginated<T> {
  return { data, meta: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) } };
}

/** Normaliza page/pageSize recibidos por query string. */
export function normalizePagination(page?: number, pageSize?: number): Pagination {
  return {
    page: Math.max(1, Math.floor(page ?? 1)),
    pageSize: Math.min(100, Math.max(1, Math.floor(pageSize ?? 10))),
  };
}
