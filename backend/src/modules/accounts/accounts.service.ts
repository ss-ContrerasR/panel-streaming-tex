/**
 * Lógica de negocio de cuentas (correos) y su asociación a usuarios.
 *
 * Reglas:
 *  - superadmin: ve todas las cuentas, puede crearlas al asignarlas y eliminarlas.
 *  - admin / client: su "bolsa" son las cuentas que el superadmin les asignó;
 *    solo pueden asignar esas cuentas a los usuarios que ellos crearon.
 *  - Un usuario no puede tener la misma cuenta dos veces.
 */
import { all, batchRead, one, placeholders, run, transaction } from "../../db/client";
import { errors } from "../../utils/errors";
import { parseEmailList } from "../../utils/emails";
import { paginate, type Pagination, type Role, type SessionUser } from "../../types";
import { getManageableUser } from "../users/users.service";

export interface AccountUser {
  id: number;
  fullName: string;
  role: Role;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
}

export interface AccountDto {
  id: number;
  email: string;
  createdAt: string;
  users: AccountUser[];
}

/**
 * Condición SQL que limita las cuentas visibles para el actor.
 * Para admin/client: solo las cuentas asignadas a él.
 */
function accountScope(actor: SessionUser): { sql: string; args: number[] } {
  return actor.role === "superadmin"
    ? { sql: "1 = 1", args: [] }
    : { sql: "a.id IN (SELECT account_id FROM account_assignments WHERE user_id = ?)", args: [actor.id] };
}

/** Condición SQL que limita qué usuarios asociados se muestran para cada cuenta. */
function userScope(actor: SessionUser): { sql: string; args: number[] } {
  return actor.role === "superadmin" ? { sql: "1 = 1", args: [] } : { sql: "u.created_by = ?", args: [actor.id] };
}

/**
 * Lista paginada de cuentas visibles con sus usuarios asociados.
 * El buscador filtra por correo de la cuenta o por datos del usuario asociado.
 */
export async function listAccounts(actor: SessionUser, query: Pagination & { search?: string }) {
  const scope = accountScope(actor);
  const users = userScope(actor);
  const where = [scope.sql];
  const args: (string | number)[] = [...scope.args];

  const search = query.search?.trim().toLowerCase();
  if (search) {
    const like = `%${search}%`;
    // Rendimiento: primero se filtran los USUARIOS que coinciden y después, por índice,
    // sus asignaciones. (Al revés obligaría a revisar todas las asignaciones una por una.)
    where.push(`(
      a.email LIKE ? OR a.id IN (
        SELECT account_id FROM account_assignments
         WHERE user_id IN (
           SELECT u.id FROM users u
            WHERE ${users.sql} AND (u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)
         )
      )
    )`);
    args.push(like, ...users.args, like, like, like);
  }

  const whereSql = `WHERE ${where.join(" AND ")}`;

  // Dos consultas en UN solo viaje (batch): el total y la página. La página ordena
  // y pagina solo los IDs (índice único de email) y arma el JSON de usuarios
  // únicamente para las cuentas de esa página.
  const [countRows, rows] = await batchRead<
    [{ total: number }[], { id: number; email: string; createdAt: string; users_json: string }[]]
  >([
    { sql: `SELECT COUNT(*) AS total FROM accounts a ${whereSql}`, args },
    {
      sql: `WITH page AS (
              SELECT a.id FROM accounts a ${whereSql}
               ORDER BY a.email
               LIMIT ? OFFSET ?
            )
            SELECT a.id, a.email, a.created_at AS createdAt,
                   (SELECT json_group_array(json_object(
                             'id', u.id, 'fullName', u.full_name, 'role', u.role,
                             'email', u.email, 'phone', u.phone, 'whatsapp', u.whatsapp) ORDER BY u.full_name)
                      FROM account_assignments aa JOIN users u ON u.id = aa.user_id
                     WHERE aa.account_id = a.id AND ${users.sql}) AS users_json
              FROM page JOIN accounts a ON a.id = page.id
             ORDER BY a.email`,
      args: [...args, query.pageSize, (query.page - 1) * query.pageSize, ...users.args],
    },
  ]);

  return paginate<AccountDto>(
    rows.map(({ users_json, ...row }) => ({ ...row, users: JSON.parse(users_json || "[]") as AccountUser[] })),
    countRows[0]?.total ?? 0,
    query,
  );
}

