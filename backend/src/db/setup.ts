/**
 * Creación del esquema y datos iniciales.
 *
 * Se ejecuta de forma perezosa (la primera vez que llega una petición) y solo
 * una vez por instancia. Todas las sentencias son idempotentes
 * (`IF NOT EXISTS`), así que es seguro ejecutarlas en cada arranque, también
 * en Vercel, donde cada función puede iniciar en frío.
 */
import { db, one, run } from "./client";
import { env } from "../config/env";
import { hashPassword } from "../utils/password";

const SCHEMA = `
-- Personas del sistema. Solo las que tienen password_hash pueden iniciar sesión.
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT    NOT NULL,
  username      TEXT    UNIQUE,
  email         TEXT    UNIQUE,
  phone         TEXT,
  whatsapp      TEXT,
  role          TEXT    NOT NULL DEFAULT 'client' CHECK (role IN ('superadmin', 'admin', 'client')),
  password_hash TEXT,
  created_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL
);
-- Índices pensados para miles de usuarios:
--  · listado ordenado por fecha (superadmin) y por creador + fecha (admin/cliente)
--  · login por teléfono (email y username ya tienen índice por ser UNIQUE)
DROP INDEX IF EXISTS idx_users_created_by;
CREATE INDEX IF NOT EXISTS idx_users_creator_date ON users(created_by, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);

-- Cuentas (correos) registradas en el sistema. El correo es único.
CREATE TABLE IF NOT EXISTS accounts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  email      TEXT    NOT NULL UNIQUE,
  created_at TEXT    NOT NULL
);

-- Relación muchos a muchos: una cuenta puede estar en varios usuarios,
-- pero un usuario no puede tener la misma cuenta dos veces (PRIMARY KEY compuesta).
CREATE TABLE IF NOT EXISTS account_assignments (
  account_id  INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assigned_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT    NOT NULL,
  PRIMARY KEY (account_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_assignments_user ON account_assignments(user_id);

-- Movimientos financieros: inversiones (gastos) e ingresos (ganancias).
CREATE TABLE IF NOT EXISTS finance_movements (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  type        TEXT    NOT NULL CHECK (type IN ('investment', 'income')),
  amount      REAL    NOT NULL CHECK (amount > 0),
  description TEXT,
  occurred_on TEXT    NOT NULL, -- Formato YYYY-MM-DD
  created_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT    NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_finance_occurred_on ON finance_movements(occurred_on);
`;

/** Crea el superadministrador si todavía no existe ninguno. */
async function seedSuperadmin() {
  const existing = await one<{ id: number }>("SELECT id FROM users WHERE role = 'superadmin' LIMIT 1");
  if (existing) return;

  if (!env.SUPERADMIN_EMAIL || !env.SUPERADMIN_PASSWORD) {
    console.warn("⚠️  Define SUPERADMIN_EMAIL y SUPERADMIN_PASSWORD para crear el superadministrador.");
    return;
  }

  const now = new Date().toISOString();
  await run(
    `INSERT INTO users (full_name, username, email, role, password_hash, created_at, updated_at)
     VALUES (?, ?, ?, 'superadmin', ?, ?, ?)`,
    [env.SUPERADMIN_NAME, "superadmin", env.SUPERADMIN_EMAIL, await hashPassword(env.SUPERADMIN_PASSWORD), now, now],
  );
  console.log(`✅ Superadministrador creado: ${env.SUPERADMIN_EMAIL}`);
}

let setupPromise: Promise<void> | null = null;

/**
 * Garantiza que el esquema exista y que haya superadministrador.
 * Memoriza la promesa para que solo se ejecute una vez por instancia.
 */
export function ensureDatabase(): Promise<void> {
  if (!setupPromise) {
    setupPromise = (async () => {
      await db.executeMultiple(SCHEMA);
      await seedSuperadmin();
      // Actualiza las estadísticas que SQLite usa para elegir índices (barato; recomendado al iniciar).
      await db.execute("PRAGMA optimize").catch(() => undefined);
    })().catch((error) => {
      // Si falla, permitimos reintentar en la siguiente petición.
      setupPromise = null;
      throw error;
    });
  }
  return setupPromise;
}
