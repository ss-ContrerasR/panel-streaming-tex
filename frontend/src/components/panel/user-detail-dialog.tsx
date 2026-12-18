"use client";

/**
 * Modal con toda la información de un usuario.
 *
 * Permite:
 *  - Editar sus datos (y, si eres superadmin, rol, usuario y contraseña).
 *  - Ver, asignar y quitar cuentas (una por una, varias seleccionadas o todas).
 *  - Ver los usuarios que esta persona ha creado.
 *  - Eliminar el usuario.
 * Toda acción pide confirmación y muestra un toast al terminar.
 */
import { useState } from "react";
import {
  CalendarDays,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  Plus,
  Save,
  Trash2,
  UserCheck,
  Users,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { api, getErrorMessage, type UserPayload } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { AccountRef, AssignableRole, Credentials, UserDetail, UserFormValues } from "@/lib/types";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/providers/auth-provider";
import { useConfirm } from "@/providers/confirm-provider";
import { usePanelData } from "@/providers/panel-data-provider";
import { CredentialsDialog } from "./credentials-dialog";
import { AccountMultiPicker } from "./pickers";
import { CopyButton, RoleBadge, UserAvatar } from "./shared";
import { UserFormFields } from "./user-form-fields";

/** Genera una contraseña aleatoria de 15 caracteres en el navegador. */
function randomPassword(length = 15) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%*?";
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

function toFormValues(user: UserDetail): UserFormValues {
  return {
    fullName: user.fullName,
    email: user.email ?? "",
    phone: user.phone ?? "",
    whatsapp: user.whatsapp ?? "",
    role: user.role === "superadmin" ? "admin" : (user.role as AssignableRole),
  };
}

export function UserDetailDialog({
  userId,
  onClose,
  onOpenUser,
}: {
  userId: number | null;
  onClose: () => void;
  onOpenUser: (id: number) => void;
}) {
  const { isSuperadmin } = useAuth();
  const confirm = useConfirm();
  const { invalidate } = usePanelData();

  const { data: user, loading, error } = useApi(() => api.users.get(userId!), [userId], { enabled: userId !== null });

  const [form, setForm] = useState<UserFormValues | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [selectedAccounts, setSelectedAccounts] = useState<number[]>([]);
  const [toAssign, setToAssign] = useState<AccountRef[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<Credentials | null>(null);

  // Cuando llega (o cambia) el usuario, llenamos el formulario con sus datos.
  // Patrón recomendado por React para "ajustar estado cuando cambia una prop", sin useEffect.
  const [syncedUser, setSyncedUser] = useState<UserDetail | null>(null);
  if (user && user !== syncedUser) {
    setSyncedUser(user);
    setForm(toFormValues(user));
    setUsername(user.username ?? "");
    setPassword("");
    setSelectedAccounts([]);
    setToAssign([]);
  }

  const open = userId !== null;
  const isCurrent = user && user.id === userId;

  /** Ejecuta una acción mostrando estado de carga, toast y refrescando el panel. */
  const run = async (key: string, action: () => Promise<unknown>, successMessage: string) => {
    setBusy(key);
    try {
      await action();
      toast.success(successMessage);
      invalidate();
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    } finally {
      setBusy(null);
    }
  };

  /* ───────────── Guardar datos ───────────── */
  const save = async () => {
    if (!user || !form) return;
    if (!form.fullName.trim()) return toast.error("El nombre completo es obligatorio");

    // Solo enviamos los campos que cambiaron.
    const payload: UserPayload = {};
    if (form.fullName !== user.fullName) payload.fullName = form.fullName;
    if (form.email !== (user.email ?? "")) payload.email = form.email || null;
    if (form.phone !== (user.phone ?? "")) payload.phone = form.phone || null;
    if (form.whatsapp !== (user.whatsapp ?? "")) payload.whatsapp = form.whatsapp || null;
    if (isSuperadmin) {
      if (form.role !== user.role) payload.role = form.role;
      if (username !== (user.username ?? "")) payload.username = username || null;
      if (password) payload.password = password;
    }
    if (Object.keys(payload).length === 0) return toast.info("No hay cambios para guardar");

    const ok = await confirm({
      title: "¿Guardar los cambios?",
      description: `Se actualizará la información de ${user.fullName}.`,
      confirmText: "Sí, guardar",
    });
    if (ok) await run("save", () => api.users.update(user.id, payload), "Usuario actualizado con éxito");
  };

  /* ───────────── Contraseña ───────────── */
  const resetPassword = async () => {
    if (!user) return;
    const ok = await confirm({
      title: "¿Generar una nueva contraseña?",
      description: "La contraseña actual dejará de funcionar. Se mostrará la nueva para que la copies.",
      confirmText: "Sí, generar",
    });
    if (!ok) return;
    setBusy("reset");
    try {
      const result = await api.users.resetPassword(user.id);
      setCredentials(result.credentials);
      toast.success("Contraseña generada con éxito");
      invalidate();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  /* ───────────── Cuentas ───────────── */
  const allSelected = !!user && user.accounts.length > 0 && selectedAccounts.length === user.accounts.length;
  const toggleAll = () => setSelectedAccounts(allSelected ? [] : (user?.accounts.map((a) => a.id) ?? []));
  const toggleOne = (id: number) =>
    setSelectedAccounts((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const unassign = async (ids: number[], label: string) => {
    if (!user || ids.length === 0) return;
    const ok = await confirm({
      title: "¿Quitar cuentas del usuario?",
      description: `${label} La cuenta seguirá existiendo en el sistema.`,
      confirmText: "Sí, quitar",
      destructive: true,
    });
    if (ok && (await run("unassign", () => api.accounts.unassign(user.id, ids), "Cuentas desasociadas con éxito"))) {
      setSelectedAccounts([]);
    }
  };

  const assign = async () => {
    if (!user || toAssign.length === 0) return;
    const ok = await confirm({
      title: "¿Asignar cuentas?",
      description: `Se asignarán ${toAssign.length} cuenta(s) a ${user.fullName}.`,
      confirmText: "Sí, asignar",
    });
    if (!ok) return;
    const emails = toAssign.map((a) => a.email).join(" ");
    if (await run("assign", () => api.accounts.assign(user.id, emails), "Cuentas asignadas con éxito")) setToAssign([]);
  };

  /* ───────────── Eliminar ───────────── */
  const remove = async () => {
    if (!user) return;
    const ok = await confirm({
      title: "¿Eliminar este usuario?",
      description: `Se eliminará a ${user.fullName} y todas sus asociaciones de cuentas. Esta acción no se puede deshacer.`,
      confirmText: "Sí, eliminar",
      destructive: true,
    });
    if (ok && (await run("delete", () => api.users.remove(user.id), "Usuario eliminado con éxito"))) onClose();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
        <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto p-0 sm:max-w-2xl">
          {/* Cabecera */}
          <DialogHeader className="sticky top-0 z-10 border-b bg-white/95 p-4 backdrop-blur sm:p-6">
            {!isCurrent || !form ? (
              <div className="flex items-center gap-3">
                <Skeleton className="size-12 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 pr-8">
                <UserAvatar name={user.fullName} className="size-12" />
                <div className="min-w-0 space-y-1">
                  <DialogTitle className="truncate text-lg">{user.fullName}</DialogTitle>
                  <DialogDescription className="flex flex-wrap items-center gap-1.5">
                    <RoleBadge role={user.role} />
                    {user.canLogin ? (
                      <Badge variant="outline" className="gap-1 border-emerald-200 bg-emerald-50 text-emerald-700">
                        <UserCheck className="size-3" /> Acceso al panel
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground">Sin acceso al panel</Badge>
                    )}
                  </DialogDescription>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <CalendarDays className="size-3" /> Creado {formatDate(user.createdAt)}
                    </span>
                    {user.createdBy && <span>por {user.createdBy.fullName}</span>}
                  </p>
                </div>
              </div>
            )}
          </DialogHeader>

          {error && <p className="p-6 text-sm text-destructive">{error}</p>}

          {isCurrent && form && !loading && (
            <div className="space-y-6 p-4 sm:p-6">
              {/* Datos personales */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Información personal</h3>
                <UserFormFields values={form} onChange={setForm} showRole={isSuperadmin} idPrefix="detail" />
              </section>

              {/* Acceso al panel (solo superadmin) */}
              {isSuperadmin && (
                <section className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <KeyRound className="size-4 text-primary" /> Acceso al panel
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="detail-username">Usuario</Label>
                      <Input
                        id="detail-username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value.toLowerCase())}
                        placeholder="Se genera al asignar contraseña"
                        className="h-10 bg-white"
                        autoComplete="off"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="detail-password">Nueva contraseña</Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Input
                            id="detail-password"
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Dejar vacío para no cambiarla"
                            className="h-10 bg-white pr-9"
                            autoComplete="new-password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted"
                            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                          >
                            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                          </button>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-lg"
                          title="Generar contraseña aleatoria"
                          onClick={() => {
                            setPassword(randomPassword());
                            setShowPassword(true);
                          }}
                        >
                          <Wand2 />
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {password && <CopyButton value={password} label="Copiar contraseña" />}
                    <Button variant="secondary" size="sm" onClick={resetPassword} disabled={busy !== null}>
                      {busy === "reset" ? <Loader2 className="animate-spin" /> : <KeyRound />}
                      Generar y guardar nueva contraseña
                    </Button>
                  </div>
                </section>
              )}

              <Separator />

              {/* Cuentas asociadas */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <Mail className="size-4 text-primary" /> Cuentas asociadas
                    <Badge variant="secondary">{user.accounts.length}</Badge>
                  </h3>
                  {selectedAccounts.length > 0 && (
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={busy !== null}
                      onClick={() =>
                        unassign(selectedAccounts, `Se quitarán ${selectedAccounts.length} cuenta(s) de ${user.fullName}.`)
                      }
                    >
                      <Trash2 /> Quitar seleccionadas ({selectedAccounts.length})
                    </Button>
                  )}
                </div>

                {user.accounts.length === 0 ? (
                  <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                    Este usuario aún no tiene cuentas asociadas.
                  </p>
                ) : (
                  <div className="overflow-hidden rounded-xl border bg-white">
                    <label className="flex cursor-pointer items-center gap-3 border-b bg-muted/40 px-3 py-2 text-sm font-medium">
                      <Checkbox
                        checked={allSelected}
                        indeterminate={selectedAccounts.length > 0 && !allSelected}
                        onCheckedChange={toggleAll}
                      />
                      Seleccionar todas
                    </label>
                    <ul className="max-h-60 divide-y overflow-y-auto">
                      {user.accounts.map((account) => (
                        <li key={account.id} className="flex items-center gap-3 px-3 py-2">
                          <Checkbox
                            checked={selectedAccounts.includes(account.id)}
                            onCheckedChange={() => toggleOne(account.id)}
                            aria-label={`Seleccionar ${account.email}`}
                          />
                          <span className="min-w-0 flex-1 truncate text-sm">{account.email}</span>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-muted-foreground hover:text-destructive"
                            title="Quitar esta cuenta"
                            disabled={busy !== null}
                            onClick={() => unassign([account.id], `Se quitará ${account.email} de ${user.fullName}.`)}
                          >
                            <Trash2 />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Asignar cuentas nuevas desde las disponibles */}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="flex-1">
                    <AccountMultiPicker
                      selected={toAssign}
                      onChange={setToAssign}
                      exclude={user.accounts.map((a) => a.id)}
                    />
                  </div>
                  <Button onClick={assign} disabled={toAssign.length === 0 || busy !== null} className="h-10">
                    {busy === "assign" ? <Loader2 className="animate-spin" /> : <Plus />}
                    Asignar
                  </Button>
                </div>
              </section>

              {/* Usuarios creados por esta persona */}
              {(user.role !== "client" || user.createdUsers.length > 0) && (
                <>
                  <Separator />
                  <section className="space-y-3">
                    <h3 className="flex items-center gap-2 text-sm font-semibold">
                      <Users className="size-4 text-primary" /> Usuarios creados
                      <Badge variant="secondary">{user.createdUsers.length}</Badge>
                    </h3>
                    {user.createdUsers.length === 0 ? (
                      <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                        Esta persona todavía no ha creado usuarios.
                      </p>
                    ) : (
                      <ul className="grid gap-2 sm:grid-cols-2">
                        {user.createdUsers.map((created) => (
                          <li key={created.id}>
                            <button
                              type="button"
                              onClick={() => onOpenUser(created.id)}
                              className="flex w-full items-center gap-3 rounded-xl border bg-white p-2.5 text-left transition hover:border-primary/40 hover:bg-blue-50/50"
                            >
                              <UserAvatar name={created.fullName} className="size-8" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{created.fullName}</p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {created.phone ?? "Sin teléfono"} · {created.accountsCount} cuentas
                                </p>
                              </div>
                              <RoleBadge role={created.role} className="hidden sm:inline-flex" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </>
              )}
            </div>
          )}

          {isCurrent && form && (
            <DialogFooter className="sticky bottom-0 m-0 flex-col-reverse gap-2 rounded-none bg-white/95 p-4 backdrop-blur sm:flex-row sm:justify-between sm:px-6">
              <Button variant="destructive" onClick={remove} disabled={busy !== null}>
                {busy === "delete" ? <Loader2 className="animate-spin" /> : <Trash2 />}
                Eliminar usuario
              </Button>
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <Button variant="outline" onClick={onClose}>
                  Cerrar
                </Button>
                <Button onClick={save} disabled={busy !== null}>
                  {busy === "save" ? <Loader2 className="animate-spin" /> : <Save />}
                  Confirmar cambios
                </Button>
              </div>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <CredentialsDialog credentials={credentials} onClose={() => setCredentials(null)} />
    </>
  );
}
