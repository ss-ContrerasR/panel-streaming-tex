/**
 * Endpoints de cuentas: listado, asignación a usuarios y eliminación.
 */
import { Elysia, t } from "elysia";
import { authPlugin } from "../../plugins/auth";
import { normalizePagination } from "../../types";
import { IdParamsSchema, RoleSchema } from "../users/users.model";
import * as service from "./accounts.service";

const AccountSchema = t.Object({
  id: t.Number(),
  email: t.String(),
  createdAt: t.String(),
  users: t.Array(
    t.Object({
      id: t.Number(),
      fullName: t.String(),
      role: RoleSchema,
      email: t.Nullable(t.String()),
      phone: t.Nullable(t.String()),
      whatsapp: t.Nullable(t.String()),
    }),
  ),
});

export const accountsRoutes = new Elysia({ prefix: "/accounts", tags: ["Cuentas"] })
  .use(authPlugin)

  .get(
    "/",
    ({ user, query }) =>
      service.listAccounts(user, { ...normalizePagination(query.page, query.pageSize), search: query.search }),
    {
      auth: true,
      query: t.Object({
        search: t.Optional(t.String({ description: "Busca por correo de la cuenta o por datos del usuario asociado" })),
        page: t.Optional(t.Numeric({ minimum: 1, default: 1 })),
        pageSize: t.Optional(t.Numeric({ minimum: 1, maximum: 100, default: 10 })),
      }),
      response: t.Object({
        data: t.Array(AccountSchema),
        meta: t.Object({ page: t.Number(), pageSize: t.Number(), total: t.Number(), totalPages: t.Number() }),
      }),
      detail: {
        summary: "Listar cuentas",
        description:
          "Superadmin: todas las cuentas. Admin/cliente: solo las que el superadmin le asignó, con sus usuarios asociados.",
      },
    },
  )

  .get("/options", ({ user, query }) => service.accountOptions(user, query.search), {
    auth: true,
    query: t.Object({ search: t.Optional(t.String()) }),
    response: t.Array(t.Object({ id: t.Number(), email: t.String() })),
    detail: { summary: "Cuentas disponibles para asignar", description: "Lista corta (máx. 200) para selectores." },
  })

  .post("/assign", ({ user, body }) => service.assignAccounts(user, body), {
    auth: true,
    body: t.Object({
      userId: t.Number({ minimum: 1 }),
      emails: t.String({
        minLength: 1,
        description: "Correos separados por comas, espacios o saltos de línea (o mezclados)",
        examples: ["test@123.com test2@321.com, test3@231.com"],
      }),
    }),
    response: t.Object({
      assigned: t.Array(t.String(), { description: "Cuentas asignadas ahora" }),
      alreadyAssigned: t.Array(t.String(), { description: "Ya estaban asignadas a ese usuario" }),
      invalid: t.Array(t.String(), { description: "Textos que no son correos válidos" }),
      duplicated: t.Array(t.String(), { description: "Repetidos en el mismo texto" }),
      notAllowed: t.Array(t.String(), { description: "Cuentas que no tienes disponibles para asignar" }),
    }),
    detail: {
      summary: "Asignar cuentas a un usuario",
      description:
        "El superadmin crea las cuentas que no existan. Admin/cliente solo pueden asignar cuentas de su bolsa a usuarios que ellos crearon.",
    },
  })

  .post("/unassign", ({ user, body }) => service.unassignAccounts(user, body), {
    auth: true,
    body: t.Object({
      userId: t.Number({ minimum: 1 }),
      accountIds: t.Array(t.Number({ minimum: 1 }), { description: "IDs de las cuentas a desasociar" }),
    }),
    response: t.Object({ removed: t.Number() }),
    detail: { summary: "Quitar cuentas de un usuario" },
  })

  .delete("/:id", ({ params }) => service.deleteAccount(params.id), {
    auth: ["superadmin"],
    params: IdParamsSchema,
    response: t.Object({ id: t.Number(), deleted: t.Boolean() }),
    detail: { summary: "Eliminar cuenta", description: "Solo superadmin. Elimina la cuenta y todas sus asociaciones." },
  });
