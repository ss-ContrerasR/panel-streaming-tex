/**
 * Endpoints de autenticación: inicio de sesión y perfil de la sesión actual.
 */
import { Elysia, t } from "elysia";
import { authPlugin } from "../../plugins/auth";
import { one } from "../../db/client";
import { errors } from "../../utils/errors";
import { verifyPassword } from "../../utils/password";
import { RoleSchema } from "../users/users.model";
import type { Role } from "../../types";

const SessionUserSchema = t.Object({
  id: t.Number(),
  fullName: t.String(),
  username: t.Nullable(t.String()),
  email: t.Nullable(t.String()),
  role: RoleSchema,
});

export const authRoutes = new Elysia({ prefix: "/auth", tags: ["Autenticación"] })
  .use(authPlugin)

  .post(
    "/login",
    async ({ body, jwt }) => {
      const identifier = body.identifier.trim().toLowerCase();

      // Se puede entrar con correo, nombre de usuario o número de teléfono.
      const user = await one<{
        id: number;
        fullName: string;
        username: string | null;
        email: string | null;
        role: Role;
        passwordHash: string | null;
      }>(
        `SELECT id, full_name AS fullName, username, email, role, password_hash AS passwordHash
           FROM users
          WHERE email = ? OR username = ? OR phone = ?
          LIMIT 1`,
        [identifier, identifier, identifier],
      );

      // Mismo mensaje en todos los casos para no revelar qué usuarios existen.
      const invalid = errors.unauthorized("Credenciales incorrectas");
      if (!user?.passwordHash) throw invalid;
      if (!(await verifyPassword(body.password, user.passwordHash))) throw invalid;

      const { passwordHash: _omit, ...sessionUser } = user;
      const token = await jwt.sign({ sub: String(user.id), role: user.role });
      return { token, user: sessionUser };
    },
    {
      body: t.Object({
        identifier: t.String({
          minLength: 1,
          description: "Correo, nombre de usuario o teléfono",
          examples: ["correo@ejemplo.com"],
        }),
        password: t.String({ minLength: 1, examples: ["••••••••"] }),
      }),
      response: t.Object({ token: t.String({ description: "JWT para el header Authorization" }), user: SessionUserSchema }),
      detail: {
        summary: "Iniciar sesión",
        description: "Devuelve un JWT válido por 7 días. Úsalo como `Authorization: Bearer <token>`.",
      },
    },
  )

  .get("/me", ({ user }) => user, {
    auth: true,
    response: SessionUserSchema,
    detail: { summary: "Usuario de la sesión actual" },
  });
