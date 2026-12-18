"use client";

/**
 * Sección "Usuarios": CRUD completo.
 *  - Crear (botón "Nuevo usuario")
 *  - Listar con buscador y paginación
 *  - Ver / editar en un modal (clic en el usuario o en el ojo)
 *  - Eliminar (papelera)
 * Solo el superadmin puede elegir el rol al crear; los demás siempre crean "Clientes".
 */
import { useState } from "react";
import { Loader2, Plus, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/panel/shared";
import { EMPTY_USER_FORM, UserFormFields } from "@/components/panel/user-form-fields";
import { UsersTable } from "@/components/panel/users-table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api, getErrorMessage } from "@/lib/api";
import type { UserFormValues } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";
import { useConfirm } from "@/providers/confirm-provider";
import { usePanelData } from "@/providers/panel-data-provider";
import { useUserDialog } from "@/providers/user-dialog-provider";

function CreateUserDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { isSuperadmin } = useAuth();
  const confirm = useConfirm();
  const { invalidate } = usePanelData();
  const { openUser } = useUserDialog();
  const [form, setForm] = useState<UserFormValues>(EMPTY_USER_FORM);
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.fullName.trim()) return toast.error("El nombre completo es obligatorio");

    const ok = await confirm({
      title: "¿Crear este usuario?",
      description: `Se creará a ${form.fullName.trim()}.`,
      confirmText: "Sí, crear",
    });
    if (!ok) return;

    setSaving(true);
    try {
      const user = await api.users.create({
        fullName: form.fullName,
        email: form.email || null,
        phone: form.phone || null,
        whatsapp: form.whatsapp || null,
        ...(isSuperadmin ? { role: form.role } : {}),
      });
      toast.success("Usuario creado con éxito", {
        action: { label: "Asignar cuentas", onClick: () => openUser(user.id) },
      });
      invalidate();
      setForm(EMPTY_USER_FORM);
      onOpenChange(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <div className="mb-1 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UserPlus className="size-5" />
            </div>
            <DialogTitle>Nuevo usuario</DialogTitle>
            <DialogDescription>Solo el nombre es obligatorio. Luego podrás asignarle cuentas.</DialogDescription>
          </DialogHeader>
          <UserFormFields values={form} onChange={setForm} showRole={isSuperadmin} idPrefix="create" />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="animate-spin" /> : <Plus />} Crear usuario
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function UsersPage() {
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Users}
        title="Usuarios"
        description="Crea, busca, edita y elimina usuarios. Pulsa un usuario para ver toda su información."
      />
      <UsersTable
        toolbar={
          <Button onClick={() => setCreating(true)} className="h-10 w-full sm:w-auto">
            <Plus /> Nuevo usuario
          </Button>
        }
      />
      <CreateUserDialog open={creating} onOpenChange={setCreating} />
    </div>
  );
}
