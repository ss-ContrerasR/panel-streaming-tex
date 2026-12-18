"use client";

/**
 * Campos del formulario de usuario. Se reutiliza en:
 *  - Crear usuario (sección Usuarios)
 *  - Editar usuario (modal de detalle)
 *  - Registro (crear usuario con acceso al panel)
 *
 * Solo el nombre es obligatorio. El selector de rol solo se muestra al superadmin.
 */
import { Mail, MessageCircle, Phone, ShieldCheck, UserRound } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ROLE_LABELS } from "@/lib/format";
import type { AssignableRole, UserFormValues } from "@/lib/types";

export const EMPTY_USER_FORM: UserFormValues = { fullName: "", email: "", phone: "", whatsapp: "", role: "client" };

export const ROLE_OPTIONS: { value: AssignableRole; label: string }[] = [
  { value: "client", label: ROLE_LABELS.client },
  { value: "admin", label: ROLE_LABELS.admin },
];

/** Selector de rol (Cliente / Administrador). */
export function RoleSelect({
  value,
  onChange,
  id,
  className,
}: {
  value: AssignableRole;
  onChange: (role: AssignableRole) => void;
  id?: string;
  className?: string;
}) {
  return (
    <Select items={ROLE_OPTIONS} value={value} onValueChange={(v) => v && onChange(v as AssignableRole)}>
      <SelectTrigger id={id} className={className ?? "h-10 w-full bg-white"}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ROLE_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Campo con etiqueta e icono. */
function Field({
  id,
  label,
  icon: Icon,
  required,
  children,
}: {
  id: string;
  label: string;
  icon: typeof Mail;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="flex items-center gap-1.5 text-sm">
        <Icon className="size-3.5 text-muted-foreground" />
        {label}
        {required ? <span className="text-destructive">*</span> : <span className="text-xs text-muted-foreground">(opcional)</span>}
      </Label>
      {children}
    </div>
  );
}

export function UserFormFields({
  values,
  onChange,
  showRole,
  idPrefix = "user",
}: {
  values: UserFormValues;
  onChange: (values: UserFormValues) => void;
  showRole: boolean;
  idPrefix?: string;
}) {
  const set = <K extends keyof UserFormValues>(key: K, value: UserFormValues[K]) => onChange({ ...values, [key]: value });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field id={`${idPrefix}-name`} label="Nombre completo" icon={UserRound} required>
          <Input
            id={`${idPrefix}-name`}
            value={values.fullName}
            onChange={(e) => set("fullName", e.target.value)}
            placeholder="Ej: Pepito Pérez"
            className="h-10 bg-white"
            required
            autoComplete="off"
          />
        </Field>
      </div>
      <Field id={`${idPrefix}-phone`} label="Teléfono" icon={Phone}>
        <Input
          id={`${idPrefix}-phone`}
          type="tel"
          inputMode="tel"
          value={values.phone}
          onChange={(e) => set("phone", e.target.value)}
          placeholder="3001234567"
          className="h-10 bg-white"
        />
      </Field>
      <Field id={`${idPrefix}-whatsapp`} label="WhatsApp" icon={MessageCircle}>
        <Input
          id={`${idPrefix}-whatsapp`}
          type="tel"
          inputMode="tel"
          value={values.whatsapp}
          onChange={(e) => set("whatsapp", e.target.value)}
          placeholder="3001234567"
          className="h-10 bg-white"
        />
      </Field>
      <div className={showRole ? "" : "sm:col-span-2"}>
        <Field id={`${idPrefix}-email`} label="Correo" icon={Mail}>
          <Input
            id={`${idPrefix}-email`}
            type="email"
            value={values.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder="correo@ejemplo.com"
            className="h-10 bg-white"
            autoComplete="off"
          />
        </Field>
      </div>
      {showRole && (
        <Field id={`${idPrefix}-role`} label="Rol" icon={ShieldCheck} required>
          <RoleSelect id={`${idPrefix}-role`} value={values.role} onChange={(role) => set("role", role)} />
        </Field>
      )}
    </div>
  );
}
