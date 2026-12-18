"use client";

/**
 * Protege una página según el rol. Si el usuario no tiene permiso muestra un aviso.
 * (El backend también valida los permisos: esto es solo para la interfaz.)
 */
import Link from "next/link";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Role } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";
import { EmptyState } from "./shared";

export function RoleGuard({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user } = useAuth();
  if (user && roles.includes(user.role)) return <>{children}</>;

  return (
    <EmptyState
      icon={ShieldX}
      title="No tienes acceso a esta sección"
      description="Esta sección es exclusiva del superadministrador."
      action={
        <Button render={<Link href="/panel" />} nativeButton={false}>
          Volver a General
        </Button>
      }
    />
  );
}
