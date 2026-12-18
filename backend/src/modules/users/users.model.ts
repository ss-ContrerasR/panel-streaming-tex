/**
 * Esquemas de validación (TypeBox) del módulo de usuarios.
 * Elysia los usa para validar las peticiones y para generar la documentación de Swagger.
 */
import { t } from "elysia";

export const RoleSchema = t.Union([t.Literal("superadmin"), t.Literal("admin"), t.Literal("client")], {
  description: "Rol del usuario",
});
export const AssignableRoleSchema = t.Union([t.Literal("admin"), t.Literal("client")], {
  description: "Rol asignable (solo superadmin)",
});

const NullableString = (description: string, example?: string) =>
  t.Optional(t.Nullable(t.String({ description, examples: example ? [example] : undefined })));

export const AccountRefSchema = t.Object({ id: t.Number(), email: t.String() });

export const UserSchema = t.Object({
  id: t.Number(),
  fullName: t.String(),
  username: t.Nullable(t.String()),
  email: t.Nullable(t.String()),
  phone: t.Nullable(t.String()),
  whatsapp: t.Nullable(t.String()),
  role: RoleSchema,
  canLogin: t.Boolean({ description: "true si tiene contraseña y puede entrar al panel" }),
  createdBy: t.Nullable(t.Object({ id: t.Number(), fullName: t.String() })),
  createdCount: t.Number({ description: "Cantidad de usuarios que ha creado" }),
  accounts: t.Array(AccountRefSchema),
  createdAt: t.String(),
  updatedAt: t.String(),
});

export const UserDetailSchema = t.Composite([
  UserSchema,
  t.Object({
    createdUsers: t.Array(
      t.Object({
        id: t.Number(),
        fullName: t.String(),
        role: RoleSchema,
        phone: t.Nullable(t.String()),
        accountsCount: t.Number(),
      }),
    ),
  }),
]);

export const PaginatedUsersSchema = t.Object({
  data: t.Array(UserSchema),
  meta: t.Object({ page: t.Number(), pageSize: t.Number(), total: t.Number(), totalPages: t.Number() }),
});

export const CredentialsSchema = t.Object({
  username: t.String(),
  email: t.Nullable(t.String()),
  password: t.String({ description: "Contraseña generada. Solo se muestra una vez." }),
});

export const ListUsersQuerySchema = t.Object({
  search: t.Optional(t.String({ description: "Busca por nombre, usuario, correo, teléfono, WhatsApp o cuenta" })),
  role: t.Optional(RoleSchema),
  page: t.Optional(t.Numeric({ minimum: 1, default: 1 })),
  pageSize: t.Optional(t.Numeric({ minimum: 1, maximum: 100, default: 10 })),
});

export const CreateUserSchema = t.Object({
  fullName: t.String({ minLength: 1, description: "Nombre completo (obligatorio)", examples: ["Pepito Pérez"] }),
  email: NullableString("Correo de contacto", "pepito@correo.com"),
  phone: NullableString("Número de teléfono", "3001234567"),
  whatsapp: NullableString("Número de WhatsApp", "3001234567"),
  role: t.Optional(AssignableRoleSchema),
});

export const UpdateUserSchema = t.Object({
  fullName: t.Optional(t.String({ minLength: 1 })),
  email: NullableString("Correo de contacto"),
  phone: NullableString("Número de teléfono"),
  whatsapp: NullableString("Número de WhatsApp"),
  role: t.Optional(AssignableRoleSchema),
  username: NullableString("Nombre de usuario para iniciar sesión (solo superadmin)"),
  password: NullableString("Nueva contraseña (solo superadmin, mínimo 6 caracteres)"),
});

export const IdParamsSchema = t.Object({ id: t.Numeric({ minimum: 1 }) });

export const MessageSchema = t.Object({ message: t.String() });
