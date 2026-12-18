"use client";

/**
 * Listados con buscador y paginación:
 *
 *  - AccountsBrowser: busca por CUENTA (correo) y muestra todos los usuarios
 *    asociados a cada una. Permite ver/editar el usuario, eliminarlo y eliminar la cuenta.
 *  - UsersBrowser: busca por USUARIO y muestra todos los correos asociados a cada persona.
 *
 * Se reutilizan en el buscador de "General", en los modales de las tarjetas y en "Cuentas".
 */
import { useState } from "react";
import { Eye, Mail, MailX, Phone, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api, getErrorMessage } from "@/lib/api";
import type { AccountUser, User } from "@/lib/types";
import { useApi } from "@/hooks/use-api";
import { useDebounce } from "@/hooks/use-debounce";
import { useAuth } from "@/providers/auth-provider";
import { useConfirm } from "@/providers/confirm-provider";
import { usePanelData } from "@/providers/panel-data-provider";
import { useUserDialog } from "@/providers/user-dialog-provider";
import { EmptyState, ListSkeleton, PaginationBar, RoleBadge, SearchInput, UserAvatar } from "./shared";

/** Hook común: confirmación + toast + refresco al eliminar usuarios. */
function useDeleteUser() {
  const confirm = useConfirm();
  const { invalidate } = usePanelData();

  return async (user: { id: number; fullName: string }) => {
    const ok = await confirm({
      title: "¿Eliminar este usuario?",
      description: `Se eliminará a ${user.fullName} y todas sus asociaciones de cuentas. Esta acción no se puede deshacer.`,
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
}

/** Fila compacta de un usuario con botones Ver y Eliminar. */
function UserRow({ user, onDelete }: { user: AccountUser; onDelete: () => void }) {
  const { openUser } = useUserDialog();
  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <UserAvatar name={user.fullName} className="size-8" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{user.fullName}</p>
        <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
          {user.phone ? (
            <>
              <Phone className="size-3" /> {user.phone}
            </>
          ) : (
            (user.email ?? "Sin contacto")
          )}
        </p>
      </div>
      <RoleBadge role={user.role} className="hidden sm:inline-flex" />
      <Button variant="ghost" size="icon-sm" title="Ver información" onClick={() => openUser(user.id)}>
        <Eye />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        title="Eliminar usuario"
        className="text-muted-foreground hover:text-destructive"
        onClick={onDelete}
      >
        <Trash2 />
      </Button>
    </li>
  );
}

/* ─────────────────────────── Búsqueda por cuentas ─────────────────────────── */

export function AccountsBrowser({ pageSize = 8, autoFocus }: { pageSize?: number; autoFocus?: boolean }) {
  const { isSuperadmin } = useAuth();
  const confirm = useConfirm();
  const { invalidate } = usePanelData();
  const deleteUser = useDeleteUser();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);
  const { data, loading, error } = useApi(() => api.accounts.list({ search: debounced, page, pageSize }), [
    debounced,
    page,
    pageSize,
  ]);

  const deleteAccount = async (id: number, email: string) => {
    const ok = await confirm({
      title: "¿Eliminar esta cuenta?",
      description: `Se eliminará ${email} del sistema y se quitará de todos los usuarios que la tengan.`,
      confirmText: "Sí, eliminar",
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.accounts.remove(id);
      toast.success("Cuenta eliminada con éxito");
      invalidate();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const accounts = data?.data ?? [];

  return (
    <div className="space-y-4">
      <SearchInput
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder="Buscar cuenta (correo) o usuario asociado…"
        autoFocus={autoFocus}
      />

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading && !data ? (
        <ListSkeleton />
      ) : accounts.length === 0 ? (
        <EmptyState
          icon={Mail}
          title={search ? "Sin resultados" : "No hay cuentas"}
          description={search ? "Ninguna cuenta coincide con la búsqueda." : "Las cuentas asignadas aparecerán aquí."}
        />
      ) : (
        <ul className={`space-y-3 ${loading ? "opacity-60" : ""}`}>
          {accounts.map((account) => (
            <li key={account.id} className="overflow-hidden rounded-xl border bg-white/90 shadow-sm">
              <div className="flex items-center gap-3 border-b bg-gradient-to-r from-blue-50 to-transparent px-3 py-2.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Mail className="size-4" />
                </div>
                <p className="min-w-0 flex-1 truncate text-sm font-semibold">{account.email}</p>
                <Badge variant="secondary" className="gap-1">
                  <Users className="size-3" /> {account.users.length}
                </Badge>
                {isSuperadmin && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Eliminar cuenta"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => deleteAccount(account.id, account.email)}
                  >
                    <MailX />
                  </Button>
                )}
              </div>
              {account.users.length === 0 ? (
                <p className="px-3 py-3 text-xs text-muted-foreground">Sin usuarios asociados.</p>
              ) : (
                <ul className="divide-y">
                  {account.users.map((user) => (
                    <UserRow key={user.id} user={user} onDelete={() => deleteUser(user)} />
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      <PaginationBar meta={data?.meta} onPageChange={setPage} />
    </div>
  );
}

/* ─────────────────────────── Búsqueda por usuarios ─────────────────────────── */

export function UsersBrowser({ pageSize = 8, autoFocus }: { pageSize?: number; autoFocus?: boolean }) {
  const { openUser } = useUserDialog();
  const deleteUser = useDeleteUser();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);
  const { data, loading, error } = useApi(() => api.users.list({ search: debounced, page, pageSize }), [
    debounced,
    page,
    pageSize,
  ]);

  const users: User[] = data?.data ?? [];

  return (
    <div className="space-y-4">
      <SearchInput
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder="Buscar usuario por nombre, teléfono o correo…"
        autoFocus={autoFocus}
      />

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading && !data ? (
        <ListSkeleton />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title={search ? "Sin resultados" : "No hay usuarios"}
          description={search ? "Ningún usuario coincide con la búsqueda." : "Los usuarios creados aparecerán aquí."}
        />
      ) : (
        <ul className={`space-y-3 ${loading ? "opacity-60" : ""}`}>
          {users.map((user) => (
            <li key={user.id} className="rounded-xl border bg-white/90 p-3 shadow-sm">
              <div className="flex items-center gap-3">
                <UserAvatar name={user.fullName} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{user.fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[user.phone, user.whatsapp && `WA ${user.whatsapp}`, user.email].filter(Boolean).join(" · ") ||
                      "Sin datos de contacto"}
                  </p>
                </div>
                <RoleBadge role={user.role} className="hidden sm:inline-flex" />
                <Button variant="ghost" size="icon-sm" title="Ver información" onClick={() => openUser(user.id)}>
                  <Eye />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title="Eliminar usuario"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => deleteUser(user)}
                >
                  <Trash2 />
                </Button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {user.accounts.length === 0 ? (
                  <span className="text-xs text-muted-foreground">Sin cuentas asociadas</span>
                ) : (
                  user.accounts.map((a) => (
                    <Badge key={a.id} variant="secondary" className="gap-1 font-normal">
                      <Mail className="size-3" /> {a.email}
                    </Badge>
                  ))
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <PaginationBar meta={data?.meta} onPageChange={setPage} />
    </div>
  );
}
