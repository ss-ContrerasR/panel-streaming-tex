/**
 * Tipos que reflejan las respuestas de la API (ver Swagger en el backend: /swagger).
 */

export type Role = "superadmin" | "admin" | "client";
export type AssignableRole = Exclude<Role, "superadmin">;

export interface SessionUser {
  id: number;
  fullName: string;
  username: string | null;
  email: string | null;
  role: Role;
}

export interface AccountRef {
  id: number;
  email: string;
}

export interface User {
  id: number;
  fullName: string;
  username: string | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  role: Role;
  canLogin: boolean;
  createdBy: { id: number; fullName: string } | null;
  createdCount: number;
  accounts: AccountRef[];
  createdAt: string;
  updatedAt: string;
}

export interface UserDetail extends User {
  createdUsers: { id: number; fullName: string; role: Role; phone: string | null; accountsCount: number }[];
}

export interface AccountUser {
  id: number;
  fullName: string;
  role: Role;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
}

export interface Account {
  id: number;
  email: string;
  createdAt: string;
  users: AccountUser[];
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface Credentials {
  username: string;
  email: string | null;
  password: string;
}

export interface AssignResult {
  assigned: string[];
  alreadyAssigned: string[];
  invalid: string[];
  duplicated: string[];
  notAllowed: string[];
}

export interface StatsOverview {
  totalAccounts: number;
  assignedAccounts: number;
  unassignedAccounts: number;
  totalUsers: number;
  admins: number;
  clients: number;
  panelUsers: number;
  usersWithAccounts: number;
  newUsersThisMonth: number;
}

export type MovementType = "investment" | "income";

export interface FinancePeriod {
  month: number;
  previousMonth: number;
  year: number;
  total: number;
}

export interface FinanceSummary {
  period: { month: string; year: string };
  investment: FinancePeriod;
  income: FinancePeriod;
  net: { month: number; year: number; total: number };
  roi: number | null;
  movementsCount: number;
  monthly: { month: string; label: string; investment: number; income: number }[];
}

export interface Movement {
  id: number;
  type: MovementType;
  amount: number;
  description: string | null;
  occurredOn: string;
  createdAt?: string;
}

/** Datos del formulario de usuario (crear / editar). */
export interface UserFormValues {
  fullName: string;
  email: string;
  phone: string;
  whatsapp: string;
  role: AssignableRole;
}
