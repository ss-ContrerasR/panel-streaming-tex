"use client";

/**
 * Sección "Registro" (solo superadmin).
 *
 * Es la única forma de crear un usuario con acceso al panel: al registrarlo se
 * genera un nombre de usuario y una contraseña aleatoria de 15 caracteres.
 * Las credenciales se muestran en un modal con botón de copiar y, aunque se
 * cierre el modal, siguen disponibles en esta página para volver a copiarlas.
 */
import { useState } from "react";
import { History, KeyRound, Loader2, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { CredentialRow, CredentialsDialog, credentialsText } from "@/components/panel/credentials-dialog";
import { RoleGuard } from "@/components/panel/role-guard";
import { CopyButton, PageHeader } from "@/components/panel/shared";
import { EMPTY_USER_FORM, UserFormFields } from "@/components/panel/user-form-fields";
import { Button } from "@/components/ui/button";
import { api, getErrorMessage } from "@/lib/api";
import type { Credentials, UserFormValues } from "@/lib/types";
import { useConfirm } from "@/providers/confirm-provider";
import { usePanelData } from "@/providers/panel-data-provider";

/**
 * Las credenciales recientes se guardan en sessionStorage: sobreviven a cambiar
 * de sección, pero se borran al cerrar la pestaña (no quedan guardadas para siempre).
 */
const STORAGE_KEY = "streaming-panel.recent-credentials";

interface RecentCredential extends Credentials {
  fullName: string;
  createdAt: string;
}

export default function RegisterPage() {
  const confirm = useConfirm();
  const { invalidate } = usePanelData();
  const [form, setForm] = useState<UserFormValues>(EMPTY_USER_FORM);
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState<Credentials | null>(null);
  // El panel solo se renderiza en el navegador (tras validar la sesión), así que
  // podemos leer sessionStorage al inicializar el estado.
  const [recent, setRecent] = useState<RecentCredential[]>(() => {
    const saved = typeof window !== "undefined" ? sessionStorage.getItem(STORAGE_KEY) : null;
    return saved ? (JSON.parse(saved) as RecentCredential[]) : [];
  });

  const saveRecent = (list: RecentCredential[]) => {
    setRecent(list);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.fullName.trim()) return toast.error("El nombre completo es obligatorio");

    const ok = await confirm({
      title: "¿Registrar a esta persona?",
      description: `Se creará el acceso al panel para ${form.fullName.trim()} y se generará su contraseña.`,
      confirmText: "Sí, registrar",
    });
    if (!ok) return;

    setSaving(true);
    try {
      const { user, credentials } = await api.users.register({
        fullName: form.fullName,
        email: form.email || null,
        phone: form.phone || null,
        whatsapp: form.whatsapp || null,
        role: form.role,
      });
      toast.success("Usuario registrado con éxito");
      saveRecent([{ ...credentials, fullName: user.fullName, createdAt: user.createdAt }, ...recent].slice(0, 10));
      setDialog(credentials);
      setForm(EMPTY_USER_FORM);
      invalidate();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <RoleGuard roles={["superadmin"]}>
      <div className="space-y-6">
        <PageHeader
          icon={UserPlus}
          title="Registro"
          description="Crea personas con acceso al panel. Se genera una contraseña aleatoria de 15 caracteres."
        />

        <div className="grid gap-6 lg:grid-cols-5">
          {/* Formulario */}
          <form
            onSubmit={submit}
            className="space-y-5 rounded-2xl border bg-white/80 p-4 shadow-sm backdrop-blur sm:p-6 lg:col-span-3"
          >
            <div>
              <h2 className="text-lg font-semibold">Datos de la persona</h2>
              <p className="text-sm text-muted-foreground">Solo el nombre es obligatorio.</p>
            </div>
            <UserFormFields values={form} onChange={setForm} showRole idPrefix="register" />
            <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-sm text-blue-800">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" />
              Podrá iniciar sesión con el usuario generado{form.email ? " o con su correo" : ""} y la contraseña que
              verás al registrar.
            </div>
            <Button type="submit" disabled={saving} className="h-11 w-full sm:w-auto">
              {saving ? <Loader2 className="animate-spin" /> : <KeyRound />}
              Registrar y generar contraseña
            </Button>
          </form>

          {/* Credenciales recientes */}
          <aside className="space-y-3 rounded-2xl border bg-white/80 p-4 shadow-sm backdrop-blur sm:p-6 lg:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-semibold">
                <History className="size-4 text-primary" /> Credenciales recientes
              </h2>
              {recent.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => saveRecent([])} title="Limpiar lista">
                  <Trash2 /> Limpiar
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Se conservan hasta que cierres esta pestaña, para que puedas volver a copiarlas.
            </p>
            {recent.length === 0 ? (
              <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                Aquí aparecerán las credenciales que generes.
              </p>
            ) : (
              <ul className="space-y-3">
                {recent.map((item) => (
                  <li key={`${item.username}-${item.createdAt}`} className="space-y-3 rounded-xl border bg-white p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-medium">{item.fullName}</p>
                      <CopyButton value={credentialsText(item)} label="Copiar todo" />
                    </div>
                    <CredentialRow label="Usuario" value={item.username} />
                    <CredentialRow label="Contraseña" value={item.password} />
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>

        <CredentialsDialog credentials={dialog} onClose={() => setDialog(null)} />
      </div>
    </RoleGuard>
  );
}
