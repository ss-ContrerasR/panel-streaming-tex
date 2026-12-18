/**
 * Lógica de negocio de usuarios.
 *
 * Reglas de permisos:
 *  - superadmin: ve y gestiona a todos los usuarios (excepto a sí mismo como registro editable de rol).
 *  - admin / client: solo ven y gestionan los usuarios que ellos mismos crearon.
 *  - Solo el superadmin puede asignar roles, cambiar usuario/contraseña y registrar
 *    usuarios con acceso al panel (Registro).
 */
import { all, batchRead, one, run, transaction } from "../../db/client";
import { forgetSessionUser } from "../../plugins/session-cache";
import { errors } from "../../utils/errors";
import { generatePassword, hashPassword } from "../../utils/password";
import { normalizeEmail, isValidEmail } from "../../utils/emails";
import { paginate, type AssignableRole, type Pagination, type Role, type SessionUser } from "../../types";

/* ───────────────────────────── Tipos ───────────────────────────── */

export interface AccountRef {
  id: number;
  email: string;
}

export interface UserDto {
  id: number;
  fullName: string;
  username: string | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  role: Role;
  /** Indica si tiene contraseña y por tanto puede iniciar sesión en el panel. */
  canLogin: boolean;
  createdBy: { id: number; fullName: string } | null;
  createdCount: number;
  accounts: AccountRef[];
  createdAt: string;
  updatedAt: string;
}

export interface UserDetailDto extends UserDto {
  createdUsers: { id: number; fullName: string; role: Role; phone: string | null; accountsCount: number }[];
}

interface UserRow {
  id: number;
  full_name: string;
  username: string | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  role: Role;
  password_hash: string | null;
  created_by: number | null;
  created_by_name: string | null;
  created_count: number;
  /** Cuentas asociadas serializadas como JSON por SQLite (`[{"id":1,"email":"..."}]`). */
  accounts_json: string;
  created_at: string;
  updated_at: string;
}

export interface UserInput {
  fullName?: string;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  role?: AssignableRole;
  username?: string | null;
  password?: string | null;
}

/* ─────────────────────────── Helpers ─────────────────────────── */

/**
 * Columnas comunes de las consultas de usuario.
 *
 * Rendimiento: las cuentas de cada usuario se traen en la MISMA consulta como
 * JSON (`json_group_array`), y la cantidad de usuarios creados con una subconsulta
 * indexada. Así un listado completo cuesta un solo viaje a la base de datos, algo
 * clave en Vercel + Turso, donde cada consulta es una petición de red.
 */
const USER_COLUMNS = `
  u.id, u.full_name, u.username, u.email, u.phone, u.whatsapp, u.role, u.password_hash,
  u.created_by, c.full_name AS created_by_name, u.created_at, u.updated_at,
  (SELECT COUNT(*) FROM users x WHERE x.created_by = u.id) AS created_count,
  (SELECT json_group_array(json_object('id', a.id, 'email', a.email) ORDER BY a.email)
     FROM account_assignments aa JOIN accounts a ON a.id = aa.account_id
    WHERE aa.user_id = u.id) AS accounts_json`;

/** Consulta de un solo usuario (por id). */
const USER_SELECT = `SELECT ${USER_COLUMNS} FROM users u LEFT JOIN users c ON c.id = u.created_by`;

/** Filtro de visibilidad según el rol del usuario que consulta. */
function visibilityScope(actor: SessionUser): { sql: string; args: (string | number)[] } {
  return actor.role === "superadmin"
    ? { sql: "u.role <> 'superadmin'", args: [] }
    : { sql: "u.created_by = ?", args: [actor.id] };
}

