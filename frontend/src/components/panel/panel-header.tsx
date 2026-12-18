"use client";

/**
 * Header del panel: logo, navegación (según el rol) y menú del usuario.
 * Semitransparente con desenfoque; en celulares la navegación va en un menú lateral.
 */
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LogOut, Menu } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ROLE_LABELS } from "@/lib/format";
import { navForRole } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { RoleBadge, UserAvatar } from "./shared";

export function PanelHeader() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (!user) return null;
  const items = navForRole(user.role);
  const isActive = (href: string) => (href === "/panel" ? pathname === "/panel" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-white/50 bg-white/60 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        {/* Menú móvil */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger render={<Button variant="ghost" size="icon-lg" className="md:hidden" aria-label="Abrir menú" />}>
            <Menu />
          </SheetTrigger>
          <SheetContent side="left" className="w-72">
            <SheetHeader>
              <SheetTitle>
                <Brand href="/panel" />
              </SheetTitle>
            </SheetHeader>
            <nav className="flex flex-col gap-1 px-3" aria-label="Panel móvil">
              {items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                    isActive(item.href) ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                  )}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Link>
              ))}
            </nav>
          </SheetContent>
        </Sheet>

        <Brand href="/panel" className="mr-2" />

        {/* Navegación de escritorio */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Panel">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
                isActive(item.href)
                  ? "bg-primary text-primary-foreground shadow-md shadow-blue-600/20"
                  : "text-slate-600 hover:bg-white/80 hover:text-primary",
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Menú de usuario */}
        <div className="ml-auto">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" className="h-11 gap-2 rounded-full pr-1 pl-1 sm:pr-3" />}
            >
              <UserAvatar name={user.fullName} className="size-8" />
              <span className="hidden max-w-36 truncate text-sm font-medium sm:inline">{user.fullName}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="space-y-1.5 py-2">
                  <p className="truncate text-sm font-medium text-foreground">{user.fullName}</p>
                  <p className="truncate text-xs font-normal">{user.email ?? `@${user.username}`}</p>
                  <RoleBadge role={user.role} />
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<Link href="/" />}>
                <Home /> Página de inicio
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={logout}>
                <LogOut /> Cerrar sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <span className="sr-only">{ROLE_LABELS[user.role]}</span>
        </div>
      </div>
    </header>
  );
}
