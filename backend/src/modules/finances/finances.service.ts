/**
 * Finanzas: registro de inversiones (gastos) e ingresos (ganancias) y su resumen.
 * Solo el superadmin tiene acceso a este módulo.
 */
import { all, one, run } from "../../db/client";
import { errors } from "../../utils/errors";
import { currentMonth, currentYear, previousMonth } from "../../utils/dates";
import { paginate, type Pagination, type SessionUser } from "../../types";

export type MovementType = "investment" | "income";

const MONTH_LABELS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

/** Redondea a 2 decimales para evitar errores de coma flotante en la respuesta. */
const round = (value: number) => Math.round(value * 100) / 100;

/** Resumen financiero: mes, año, total, comparación con el mes anterior y serie mensual. */
export async function getSummary() {
  const month = currentMonth();
  const year = currentYear();
  const prev = previousMonth();

  const rows = await all<{ type: MovementType; month: number; prev: number; year: number; total: number; count: number }>(
    `SELECT type,
            SUM(CASE WHEN substr(occurred_on, 1, 7) = ? THEN amount ELSE 0 END) AS month,
            SUM(CASE WHEN substr(occurred_on, 1, 7) = ? THEN amount ELSE 0 END) AS prev,
            SUM(CASE WHEN substr(occurred_on, 1, 4) = ? THEN amount ELSE 0 END) AS year,
            SUM(amount) AS total,
            COUNT(*) AS count
       FROM finance_movements
      GROUP BY type`,
    [month, prev, year],
  );

  const pick = (type: MovementType) => {
    const row = rows.find((r) => r.type === type);
    return {
      month: round(row?.month ?? 0),
      previousMonth: round(row?.prev ?? 0),
      year: round(row?.year ?? 0),
      total: round(row?.total ?? 0),
    };
  };
  const investment = pick("investment");
  const income = pick("income");

  // Serie de los 12 meses del año actual para la gráfica.
  const monthlyRows = await all<{ m: string; type: MovementType; amount: number }>(
    `SELECT substr(occurred_on, 6, 2) AS m, type, SUM(amount) AS amount
       FROM finance_movements
      WHERE substr(occurred_on, 1, 4) = ?
      GROUP BY m, type`,
    [year],
  );
  const monthly = MONTH_LABELS.map((label, index) => {
    const m = String(index + 1).padStart(2, "0");
    const value = (type: MovementType) => round(monthlyRows.find((r) => r.m === m && r.type === type)?.amount ?? 0);
    return { month: m, label, investment: value("investment"), income: value("income") };
  });

  return {
    period: { month, year },
    investment,
    income,
    net: {
      month: round(income.month - investment.month),
      year: round(income.year - investment.year),
      total: round(income.total - investment.total),
    },
    /** Retorno sobre la inversión total en %. `null` si aún no hay inversión. */
    roi: investment.total > 0 ? round(((income.total - investment.total) / investment.total) * 100) : null,
    movementsCount: rows.reduce((acc, r) => acc + Number(r.count), 0),
    monthly,
  };
}

export async function listMovements(query: Pagination & { type?: MovementType }) {
  const where = query.type ? "WHERE type = ?" : "";
  const args = query.type ? [query.type] : [];

  const total = (await one<{ total: number }>(`SELECT COUNT(*) AS total FROM finance_movements ${where}`, args))?.total ?? 0;
  const data = await all<{
    id: number;
    type: MovementType;
    amount: number;
    description: string | null;
    occurredOn: string;
    createdAt: string;
  }>(
    `SELECT id, type, amount, description, occurred_on AS occurredOn, created_at AS createdAt
       FROM finance_movements ${where}
      ORDER BY occurred_on DESC, id DESC
      LIMIT ? OFFSET ?`,
    [...args, query.pageSize, (query.page - 1) * query.pageSize],
  );
  return paginate(data, total, query);
}

export async function createMovement(
  actor: SessionUser,
  input: { type: MovementType; amount: number; description?: string | null; occurredOn: string },
) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.occurredOn)) throw errors.badRequest("La fecha debe tener formato YYYY-MM-DD");

  const { lastInsertId } = await run(
    `INSERT INTO finance_movements (type, amount, description, occurred_on, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [input.type, input.amount, input.description?.trim() || null, input.occurredOn, actor.id, new Date().toISOString()],
  );
  return { id: lastInsertId!, ...input, description: input.description?.trim() || null };
}

export async function deleteMovement(id: number) {
  const { rowsAffected } = await run("DELETE FROM finance_movements WHERE id = ?", [id]);
  if (rowsAffected === 0) throw errors.notFound("Movimiento no encontrado");
  return { id, deleted: true };
}
