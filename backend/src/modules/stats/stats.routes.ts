/**
 * Estadísticas generales del panel (tarjetas de la vista "General").
 * Los números se calculan según lo que el usuario puede ver:
 *  - superadmin: todo el sistema.
 *  - admin / client: su bolsa de cuentas y los usuarios que creó.
 */
import { Elysia, t } from "elysia";
import { authPlugin } from "../../plugins/auth";
import { one } from "../../db/client";
import { currentMonthRange } from "../../utils/dates";
import type { SessionUser } from "../../types";

async function overview(actor: SessionUser) {
  const [from, to] = currentMonthRange();

  if (actor.role === "superadmin") {
    const row = await one<Record<string, number>>(
      `SELECT
         (SELECT COUNT(*) FROM accounts) AS totalAccounts,
         (SELECT COUNT(DISTINCT account_id) FROM account_assignments) AS assignedAccounts,
         (SELECT COUNT(*) FROM users WHERE role <> 'superadmin') AS totalUsers,
         (SELECT COUNT(*) FROM users WHERE role = 'admin') AS admins,
         (SELECT COUNT(*) FROM users WHERE role = 'client') AS clients,
         (SELECT COUNT(*) FROM users WHERE role <> 'superadmin' AND password_hash IS NOT NULL) AS panelUsers,
         (SELECT COUNT(DISTINCT user_id) FROM account_assignments) AS usersWithAccounts,
         (SELECT COUNT(*) FROM users WHERE role <> 'superadmin' AND created_at >= ? AND created_at < ?) AS newUsersThisMonth`,
      [from, to],
    );
    return normalize(row);
  }

  // admin / client: solo su bolsa y sus usuarios.
  const row = await one<Record<string, number>>(
    `SELECT
       (SELECT COUNT(*) FROM account_assignments WHERE user_id = :me) AS totalAccounts,
       (SELECT COUNT(DISTINCT aa.account_id) FROM account_assignments aa JOIN users u ON u.id = aa.user_id
         WHERE u.created_by = :me
           AND aa.account_id IN (SELECT account_id FROM account_assignments WHERE user_id = :me)) AS assignedAccounts,
       (SELECT COUNT(*) FROM users WHERE created_by = :me) AS totalUsers,
       (SELECT COUNT(*) FROM users WHERE created_by = :me AND role = 'admin') AS admins,
       (SELECT COUNT(*) FROM users WHERE created_by = :me AND role = 'client') AS clients,
       (SELECT COUNT(*) FROM users WHERE created_by = :me AND password_hash IS NOT NULL) AS panelUsers,
       (SELECT COUNT(DISTINCT aa.user_id) FROM account_assignments aa JOIN users u ON u.id = aa.user_id
         WHERE u.created_by = :me) AS usersWithAccounts,
       (SELECT COUNT(*) FROM users WHERE created_by = :me AND created_at >= :from AND created_at < :to) AS newUsersThisMonth`,
    { me: actor.id, from, to },
  );
  return normalize(row);
}

/** Asegura que todos los campos sean números (0 si no hay datos). */
function normalize(row: Record<string, number> | null) {
  const n = (key: string) => Number(row?.[key] ?? 0);
  const totalAccounts = n("totalAccounts");
  const assignedAccounts = n("assignedAccounts");
  return {
    totalAccounts,
    assignedAccounts,
    unassignedAccounts: Math.max(0, totalAccounts - assignedAccounts),
    totalUsers: n("totalUsers"),
    admins: n("admins"),
    clients: n("clients"),
    panelUsers: n("panelUsers"),
    usersWithAccounts: n("usersWithAccounts"),
    newUsersThisMonth: n("newUsersThisMonth"),
  };
}

export const statsRoutes = new Elysia({ prefix: "/stats", tags: ["Estadísticas"] })
  .use(authPlugin)
  .get("/overview", ({ user }) => overview(user), {
    auth: true,
    response: t.Object({
      totalAccounts: t.Number({ description: "Cuentas en el sistema (o en la bolsa del usuario)" }),
      assignedAccounts: t.Number({ description: "Cuentas asignadas al menos a un usuario" }),
      unassignedAccounts: t.Number(),
      totalUsers: t.Number(),
      admins: t.Number(),
      clients: t.Number(),
      panelUsers: t.Number({ description: "Usuarios con acceso al panel" }),
      usersWithAccounts: t.Number(),
      newUsersThisMonth: t.Number(),
    }),
    detail: { summary: "Resumen de estadísticas", description: "Datos de las tarjetas de la vista General." },
  });
