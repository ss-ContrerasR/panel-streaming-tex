"use client";

/**
 * Modal que muestra las credenciales generadas (usuario + contraseña) con botones para copiarlas.
 * La contraseña solo la conoce el panel en este momento: el backend guarda únicamente su hash.
 */
import { KeyRound, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Credentials } from "@/lib/types";
import { CopyButton } from "./shared";

/** Fila con etiqueta, valor y botón de copiar. */
export function CredentialRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground uppercase">{label}</p>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg border bg-slate-50 px-3 py-2 font-mono text-sm select-all">
          {value}
        </code>
        <CopyButton value={value} label="Copiar" />
      </div>
    </div>
  );
}

/** Texto listo para pegar en un chat con todas las credenciales. */
export function credentialsText(credentials: Credentials) {
  const loginUrl = typeof window !== "undefined" ? `${window.location.origin}/login` : "/login";
  return [
    `Panel: ${loginUrl}`,
    `Usuario: ${credentials.username}`,
    credentials.email ? `Correo: ${credentials.email}` : null,
    `Contraseña: ${credentials.password}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function CredentialsDialog({ credentials, onClose }: { credentials: Credentials | null; onClose: () => void }) {
  return (
    <Dialog open={credentials !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-1 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            <KeyRound className="size-5" />
          </div>
          <DialogTitle>Credenciales de acceso</DialogTitle>
          <DialogDescription>Compártelas con la persona para que pueda iniciar sesión en el panel.</DialogDescription>
        </DialogHeader>

        {credentials && (
          <div className="space-y-3">
            <CredentialRow label="Usuario" value={credentials.username} />
            {credentials.email && <CredentialRow label="Correo (también sirve para entrar)" value={credentials.email} />}
            <CredentialRow label="Contraseña" value={credentials.password} />
            <p className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" />
              Por seguridad la contraseña no se guarda en texto plano. Cópiala antes de salir del panel.
            </p>
          </div>
        )}

        <DialogFooter>
          {credentials && <CopyButton value={credentialsText(credentials)} label="Copiar todo" />}
          <Button onClick={onClose}>Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
