/**
 * Funciones de formato reutilizables (moneda, fechas, roles, iniciales).
 */
import type { Role } from "./types";

const currencyFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

/** Formatea un número como pesos colombianos: 150000 → "$ 150.000". */
export function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

/** Formatea una fecha ISO o YYYY-MM-DD como "18 dic 2026". */
export function formatDate(value: string): string {
  // Las fechas sin hora se interpretan como locales para que no cambien de día.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return date.toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" });
}

/** Fecha de hoy en formato YYYY-MM-DD (zona horaria local). */
export function todayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export const ROLE_LABELS: Record<Role, string> = {
  superadmin: "Superadmin",
  admin: "Administrador",
  client: "Cliente",
};

/** "Pepito Pérez Gómez" → "PP" */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

/** Enlace de WhatsApp a partir de un número (asume Colombia +57 si no trae indicativo). */
export function whatsappLink(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const withCountry = digits.length === 10 ? `57${digits}` : digits;
  return `https://wa.me/${withCountry}`;
}
