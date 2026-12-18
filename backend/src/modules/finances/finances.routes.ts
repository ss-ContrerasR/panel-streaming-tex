/**
 * Endpoints de finanzas (solo superadmin).
 */
import { Elysia, t } from "elysia";
import { authPlugin } from "../../plugins/auth";
import { normalizePagination } from "../../types";
import { IdParamsSchema } from "../users/users.model";
import * as service from "./finances.service";

const MovementTypeSchema = t.Union([t.Literal("investment"), t.Literal("income")], {
  description: "investment = inversión/gasto, income = ingreso/ganancia",
});

const PeriodValuesSchema = t.Object({
  month: t.Number(),
  previousMonth: t.Number(),
  year: t.Number(),
  total: t.Number(),
});

const MovementSchema = t.Object({
  id: t.Number(),
  type: MovementTypeSchema,
  amount: t.Number(),
  description: t.Nullable(t.String()),
  occurredOn: t.String(),
  createdAt: t.Optional(t.String()),
});

export const financesRoutes = new Elysia({ prefix: "/finances", tags: ["Finanzas"] })
  .use(authPlugin)

  .get("/summary", () => service.getSummary(), {
    auth: ["superadmin"],
    response: t.Object({
      period: t.Object({ month: t.String(), year: t.String() }),
      investment: PeriodValuesSchema,
      income: PeriodValuesSchema,
      net: t.Object({ month: t.Number(), year: t.Number(), total: t.Number() }),
      roi: t.Nullable(t.Number({ description: "Retorno sobre la inversión total (%)" })),
      movementsCount: t.Number(),
      monthly: t.Array(
        t.Object({ month: t.String(), label: t.String(), investment: t.Number(), income: t.Number() }),
      ),
    }),
    detail: {
      summary: "Resumen financiero",
      description: "Inversión y ganancias del mes, del año y totales, utilidad neta, ROI y serie mensual.",
    },
  })

  .get(
    "/movements",
    ({ query }) => service.listMovements({ ...normalizePagination(query.page, query.pageSize), type: query.type }),
    {
      auth: ["superadmin"],
      query: t.Object({
        type: t.Optional(MovementTypeSchema),
        page: t.Optional(t.Numeric({ minimum: 1, default: 1 })),
        pageSize: t.Optional(t.Numeric({ minimum: 1, maximum: 100, default: 10 })),
      }),
      response: t.Object({
        data: t.Array(MovementSchema),
        meta: t.Object({ page: t.Number(), pageSize: t.Number(), total: t.Number(), totalPages: t.Number() }),
      }),
      detail: { summary: "Listar movimientos" },
    },
  )

  .post("/movements", async ({ user, body, status }) => status(201, await service.createMovement(user, body)), {
    auth: ["superadmin"],
    body: t.Object({
      type: MovementTypeSchema,
      amount: t.Number({ exclusiveMinimum: 0, examples: [150000] }),
      description: t.Optional(t.Nullable(t.String({ examples: ["Compra de 10 cuentas"] }))),
      occurredOn: t.String({ description: "Fecha del movimiento (YYYY-MM-DD)", examples: ["2026-12-18"] }),
    }),
    response: { 201: MovementSchema },
    detail: { summary: "Registrar movimiento" },
  })

  .delete("/movements/:id", ({ params }) => service.deleteMovement(params.id), {
    auth: ["superadmin"],
    params: IdParamsSchema,
    response: t.Object({ id: t.Number(), deleted: t.Boolean() }),
    detail: { summary: "Eliminar movimiento" },
  });
