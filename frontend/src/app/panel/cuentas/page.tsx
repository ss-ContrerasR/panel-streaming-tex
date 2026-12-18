"use client";

/**
 * Sección "Cuentas" (solo superadmin).
 *
 *  1. Elige un usuario con el buscador.
 *  2. Pega los correos en el textarea: separados por comas, espacios o saltos de línea (o mezclados).
 *  3. Revisa la vista previa (válidos, repetidos, inválidos) y pulsa "Asignar".
 *
 * Abajo se listan todas las cuentas con sus usuarios.
 */
import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, CopyX, Info, Loader2, Mail, MailPlus, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AccountsBrowser } from "@/components/panel/browsers";
import { UserCombobox } from "@/components/panel/pickers";
import { RoleGuard } from "@/components/panel/role-guard";
import { PageHeader, RoleBadge } from "@/components/panel/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, getErrorMessage } from "@/lib/api";
import { parseEmailList } from "@/lib/emails";
import type { AssignResult, User } from "@/lib/types";
import { useConfirm } from "@/providers/confirm-provider";
import { usePanelData } from "@/providers/panel-data-provider";

/** Bloque del resumen con una lista de correos. */
function ResultGroup({
  title,
  emails,
  icon: Icon,
  className,
}: {
  title: string;
  emails: string[];
  icon: typeof Mail;
  className: string;
}) {
  if (emails.length === 0) return null;
  return (
    <div className={`rounded-xl border p-3 ${className}`}>
      <p className="mb-2 flex items-center gap-2 text-sm font-medium">
        <Icon className="size-4" /> {title} ({emails.length})
      </p>
      <div className="flex flex-wrap gap-1.5">
        {emails.map((e) => (
          <Badge key={e} variant="outline" className="bg-white/70 font-normal">
            {e}
          </Badge>
        ))}
      </div>
    </div>
  );
}

function AssignAccounts() {
  const confirm = useConfirm();
  const { invalidate } = usePanelData();
  const [user, setUser] = useState<User | null>(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<AssignResult | null>(null);

  // Vista previa en vivo de lo que se va a asignar.
  const preview = useMemo(() => parseEmailList(text), [text]);
  const alreadyHas = useMemo(() => {
    const owned = new Set(user?.accounts.map((a) => a.email) ?? []);
    return preview.valid.filter((e) => owned.has(e));
  }, [preview, user]);
  const newOnes = preview.valid.length - alreadyHas.length;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return toast.error("Selecciona un usuario");
    if (preview.valid.length === 0) return toast.error("Escribe al menos un correo válido");

    const ok = await confirm({
      title: "¿Asignar cuentas?",
      description: `Se asignarán ${newOnes} cuenta(s) nueva(s) a ${user.fullName}.${
        alreadyHas.length ? ` ${alreadyHas.length} ya las tenía y se omitirán.` : ""
      }`,
      confirmText: "Sí, asignar",
    });
    if (!ok) return;

    setSaving(true);
    try {
      const res = await api.accounts.assign(user.id, text);
      setResult(res);
      if (res.assigned.length > 0) toast.success(`${res.assigned.length} cuenta(s) asignada(s) con éxito`);
      else toast.info("No había cuentas nuevas para asignar");
      setText("");
      // Actualizamos el usuario seleccionado para que la vista previa refleje sus cuentas nuevas.
      setUser(await api.users.get(user.id));
      invalidate();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="space-y-5 rounded-2xl border bg-white/80 p-4 shadow-sm backdrop-blur sm:p-6"
      aria-labelledby="asignar-title"
    >
      <div>
        <h2 id="asignar-title" className="flex items-center gap-2 text-lg font-semibold">
          <MailPlus className="size-5 text-primary" /> Asignar cuentas a un usuario
        </h2>
        <p className="text-sm text-muted-foreground">
          Una cuenta puede estar en varios usuarios, pero no repetida en el mismo usuario.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Usuario</Label>
            <UserCombobox
              value={user}
              onChange={(u) => {
                setUser(u);
                setResult(null);
              }}
            />
            {user && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <RoleBadge role={user.role} />
                Tiene {user.accounts.length} cuenta(s) asignada(s)
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="emails">Cuentas (correos)</Label>
            <Textarea
              id="emails"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={"test@123.com test2@321.com, test3@231.com\notra@correo.com"}
              className="min-h-40 bg-white font-mono text-sm"
            />
            <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              Separa los correos con comas, espacios o saltos de línea. Puedes mezclarlos.
            </p>
          </div>

          <Button type="submit" disabled={saving || !user || newOnes === 0} className="h-11 w-full sm:w-auto">
            {saving ? <Loader2 className="animate-spin" /> : <Send />}
            Asignar {newOnes > 0 ? `${newOnes} cuenta(s)` : "cuentas"}
          </Button>
        </div>

        {/* Vista previa y resultado */}
        <div className="space-y-3">
          <p className="text-sm font-medium">Vista previa</p>
          {text.trim() === "" && !result && (
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
              Escribe o pega correos para ver aquí cuáles se van a asignar.
            </p>
          )}
          {text.trim() !== "" && (
            <>
              <ResultGroup
                title="Se asignarán"
                emails={preview.valid.filter((e) => !alreadyHas.includes(e))}
                icon={CheckCircle2}
                className="border-emerald-200 bg-emerald-50 text-emerald-800"
              />
              <ResultGroup
                title="El usuario ya las tiene"
                emails={alreadyHas}
                icon={Info}
                className="border-blue-200 bg-blue-50 text-blue-800"
              />
              <ResultGroup
                title="Repetidas en el texto"
                emails={preview.duplicated}
                icon={CopyX}
                className="border-amber-200 bg-amber-50 text-amber-800"
              />
              <ResultGroup
                title="No son correos válidos"
                emails={preview.invalid}
                icon={XCircle}
                className="border-rose-200 bg-rose-50 text-rose-800"
              />
            </>
          )}
          {result && text.trim() === "" && (
            <>
              <p className="text-xs text-muted-foreground">Resultado de la última asignación:</p>
              <ResultGroup
                title="Asignadas"
                emails={result.assigned}
                icon={CheckCircle2}
                className="border-emerald-200 bg-emerald-50 text-emerald-800"
              />
              <ResultGroup
                title="Ya estaban asignadas"
                emails={result.alreadyAssigned}
                icon={Info}
                className="border-blue-200 bg-blue-50 text-blue-800"
              />
              <ResultGroup
                title="Omitidas"
                emails={[...result.invalid, ...result.notAllowed]}
                icon={AlertCircle}
                className="border-rose-200 bg-rose-50 text-rose-800"
              />
            </>
          )}
        </div>
      </div>
    </form>
  );
}

export default function AccountsPage() {
  return (
    <RoleGuard roles={["superadmin"]}>
      <div className="space-y-8">
        <PageHeader
          icon={Mail}
          title="Cuentas"
          description="Asigna cuentas a los usuarios y consulta quién tiene cada una."
        />
        <AssignAccounts />
        <section className="space-y-4" aria-labelledby="todas-title">
          <div>
            <h2 id="todas-title" className="flex items-center gap-2 text-lg font-semibold">
              <Mail className="size-5 text-primary" /> Todas las cuentas
            </h2>
            <p className="text-sm text-muted-foreground">
              Cada cuenta con sus usuarios asociados. Pulsa el ojo para ver o editar al usuario.
            </p>
          </div>
          <AccountsBrowser pageSize={10} />
        </section>
      </div>
    </RoleGuard>
  );
}
