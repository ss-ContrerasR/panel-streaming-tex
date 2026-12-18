/**
 * Plugin de autenticación y autorización.
 *
 * - Registra el helper `jwt` para firmar y verificar tokens.
 * - Expone la macro `auth`, que se usa en cada ruta así:
 *
 *     .get("/ruta", ({ user }) => ..., { auth: true })                 // cualquier usuario autenticado
 *     .get("/ruta", ({ user }) => ..., { auth: ["superadmin"] })       // solo ciertos roles
 *
 *   La macro valida el header `Authorization: Bearer <token>`, carga el
 *   usuario desde la base de datos y lo inyecta en el contexto como `user`.
 */
import { Elysia } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { env } from "../config/env";
import { one } from "../db/client";
import { errors } from "../utils/errors";
import type { Role, SessionUser } from "../types";
import { cacheSessionUser, getCachedSessionUser } from "./session-cache";

export const jwtPlugin = jwt({
  name: "jwt",
  secret: env.JWT_SECRET,
  exp: env.JWT_EXPIRES_IN,
});

/**
 * Busca al usuario del token y comprueba que siga pudiendo iniciar sesión.
 * Usa una caché corta en memoria para no consultar la base en cada petición.
 */
async function findSessionUser(id: number): Promise<SessionUser | null> {
  const cached = getCachedSessionUser(id);
  if (cached) return cached;

  const user = await one<SessionUser>(
    `SELECT id, full_name AS fullName, username, email, role
       FROM users
      WHERE id = ? AND password_hash IS NOT NULL`,
    [id],
  );
  if (user) cacheSessionUser(user);
  return user;
}

export const authPlugin = new Elysia({ name: "plugin.auth" }).use(jwtPlugin).macro({
  auth: (roles: true | Role[]) => ({
    detail: { security: [{ bearerAuth: [] }] },
    async resolve({ jwt, headers }) {
      const header = headers.authorization ?? "";
      const token = header.startsWith("Bearer ") ? header.slice(7) : null;
      if (!token) throw errors.unauthorized();

      const payload = await jwt.verify(token);
      if (!payload || !payload.sub) throw errors.unauthorized("Sesión inválida o expirada");

      const user = await findSessionUser(Number(payload.sub));
      if (!user) throw errors.unauthorized("Sesión inválida o expirada");

      if (roles !== true && !roles.includes(user.role)) throw errors.forbidden();

      return { user };
    },
  }),
});
