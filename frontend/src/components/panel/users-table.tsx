"use client";

/**
 * Tabla de usuarios con buscador y paginación.
 *
 * Se usa en "General" y en "Usuarios". Es responsive:
 *  - En pantallas medianas y grandes se ve como tabla.
 *  - En celulares cada usuario se muestra como una tarjeta.
 *
 * Props:
 *  - inlineRole: permite cambiar el rol directamente desde la tabla (solo superadmin).
 *  - toolbar: contenido extra junto al buscador (p. ej. botón "Nuevo usuario").
 */
import { useState } from "react";
import { Eye, Mail, MessageCircle, Pencil, Phone, Trash2, UserCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { api, getErrorMessage } from "@/lib/api";
import { formatDate, ROLE_LABELS, whatsappLink } from "@/lib/format";
import type { AssignableRole, User } from "@/lib/types";
import { useApi } from "@/hooks/use-api";
import { useDebounce } from "@/hooks/use-debounce";
import { useAuth } from "@/providers/auth-provider";
import { useConfirm } from "@/providers/confirm-provider";
import { usePanelData } from "@/providers/panel-data-provider";
import { useUserDialog } from "@/providers/user-dialog-provider";
import { EmptyState, PaginationBar, RoleBadge, SearchInput, UserAvatar } from "./shared";
import { RoleSelect } from "./user-form-fields";

const PAGE_SIZE = 10;

/** Muestra hasta `max` cuentas como badges y el resto como "+N". */
function AccountBadges({ accounts, max = 2 }: { accounts: User["accounts"]; max?: number }) {
  if (accounts.length === 0) return <span className="text-xs text-muted-foreground">Sin cuentas</span>;
  const rest = accounts.length - max;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {accounts.slice(0, max).map((a) => (
        <Badge key={a.id} variant="secondary" className="max-w-44 truncate font-normal">
          {a.email}
        </Badge>
      ))}
      {rest > 0 && (
        <Tooltip>
          <TooltipTrigger render={<Badge variant="outline" className="cursor-default" />}>+{rest}</TooltipTrigger>
          <TooltipContent className="max-w-xs">
            {accounts
              .slice(max)
              .map((a) => a.email)
              .join(", ")}
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}

/** Teléfono y WhatsApp con enlaces. */
function Contact({ user }: { user: User }) {
  if (!user.phone && !user.whatsapp && !user.email) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <div className="space-y-0.5 text-xs">
      {user.phone && (
        <a href={`tel:${user.phone}`} className="flex items-center gap-1.5 hover:text-primary">
          <Phone className="size-3 text-muted-foreground" /> {user.phone}
        </a>
      )}
      {user.whatsapp && (
        <a
          href={whatsappLink(user.whatsapp)}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 hover:text-emerald-600"
        >
          <MessageCircle className="size-3 text-emerald-600" /> {user.whatsapp}
        </a>
      )}
      {user.email && (
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Mail className="size-3" /> <span className="truncate">{user.email}</span>
        </span>
      )}
    </div>
  );
}

export function UsersTable({ inlineRole = false, toolbar }: { inlineRole?: boolean; toolbar?: React.ReactNode }) {
  const { isSuperadmin } = useAuth();
  const confirm = useConfirm();
  const { invalidate } = usePanelData();
  const { openUser } = useUserDialog();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);

  const { data, loading, error } = useApi(
    () => api.users.list({ search: debounced, page, pageSize: PAGE_SIZE }),
    [debounced, page],
  );

  const onSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const changeRole = async (user: User, role: AssignableRole) => {
    if (role === user.role) return;
    const ok = await confirm({
      title: "¿Cambiar el rol?",
      description: `${user.fullName} pasará de ${ROLE_LABELS[user.role]} a ${ROLE_LABELS[role]}.`,
      confirmText: "Sí, cambiar",
    });
    if (!ok) return;
    try {
      await api.users.update(user.id, { role });
      toast.success("Rol actualizado con éxito");
      invalidate();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (user: User) => {
    const ok = await confirm({
      title: "¿Eliminar este usuario?",
      description: `Se eliminará a ${user.fullName} y sus asociaciones de cuentas. Esta acción no se puede deshacer.`,
      confirmText: "Sí, eliminar",
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.users.remove(user.id);
      toast.success("Usuario eliminado con éxito");
      invalidate();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const users = data?.data ?? [];
  const showInlineRole = inlineRole && isSuperadmin;

  const roleCell = (user: User) =>
    showInlineRole && user.role !== "superadmin" ? (
      <RoleSelect
        value={user.role as AssignableRole}
        onChange={(role) => changeRole(user, role)}
        className="h-8 w-36 bg-white"
      />
    ) : (
      <RoleBadge role={user.role} />
    );

  const actions = (user: User) => (
    <div className="flex items-center justify-end gap-1">
      <Button variant="ghost" size="icon-sm" title="Ver / editar" onClick={() => openUser(user.id)}>
        {showInlineRole ? <Pencil /> : <Eye />}
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        title="Eliminar"
        className="text-muted-foreground hover:text-destructive"
        onClick={() => remove(user)}
      >
        <Trash2 />
      </Button>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchInput
          value={search}
          onChange={onSearch}
          placeholder="Buscar por nombre, teléfono, correo o cuenta…"
          className="sm:max-w-md"
        />
        {toolbar && <div className="flex gap-2 sm:ml-auto">{toolbar}</div>}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading && !data ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title={search ? "Sin resultados" : "Aún no hay usuarios"}
          description={search ? "Prueba con otro término de búsqueda." : "Los usuarios que se creen aparecerán aquí."}
        />
      ) : (
        <>
          {/* Vista tabla (tablet y escritorio) */}
          <div className="hidden overflow-hidden rounded-xl border bg-white/90 shadow-sm md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="pl-4">Usuario</TableHead>
                  <TableHead>Contacto</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead>Cuentas</TableHead>
                  <TableHead className="hidden lg:table-cell">Creado por</TableHead>
                  <TableHead className="pr-4 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className={loading ? "opacity-60 transition-opacity" : ""}>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="pl-4">
                      <button
                        type="button"
                        onClick={() => openUser(user.id)}
                        className="flex items-center gap-3 text-left"
                      >
                        <UserAvatar name={user.fullName} />
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 font-medium hover:text-primary">
                            {user.fullName}
                            {user.canLogin && (
                              <UserCheck className="size-3.5 text-emerald-600" aria-label="Con acceso al panel" />
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {user.username ? `@${user.username}` : formatDate(user.createdAt)}
                          </p>
                        </div>
                      </button>
                    </TableCell>
                    <TableCell>
                      <Contact user={user} />
                    </TableCell>
                    <TableCell>{roleCell(user)}</TableCell>
                    <TableCell className="max-w-64">
                      <AccountBadges accounts={user.accounts} />
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                      {user.createdBy?.fullName ?? "—"}
                      {user.createdCount > 0 && (
                        <p className="text-xs">Ha creado {user.createdCount} usuario(s)</p>
                      )}
                    </TableCell>
                    <TableCell className="pr-4">{actions(user)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Vista tarjetas (celular) */}
          <ul className={`space-y-3 md:hidden ${loading ? "opacity-60" : ""}`}>
            {users.map((user) => (
              <li key={user.id} className="space-y-3 rounded-xl border bg-white/90 p-4 shadow-sm">
                <div className="flex items-start gap-3">
                  <UserAvatar name={user.fullName} />
                  <button type="button" onClick={() => openUser(user.id)} className="min-w-0 flex-1 text-left">
                    <p className="truncate font-medium">{user.fullName}</p>
                    <p className="text-xs text-muted-foreground">
                      {user.createdBy ? `Creado por ${user.createdBy.fullName}` : formatDate(user.createdAt)}
                    </p>
                  </button>
                  {actions(user)}
                </div>
                <div className="flex flex-wrap items-center gap-2">{roleCell(user)}</div>
                <Contact user={user} />
                <AccountBadges accounts={user.accounts} max={3} />
              </li>
            ))}
          </ul>
        </>
      )}

      <PaginationBar meta={data?.meta} onPageChange={setPage} />
    </div>
  );
}
