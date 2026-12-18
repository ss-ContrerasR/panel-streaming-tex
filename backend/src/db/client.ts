/**
 * Cliente de base de datos (libSQL).
 *
 * libSQL es compatible con SQLite: en local usa un archivo (`file:local.db`)
 * y en producción se conecta a Turso por HTTP, lo que lo hace ideal para
 * entornos serverless como Vercel, donde el disco no es persistente.
 *
 * Este módulo expone helpers pequeños (`all`, `one`, `run`) para que los
 * servicios trabajen con objetos planos y tipados en vez de filas crudas.
 */
import { createClient, type InArgs, type InStatement, type ResultSet } from "@libsql/client";
import { env } from "../config/env";

export const db = createClient({
  url: env.DATABASE_URL,
  authToken: env.DATABASE_AUTH_TOKEN,
});

/** Convierte un ResultSet en un arreglo de objetos `{ columna: valor }`. */
function toObjects<T>(result: ResultSet): T[] {
  return result.rows.map((row) => {
    const obj: Record<string, unknown> = {};
    result.columns.forEach((column, index) => {
      const value = row[index];
      // Los enteros grandes llegan como bigint: los pasamos a number para poder serializarlos a JSON.
      obj[column] = typeof value === "bigint" ? Number(value) : value;
    });
    return obj as T;
  });
}

/** Ejecuta una consulta y devuelve todas las filas. */
export async function all<T>(sql: string, args: InArgs = []): Promise<T[]> {
  return toObjects<T>(await db.execute({ sql, args }));
}

/** Ejecuta una consulta y devuelve la primera fila (o `null`). */
export async function one<T>(sql: string, args: InArgs = []): Promise<T | null> {
  return (await all<T>(sql, args))[0] ?? null;
}

/** Ejecuta una sentencia de escritura y devuelve filas afectadas e id insertado. */
export async function run(sql: string, args: InArgs = []) {
  const result = await db.execute({ sql, args });
  return {
    rowsAffected: result.rowsAffected,
    lastInsertId: result.lastInsertRowid !== undefined ? Number(result.lastInsertRowid) : null,
  };
}

/**
 * Ejecuta varias consultas de lectura en UN SOLO viaje a la base de datos.
 * En Turso (producción) cada viaje es una petición HTTP, así que agrupar
 * consultas reduce mucho la latencia.
 *
 * @example const [[{ total }], rows] = await batchRead<[{ total: number }[], User[]]>([countSql, pageSql])
 */
export async function batchRead<T extends unknown[][]>(statements: InStatement[]): Promise<T> {
  const results = await db.batch(statements, "read");
  return results.map((r) => toObjects(r)) as T;
}

/** Ejecuta varias sentencias de escritura en una sola transacción. */
export async function transaction(statements: InStatement[]) {
  if (statements.length === 0) return;
  await db.batch(statements, "write");
}

/** Genera la lista de placeholders `?, ?, ?` para cláusulas `IN (...)`. */
export function placeholders(count: number): string {
  return Array.from({ length: count }, () => "?").join(", ");
}