/** Lista corta de cuentas que el actor puede asignar (para selectores). */
export async function accountOptions(actor: SessionUser, search?: string) {
  const scope = accountScope(actor);
  const args: (string | number)[] = [...scope.args];
  let sql = `SELECT a.id, a.email FROM accounts a WHERE ${scope.sql}`;
  if (search?.trim()) {
    sql += " AND a.email LIKE ?";
    args.push(`%${search.trim().toLowerCase()}%`);
  }
  return all<{ id: number; email: string }>(`${sql} ORDER BY a.email LIMIT 200`, args);
}

/**
 * Asigna cuentas a un usuario a partir de un texto libre (separado por comas y/o espacios).
 * Devuelve un resumen de qué se asignó y qué se omitió y por qué.
 */
export async function assignAccounts(actor: SessionUser, input: { userId: number; emails: string }) {
  const target = await one<{ id: number; role: Role; created_by: number | null }>(
    "SELECT id, role, created_by FROM users WHERE id = ?",
    [input.userId],
  );
  if (!target) throw errors.notFound("Usuario no encontrado");
  // El superadmin puede asignar a cualquiera (incluido él mismo); el resto solo a sus usuarios.
  if (actor.role !== "superadmin" && target.created_by !== actor.id) {
    throw errors.forbidden("Solo puedes asignar cuentas a los usuarios que tú creaste");
  }

  const { valid, invalid, duplicated } = parseEmailList(input.emails);
  if (valid.length === 0) throw errors.badRequest("No se encontró ningún correo válido");

  const now = new Date().toISOString();
  let allowed = valid;
  let notAllowed: string[] = [];

  if (actor.role === "superadmin") {
    // Crea las cuentas que aún no existan (el correo es único, así que se ignoran repetidas).
    await transaction(
      valid.map((email) => ({
        sql: "INSERT INTO accounts (email, created_at) VALUES (?, ?) ON CONFLICT(email) DO NOTHING",
        args: [email, now],
      })),
    );
  } else {
    // Solo puede usar cuentas de su bolsa (las que el superadmin le asignó).
    const pool = await all<{ email: string }>(
      `SELECT a.email FROM accounts a JOIN account_assignments aa ON aa.account_id = a.id
        WHERE aa.user_id = ? AND a.email IN (${placeholders(valid.length)})`,
      [actor.id, ...valid],
    );
    const poolSet = new Set(pool.map((p) => p.email));
    allowed = valid.filter((e) => poolSet.has(e));
    notAllowed = valid.filter((e) => !poolSet.has(e));
  }

  if (allowed.length === 0) {
    return { assigned: [], alreadyAssigned: [], invalid, duplicated, notAllowed };
  }

  const accounts = await all<{ id: number; email: string; assigned: number }>(
    `SELECT a.id, a.email,
            EXISTS (SELECT 1 FROM account_assignments aa WHERE aa.account_id = a.id AND aa.user_id = ?) AS assigned
       FROM accounts a WHERE a.email IN (${placeholders(allowed.length)})`,
    [target.id, ...allowed],
  );

  const toAssign = accounts.filter((a) => !a.assigned);
  await transaction(
    toAssign.map((a) => ({
      sql: "INSERT INTO account_assignments (account_id, user_id, assigned_by, created_at) VALUES (?, ?, ?, ?)",
      args: [a.id, target.id, actor.id, now],
    })),
  );

  return {
    assigned: toAssign.map((a) => a.email),
    alreadyAssigned: accounts.filter((a) => a.assigned).map((a) => a.email),
    invalid,
    duplicated,
    notAllowed,
  };
}

/** Quita la asociación de una o varias cuentas a un usuario. */
export async function unassignAccounts(actor: SessionUser, input: { userId: number; accountIds: number[] }) {
  await getManageableUser(actor, input.userId);
  if (input.accountIds.length === 0) return { removed: 0 };

  const { rowsAffected } = await run(
    `DELETE FROM account_assignments WHERE user_id = ? AND account_id IN (${placeholders(input.accountIds.length)})`,
    [input.userId, ...input.accountIds],
  );
  return { removed: rowsAffected };
}

/** Elimina una cuenta del sistema y todas sus asociaciones (solo superadmin). */
export async function deleteAccount(id: number) {
  const account = await one<{ id: number }>("SELECT id FROM accounts WHERE id = ?", [id]);
  if (!account) throw errors.notFound("Cuenta no encontrada");

  await transaction([
    { sql: "DELETE FROM account_assignments WHERE account_id = ?", args: [id] },
    { sql: "DELETE FROM accounts WHERE id = ?", args: [id] },
  ]);
  return { id, deleted: true };
}
