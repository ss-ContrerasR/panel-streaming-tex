/**
 * Utilidades de fechas.
 *
 * Los servidores (y Vercel) trabajan en UTC; para que "este mes" coincida con
 * el calendario del negocio calculamos las fechas en la zona horaria configurada.
 */
const TIME_ZONE = process.env.APP_TIMEZONE || "America/Bogota";

/** Fecha actual en formato YYYY-MM-DD según la zona horaria del negocio. */
export function today(): string {
  // El locale en-CA formatea las fechas como YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
}

/** Mes actual en formato YYYY-MM. */
export function currentMonth(): string {
  return today().slice(0, 7);
}

/** Año actual en formato YYYY. */
export function currentYear(): string {
  return today().slice(0, 4);
}

/** Mes anterior al actual en formato YYYY-MM. */
export function previousMonth(): string {
  const [year, month] = currentMonth().split("-").map(Number) as [number, number];
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, "0")}`;
}

/**
 * Rango [inicio, fin) del mes actual en formato ISO ("2026-12-01" → "2027-01-01").
 * Comparar `created_at >= inicio AND created_at < fin` permite usar índices,
 * a diferencia de `substr(created_at, ...)`.
 */
export function currentMonthRange(): [string, string] {
  const [year, month] = currentMonth().split("-").map(Number) as [number, number];
  const next = month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, "0")}`;
  return [`${currentMonth()}-01`, `${next}-01`];
}
