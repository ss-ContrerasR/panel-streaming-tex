/**
 * Endpoints de usuarios: CRUD, registro con credenciales y reseteo de contraseña.
 */
import { Elysia, t } from "elysia";
import { authPlugin } from "../../plugins/auth";
import { normalizePagination } from "../../types";
import * as service from "./users.service";
import {
  CreateUserSchema,
  CredentialsSchema,
  IdParamsSchema,
  ListUsersQuerySchema,
  PaginatedUsersSchema,
  UpdateUserSchema,
  UserDetailSchema,
  UserSchema,
} from "./users.model";

export const usersRoutes = new Elysia({ prefix: "/users", tags: ["Usuarios"] })
  .use(authPlugin)

  .get(
    "/",
    ({ user, query }) =>
      service.listUsers(user, {
        ...normalizePagination(query.page, query.pageSize),
        search: query.search,
        role: query.role,
      }),
    {
      auth: true,
      query: ListUsersQuerySchema,
      response: PaginatedUsersSchema,
      detail: {
        summary: "Listar usuarios",
        description:
          "Lista paginada con buscador. El superadmin ve todos los usuarios; admin y cliente solo los que ellos crearon.",
      },
    },
  )

  .get("/:id", ({ user, params }) => service.getUserDetail(user, params.id), {
    auth: true,
    params: IdParamsSchema,
    response: UserDetailSchema,
    detail: { summary: "Detalle de usuario", description: "Incluye cuentas asociadas y usuarios creados por él." },
  })

  .post("/", async ({ user, body, status }) => status(201, await service.createUser(user, body)), {
    auth: true,
    body: CreateUserSchema,
    response: { 201: UserSchema },
    detail: {
      summary: "Crear usuario",
      description: "Solo el nombre es obligatorio. Solo el superadmin puede elegir el rol (por defecto: client).",
    },
  })

  .post(
    "/register",
    async ({ user, body, status }) => status(201, await service.registerUser(user, body)),
    {
      auth: ["superadmin"],
      body: CreateUserSchema,
      response: { 201: t.Object({ user: UserSchema, credentials: CredentialsSchema }) },
      detail: {
        summary: "Registrar usuario con acceso al panel",
        description:
          "Solo superadmin. Genera un nombre de usuario y una contraseña aleatoria de 15 caracteres que se devuelve una única vez.",
      },
    },
  )

  .patch("/:id", ({ user, params, body }) => service.updateUser(user, params.id, body), {
    auth: true,
    params: IdParamsSchema,
    body: UpdateUserSchema,
    response: UserSchema,
    detail: {
      summary: "Actualizar usuario",
      description: "Rol, nombre de usuario y contraseña solo pueden ser modificados por el superadmin.",
    },
  })

  .post("/:id/reset-password", ({ user, params }) => service.resetPassword(user, params.id), {
    auth: ["superadmin"],
    params: IdParamsSchema,
    response: t.Object({ user: UserSchema, credentials: CredentialsSchema }),
    detail: { summary: "Generar nueva contraseña", description: "Solo superadmin. Devuelve la nueva contraseña una vez." },
  })

  .delete("/:id", ({ user, params }) => service.deleteUser(user, params.id), {
    auth: true,
    params: IdParamsSchema,
    response: t.Object({ id: t.Number(), deleted: t.Boolean() }),
    detail: { summary: "Eliminar usuario", description: "Elimina el usuario y sus asociaciones de cuentas." },
  });
