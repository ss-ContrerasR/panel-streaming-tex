/**
 * Configuración centralizada leída desde variables de entorno.
 *
 * Bun carga automáticamente el archivo `.env` en desarrollo.
 * En Vercel las variables se definen en Project Settings → Environment Variables.
 */

const isProduction = process.env.NODE_ENV === "production";

/** Lee una variable de entorno y devuelve `fallback` si no existe o está vacía. */
function read(name: string, fallback = ""): string {
  const value = process.env[name];
  return value && value.trim() !== "" ? value.trim() : fallback;
}

export const env = {
  isProduction,
  PORT: Number(read("PORT", "4000")),

  /** URL de libSQL: `file:local.db` en local o `libsql://...turso.io` en producción. */
  DATABASE_URL: read("DATABASE_URL", "file:local.db"),
  DATABASE_AUTH_TOKEN: read("DATABASE_AUTH_TOKEN") || undefined,

  JWT_SECRET: read("JWT_SECRET", "dev-secret-cambia-esto"),
  /** Duración de la sesión. */
  JWT_EXPIRES_IN: "7d",

  /** Orígenes permitidos por CORS (lista separada por comas o "*"). */
  CORS_ORIGIN: read("CORS_ORIGIN", "*"),

  SUPERADMIN_NAME: read("SUPERADMIN_NAME", "Super Administrador"),
  SUPERADMIN_EMAIL: read("SUPERADMIN_EMAIL").toLowerCase(),
  SUPERADMIN_PASSWORD: read("SUPERADMIN_PASSWORD"),
} as const;

if (isProduction && env.JWT_SECRET === "dev-secret-cambia-esto") {
  console.warn("⚠️  JWT_SECRET no está definido: define uno seguro en producción.");
}