/** Convierte cadenas vacías en null y recorta espacios. */
function clean(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function toDto(row: UserRow): UserDto {
  const accounts = JSON.parse(row.accounts_json || "[]") as AccountRef[];
  return {
    id: row.id,
    fullName: row.full_name,
    username: row.username,
    email: row.email,
    phone: row.phone,
    whatsapp: row.whatsapp,
    role: row.role,
    canLogin: Boolean(row.password_hash),
    createdBy: row.created_by && row.created_by_name ? { id: row.created_by, fullName: row.created_by_name } : null,
    createdCount: row.created_count,
    accounts,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Obtiene una fila de usuario o lanza 404. */
async function findRow(id: number): Promise<UserRow> {
  const row = await one<UserRow>(`${USER_SELECT} WHERE u.id = ?`, [id]);
  if (!row) throw errors.notFound("Usuario no encontrado");
  return row;
}

/**
 * Comprueba que `actor` pueda gestionar al usuario `target`.
 * El superadmin no puede editarse a sí mismo desde estos endpoints.
 */
export function assertCanManage(actor: SessionUser, target: { role: Role; created_by: number | null }) {
  if (target.role === "superadmin") throw errors.forbidden("El superadministrador no se puede modificar");
  if (actor.role !== "superadmin" && target.created_by !== actor.id) {
    throw errors.forbidden("Solo puedes gestionar los usuarios que tú creaste");
  }
}

/** Obtiene un usuario gestionable por el actor (o lanza 403/404). */
export async function getManageableUser(actor: SessionUser, id: number) {
  const row = await findRow(id);
  assertCanManage(actor, row);
  return row;
}

/** Verifica que el correo no esté usado por otro usuario. */
async function assertEmailAvailable(email: string | null, exceptId?: number) {
  if (!email) return;
  if (!isValidEmail(email)) throw errors.badRequest("El correo no es válido");
  const existing = await one<{ id: number }>("SELECT id FROM users WHERE email = ? AND id <> ?", [email, exceptId ?? 0]);
  if (existing) throw errors.conflict("Ya existe un usuario con ese correo");
}

async function assertUsernameAvailable(username: string | null, exceptId?: number) {
  if (!username) return;
  if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
    throw errors.badRequest("El usuario solo puede tener minúsculas, números, puntos, guiones (3-40 caracteres)");
  }
  const existing = await one<{ id: number }>("SELECT id FROM users WHERE username = ? AND id <> ?", [
    username,
    exceptId ?? 0,
  ]);
  if (existing) throw errors.conflict("Ese nombre de usuario ya está en uso");
}

/** Genera un nombre de usuario único a partir del nombre completo (p. ej. "juan.perez"). */
async function generateUsername(fullName: string): Promise<string> {
  const base =
    fullName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // quita tildes
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
      .slice(0, 2)
      .join(".") || "usuario";

  let candidate = base;
  while (await one("SELECT id FROM users WHERE username = ?", [candidate])) {
    candidate = `${base}${Math.floor(100 + Math.random() * 9900)}`;
  }
  return candidate;
}

/* ─────────────────────────── Consultas ─────────────────────────── */

export interface ListUsersQuery extends Pagination {
  search?: string;
  role?: Role;
}

/**
 * Lista paginada de usuarios visibles para el actor.
 * El buscador filtra por nombre, usuario, correo, teléfono, WhatsApp y por las cuentas asociadas.
 */
export async function listUsers(actor: SessionUser, query: ListUsersQuery) {
  const scope = visibilityScope(actor);
  const where: string[] = [scope.sql];
  const args: (string | number)[] = [...scope.args];

  const search = query.search?.trim().toLowerCase();
  if (search) {
    const like = `%${search}%`;
    // Rendimiento: LIKE ya ignora mayúsculas y un NULL simplemente no coincide, así
    // que no hace falta lower()/IFNULL() por fila. La subconsulta filtra primero las
    // cuentas por correo y luego usa índices para llegar a los usuarios.
    where.push(`(
      u.full_name LIKE ? OR u.username LIKE ? OR u.email LIKE ? OR u.phone LIKE ? OR u.whatsapp LIKE ?
      OR u.id IN (SELECT user_id FROM account_assignments
                   WHERE account_id IN (SELECT id FROM accounts WHERE email LIKE ?))
    )`);
    args.push(like, like, like, like, like, like);
  }
  if (query.role) {
    where.push("u.role = ?");
    args.push(query.role);
  }

  const whereSql = `WHERE ${where.join(" AND ")}`;

  // Dos consultas en UN solo viaje a la base (batch):
  //  1. El total, que SQLite resuelve con índices.
  //  2. La página: primero se ordenan y paginan solo los IDs (usa el índice de fecha),
  //     y después se arma el detalle (cuentas, creador…) únicamente para esas filas.
  const [countRows, rows] = await batchRead<[{ total: number }[], UserRow[]]>([
    { sql: `SELECT COUNT(*) AS total FROM users u ${whereSql}`, args },
    {
      sql: `WITH page AS (
              SELECT u.id FROM users u ${whereSql}
               ORDER BY u.created_at DESC, u.id DESC
               LIMIT ? OFFSET ?
            )
            SELECT ${USER_COLUMNS}
              FROM page
              JOIN users u ON u.id = page.id
              LEFT JOIN users c ON c.id = u.created_by
             ORDER BY u.created_at DESC, u.id DESC`,
      args: [...args, query.pageSize, (query.page - 1) * query.pageSize],
    },
  ]);

  return paginate(rows.map(toDto), countRows[0]?.total ?? 0, query);
}

/** Detalle completo de un usuario, incluidos los usuarios que ha creado. */
export async function getUserDetail(actor: SessionUser, id: number): Promise<UserDetailDto> {
  const row = await getManageableUser(actor, id);

  const createdUsers = await all<UserDetailDto["createdUsers"][number]>(
    `SELECT u.id, u.full_name AS fullName, u.role, u.phone,
            (SELECT COUNT(*) FROM account_assignments aa WHERE aa.user_id = u.id) AS accountsCount
       FROM users u
      WHERE u.created_by = ?
      ORDER BY u.full_name`,
    [row.id],
  );

  return { ...toDto(row), createdUsers };
}

/** Devuelve el usuario como DTO (tras crear o actualizar). */
async function getDto(id: number): Promise<UserDto> {
  return toDto(await findRow(id));
}

/* ─────────────────────────── Comandos ─────────────────────────── */

/**
 * Crea un usuario (sección "Usuarios").
 * Estos usuarios no tienen contraseña: no pueden entrar al panel salvo que el
 * superadmin les asigne una después.
 */
export async function createUser(actor: SessionUser, input: UserInput): Promise<UserDto> {
  const fullName = clean(input.fullName);
  if (!fullName) throw errors.badRequest("El nombre completo es obligatorio");

  const email = clean(input.email) ? normalizeEmail(input.email!) : null;
  await assertEmailAvailable(email);

  // Solo el superadmin decide el rol; para los demás siempre es "client".
  const role: AssignableRole = actor.role === "superadmin" ? (input.role ?? "client") : "client";
  const now = new Date().toISOString();

  const { lastInsertId } = await run(
    `INSERT INTO users (full_name, email, phone, whatsapp, role, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [fullName, email, clean(input.phone), clean(input.whatsapp), role, actor.id, now, now],
  );
  return getDto(lastInsertId!);
}

/**
 * Registra un usuario con acceso al panel (sección "Registro", solo superadmin).
 * Genera un nombre de usuario y una contraseña aleatoria de 15 caracteres que
 * se devuelve UNA sola vez en texto plano (en la base solo se guarda el hash).
 */
export async function registerUser(actor: SessionUser, input: UserInput) {
  const fullName = clean(input.fullName);
  if (!fullName) throw errors.badRequest("El nombre completo es obligatorio");

  const email = clean(input.email) ? normalizeEmail(input.email!) : null;
  await assertEmailAvailable(email);

  const username = await generateUsername(fullName);
  const password = generatePassword();
  const now = new Date().toISOString();

  const { lastInsertId } = await run(
    `INSERT INTO users (full_name, username, email, phone, whatsapp, role, password_hash, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      fullName,
      username,
      email,
      clean(input.phone),
      clean(input.whatsapp),
      input.role ?? "client",
      await hashPassword(password),
      actor.id,
      now,
      now,
    ],
  );

  return { user: await getDto(lastInsertId!), credentials: { username, email, password } };
}

/** Actualiza los datos de un usuario. Rol, usuario y contraseña solo los cambia el superadmin. */
export async function updateUser(actor: SessionUser, id: number, input: UserInput): Promise<UserDto> {
  const row = await getManageableUser(actor, id);
  const isSuperadmin = actor.role === "superadmin";

  if (!isSuperadmin && (input.role !== undefined || input.username !== undefined || input.password !== undefined)) {
    throw errors.forbidden("Solo el superadministrador puede cambiar rol, usuario o contraseña");
  }

  const sets: string[] = [];
  const args: (string | number | null)[] = [];
  const set = (column: string, value: string | number | null) => {
    sets.push(`${column} = ?`);
    args.push(value);
  };

  if (input.fullName !== undefined) {
    const fullName = clean(input.fullName);
    if (!fullName) throw errors.badRequest("El nombre completo es obligatorio");
    set("full_name", fullName);
  }
  if (input.email !== undefined) {
    const email = clean(input.email) ? normalizeEmail(input.email!) : null;
    await assertEmailAvailable(email, id);
    set("email", email);
  }
  if (input.phone !== undefined) set("phone", clean(input.phone));
  if (input.whatsapp !== undefined) set("whatsapp", clean(input.whatsapp));
  if (input.role !== undefined) set("role", input.role);
  if (input.username !== undefined) {
    const username = clean(input.username)?.toLowerCase() ?? null;
    await assertUsernameAvailable(username, id);
    set("username", username);
  }
  if (input.password !== undefined && clean(input.password)) {
    if (input.password!.length < 6) throw errors.badRequest("La contraseña debe tener al menos 6 caracteres");
    set("password_hash", await hashPassword(input.password!));
    // Si no tenía usuario, se le genera uno para que pueda iniciar sesión.
    if (!row.username && input.username === undefined) set("username", await generateUsername(row.full_name));
  }

  if (sets.length > 0) {
    set("updated_at", new Date().toISOString());
    await run(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`, [...args, id]);
    forgetSessionUser(id); // su rol o acceso pudo cambiar
  }
  return getDto(id);
}

/** Genera una nueva contraseña aleatoria para el usuario (solo superadmin). */
export async function resetPassword(actor: SessionUser, id: number) {
  const row = await getManageableUser(actor, id);
  const password = generatePassword();
  const username = row.username ?? (await generateUsername(row.full_name));

  await run("UPDATE users SET password_hash = ?, username = ?, updated_at = ? WHERE id = ?", [
    await hashPassword(password),
    username,
    new Date().toISOString(),
    id,
  ]);
  forgetSessionUser(id);
  return { user: await getDto(id), credentials: { username, email: row.email, password } };
}

/**
 * Elimina un usuario y sus asociaciones de cuentas.
 * Los usuarios que había creado se conservan (su creador queda vacío).
 */
export async function deleteUser(actor: SessionUser, id: number) {
  await getManageableUser(actor, id);
  await transaction([
    { sql: "DELETE FROM account_assignments WHERE user_id = ?", args: [id] },
    { sql: "UPDATE account_assignments SET assigned_by = NULL WHERE assigned_by = ?", args: [id] },
    { sql: "UPDATE users SET created_by = NULL WHERE created_by = ?", args: [id] },
    { sql: "UPDATE finance_movements SET created_by = NULL WHERE created_by = ?", args: [id] },
    { sql: "DELETE FROM users WHERE id = ?", args: [id] },
  ]);
  forgetSessionUser(id);
  return { id, deleted: true };
}
