"use client";

/**
 * Layout de todas las páginas del panel (/panel/*).
 *
 * - Exige sesión: si no hay usuario, redirige al login.
 * - Monta los proveedores del panel: datos sincronizados, confirmaciones y modal de usuario.
 */
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { PanelHeader } from "@/components/panel/panel-header";
import { useAuth } from "@/providers/auth-provider";
import { ConfirmProvider } from "@/providers/confirm-provider";
import { PanelDataProvider } from "@/providers/panel-data-provider";
import { UserDialogProvider } from "@/providers/user-dialog-provider";

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="size-5 animate-spin text-primary" /> Cargando panel…
      </div>
    );
  }

  return (
    <PanelDataProvider>
      <ConfirmProvider>
        <UserDialogProvider>
          <PanelHeader />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
        </UserDialogProvider>
      </ConfirmProvider>
    </PanelDataProvider>
  );
}
