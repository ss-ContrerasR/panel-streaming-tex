"use client";

/**
 * Vista "General".
 *
 *  1. Estadísticas (las tarjetas de Cuentas y Usuarios abren un modal con buscador).
 *  2. Finanzas (solo superadmin).
 *  3. Buscador por cuentas o por usuarios.
 *  4. Tabla de todos los usuarios (el superadmin puede cambiar el rol desde ahí).
 */
import { useState } from "react";
import {
  KeyRound,
  LayoutDashboard,
  Mail,
  MailCheck,
  MailQuestion,
  Search,
  Shield,
  UserPlus,
  UserRound,
  Users,
} from "lucide-react";
import { AccountsBrowser, UsersBrowser } from "@/components/panel/browsers";
import dynamic from "next/dynamic";
import { PageHeader, StatCard } from "@/components/panel/shared";
import { UsersTable } from "@/components/panel/users-table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/providers/auth-provider";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Finanzas incluye la librería de gráficas (recharts), que es pesada. Se carga bajo
 * demanda: solo se descarga cuando entra el superadmin, y el resto de la página no espera.
 */
const FinanceSection = dynamic(
  () => import("@/components/panel/finance-section").then((m) => m.FinanceSection),
  { ssr: false, loading: () => <Skeleton className="h-96 w-full rounded-2xl" /> },
);

type ModalKind = "accounts" | "users" | null;

export default function GeneralPage() {
  const { user, isSuperadmin } = useAuth();
  const { data: stats, loading } = useApi(() => api.stats.overview(), []);
  const [modal, setModal] = useState<ModalKind>(null);

  const firstName = user?.fullName.split(" ")[0] ?? "";
  const s = stats;
  const isLoading = loading && !s;

  return (
    <div className="space-y-8">
      <PageHeader
        icon={LayoutDashboard}
        title={`Hola, ${firstName} 👋`}
        description={
          isSuperadmin
            ? "Este es el resumen general de tu sistema."
            : "Aquí ves las cuentas que tienes asignadas y los usuarios que has creado."
        }
      />

      {/* 1. Estadísticas */}
      <section aria-label="Estadísticas" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={isSuperadmin ? "Cuentas en el sistema" : "Mis cuentas asignadas"}
          value={s?.totalAccounts ?? 0}
          icon={Mail}
          tone="blue"
          loading={isLoading}
          hint={s && (isSuperadmin ? `${s.assignedAccounts} en uso` : `${s.assignedAccounts} asignadas a tus usuarios`)}
          onClick={() => setModal("accounts")}
        />
        <StatCard
          label={isSuperadmin ? "Usuarios" : "Mis usuarios"}
          value={s?.totalUsers ?? 0}
          icon={Users}
          tone="emerald"
          loading={isLoading}
          hint={s && `${s.usersWithAccounts} con cuentas asignadas`}
          onClick={() => setModal("users")}
        />
        <StatCard
          label="Administradores"
          value={s?.admins ?? 0}
          icon={Shield}
          tone="violet"
          loading={isLoading}
          hint={s && `${s.clients} clientes`}
        />
        <StatCard
          label="Nuevos este mes"
          value={s?.newUsersThisMonth ?? 0}
          icon={UserPlus}
          tone="amber"
          loading={isLoading}
          hint="Usuarios creados en el mes"
        />
        <StatCard label="Clientes" value={s?.clients ?? 0} icon={UserRound} tone="sky" loading={isLoading} />
        <StatCard
          label="Con acceso al panel"
          value={s?.panelUsers ?? 0}
          icon={KeyRound}
          tone="rose"
          loading={isLoading}
          hint="Tienen usuario y contraseña"
        />
        <StatCard
          label="Cuentas en uso"
          value={s?.assignedAccounts ?? 0}
          icon={MailCheck}
          tone="emerald"
          loading={isLoading}
          hint="Asignadas al menos a un usuario"
        />
        <StatCard
          label="Cuentas libres"
          value={s?.unassignedAccounts ?? 0}
          icon={MailQuestion}
          tone="amber"
          loading={isLoading}
          hint="Sin ningún usuario asignado"
        />
      </section>

      {/* 2. Finanzas */}
      {isSuperadmin && <FinanceSection />}

      {/* 3. Buscador */}
      <section aria-labelledby="buscador-title" className="space-y-4 rounded-2xl border bg-white/70 p-4 shadow-sm backdrop-blur sm:p-6">
        <div>
          <h2 id="buscador-title" className="flex items-center gap-2 text-lg font-semibold">
            <Search className="size-5 text-primary" /> Buscador
          </h2>
          <p className="text-sm text-muted-foreground">
            Busca una cuenta para ver todos sus usuarios, o un usuario para ver todas sus cuentas.
          </p>
        </div>
        <Tabs defaultValue="accounts">
          <TabsList className="mb-2">
            <TabsTrigger value="accounts">
              <Mail /> Por cuentas
            </TabsTrigger>
            <TabsTrigger value="users">
              <Users /> Por usuarios
            </TabsTrigger>
          </TabsList>
          <TabsContent value="accounts">
            <AccountsBrowser pageSize={5} />
          </TabsContent>
          <TabsContent value="users">
            <UsersBrowser pageSize={5} />
          </TabsContent>
        </Tabs>
      </section>

      {/* 4. Tabla de usuarios */}
      <section aria-labelledby="tabla-title" className="space-y-4">
        <div>
          <h2 id="tabla-title" className="flex items-center gap-2 text-lg font-semibold">
            <Users className="size-5 text-primary" /> Todos los usuarios
          </h2>
          <p className="text-sm text-muted-foreground">
            {isSuperadmin
              ? "Cambia el rol directamente o pulsa el lápiz para editar cualquier dato, incluida la contraseña."
              : "Pulsa un usuario para ver y editar su información."}
          </p>
        </div>
        <UsersTable inlineRole />
      </section>

      {/* Modales de las tarjetas */}
      <Dialog open={modal !== null} onOpenChange={(open) => !open && setModal(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{modal === "accounts" ? "Cuentas" : "Usuarios"}</DialogTitle>
            <DialogDescription>
              {modal === "accounts"
                ? "Escribe para filtrar por correo o por usuario asociado."
                : "Escribe para filtrar por nombre, teléfono, correo o cuenta."}
            </DialogDescription>
          </DialogHeader>
          {modal === "accounts" && <AccountsBrowser autoFocus />}
          {modal === "users" && <UsersBrowser autoFocus />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
