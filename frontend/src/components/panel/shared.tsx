"use client";

/**
 * Componentes pequeños y reutilizables del panel.
 * Se agrupan en un solo archivo porque son simples y se usan juntos.
 */
import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Crown, Inbox, Search, Shield, User as UserIcon, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { initials, ROLE_LABELS } from "@/lib/format";
import type { PaginationMeta, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

/* ─────────── Insignia de rol ─────────── */

const ROLE_STYLES: Record<Role, { className: string; icon: typeof Crown }> = {
  superadmin: { className: "bg-amber-100 text-amber-800 border-amber-200", icon: Crown },
  admin: { className: "bg-blue-100 text-blue-800 border-blue-200", icon: Shield },
  client: { className: "bg-emerald-100 text-emerald-800 border-emerald-200", icon: UserIcon },
};

export function RoleBadge({ role, className }: { role: Role; className?: string }) {
  const { className: style, icon: Icon } = ROLE_STYLES[role];
  return (
    <Badge variant="outline" className={cn("gap-1 font-medium", style, className)}>
      <Icon className="size-3" />
      {ROLE_LABELS[role]}
    </Badge>
  );
}

/* ─────────── Avatar con iniciales ─────────── */

export function UserAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <Avatar className={cn("size-9", className)}>
      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-semibold text-white">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

/* ─────────── Buscador ─────────── */

export function SearchInput({
  value,
  onChange,
  placeholder = "Buscar…",
  className,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className={cn("relative w-full", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="h-10 bg-white pr-9 pl-9"
        aria-label={placeholder}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted"
          aria-label="Limpiar búsqueda"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

/* ─────────── Paginación ─────────── */

export function PaginationBar({
  meta,
  onPageChange,
  className,
}: {
  meta: PaginationMeta | undefined;
  onPageChange: (page: number) => void;
  className?: string;
}) {
  if (!meta || meta.total === 0) return null;
  const from = (meta.page - 1) * meta.pageSize + 1;
  const to = Math.min(meta.page * meta.pageSize, meta.total);

  return (
    <div className={cn("flex flex-col items-center justify-between gap-3 sm:flex-row", className)}>
      <p className="text-sm text-muted-foreground">
        Mostrando <span className="font-medium text-foreground">{from}</span>–
        <span className="font-medium text-foreground">{to}</span> de{" "}
        <span className="font-medium text-foreground">{meta.total}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
          aria-label="Página anterior"
        >
          <ChevronLeft /> Anterior
        </Button>
        <span className="min-w-16 text-center text-sm text-muted-foreground">
          {meta.page} / {meta.totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
          aria-label="Página siguiente"
        >
          Siguiente <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

/* ─────────── Estado vacío ─────────── */

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
}: {
  title: string;
  description?: string;
  icon?: typeof Inbox;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-white/60 px-6 py-12 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon className="size-6" />
      </div>
      <p className="font-medium">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/* ─────────── Lista cargando ─────────── */

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  );
}

/* ─────────── Botón copiar ─────────── */

export function CopyButton({ value, label = "Copiar", className }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Copiado al portapapeles");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("No se pudo copiar. Selecciona el texto y cópialo manualmente.");
    }
  };

  return (
    <Button type="button" variant="outline" size="sm" onClick={copy} className={className}>
      {copied ? <Check className="text-emerald-600" /> : <Copy />}
      {copied ? "Copiado" : label}
    </Button>
  );
}

/* ─────────── Encabezado de página ─────────── */

export function PageHeader({
  title,
  description,
  icon: Icon,
  actions,
}: {
  title: string;
  description?: string;
  icon?: typeof Inbox;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="hidden size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20 sm:flex">
            <Icon className="size-5" />
          </div>
        )}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground sm:text-base">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ─────────── Tarjeta de estadística ─────────── */

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "blue",
  onClick,
  loading,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: typeof Inbox;
  tone?: "blue" | "emerald" | "amber" | "violet" | "rose" | "sky";
  onClick?: () => void;
  loading?: boolean;
}) {
  const tones = {
    blue: "from-blue-500 to-blue-600 shadow-blue-500/25",
    emerald: "from-emerald-500 to-emerald-600 shadow-emerald-500/25",
    amber: "from-amber-400 to-orange-500 shadow-amber-500/25",
    violet: "from-violet-500 to-purple-600 shadow-violet-500/25",
    rose: "from-rose-500 to-pink-600 shadow-rose-500/25",
    sky: "from-sky-400 to-cyan-500 shadow-sky-500/25",
  };
  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "group flex w-full items-start gap-4 rounded-2xl border bg-white/80 p-4 text-left shadow-sm backdrop-blur transition sm:p-5",
        onClick && "cursor-pointer hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
      )}
    >
      <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg", tones[tone])}>
        <Icon className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted-foreground">{label}</p>
        {loading ? (
          <Skeleton className="mt-1 h-7 w-20" />
        ) : (
          <p className="truncate text-2xl font-semibold tracking-tight">{value}</p>
        )}
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
        {onClick && <p className="mt-1 text-xs font-medium text-primary opacity-80 group-hover:opacity-100">Ver detalle →</p>}
      </div>
    </Wrapper>
  );
}
