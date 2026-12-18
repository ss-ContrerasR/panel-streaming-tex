/**
 * Caché en memoria del usuario de la sesión.
 *
 * Cada petición autenticada necesita saber quién es el usuario y su rol. Sin
 * caché eso es una consulta a la base por petición (en Vercel + Turso, un viaje
 * de red extra). Guardamos el resultado unos segundos por instancia.
 *
 * Seguridad: cuando un usuario se edita o elimina se llama a `forgetSessionUser`,
 * y en el peor caso (otra instancia serverless) el cambio se aplica al vencer el TTL.
 */
import type { SessionUser } from "../types";

const TTL_MS = 30_000;
const MAX_ENTRIES = 5_000;

const cache = new Map<number, { user: SessionUser; expiresAt: number }>();

export function getCachedSessionUser(id: number): SessionUser | null {
  const entry = cache.get(id);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    cache.delete(id);
    return null;
  }
  return entry.user;
}

export function cacheSessionUser(user: SessionUser) {
  // Límite simple para que la memoria no crezca sin control.
  if (cache.size >= MAX_ENTRIES) cache.clear();
  cache.set(user.id, { user, expiresAt: Date.now() + TTL_MS });
}

export function forgetSessionUser(id: number) {
  cache.delete(id);
}
