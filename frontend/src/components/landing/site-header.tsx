"use client";

/**
 * Header público (landing). Es fijo arriba, semitransparente y con desenfoque de fondo.
 * En celulares los enlaces se agrupan en un menú lateral (Sheet).
 */
import { useState } from "react";
import Link from "next/link";
import { LayoutDashboard, LogIn, Menu } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/providers/auth-provider";

const LINKS = [
  { href: "#caracteristicas", label: "Características" },
  { href: "#precios", label: "Precios" },
  { href: "#preguntas", label: "Preguntas" },
];

export function SiteHeader() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  // Si ya hay sesión, el botón lleva directo al panel.
  const cta = user ? (
    <Button render={<Link href="/panel" />} nativeButton={false} className="shadow-md shadow-blue-600/20">
      <LayoutDashboard /> Ir al panel
    </Button>
  ) : (
    <Button render={<Link href="/login" />} nativeButton={false} className="shadow-md shadow-blue-600/20">
      <LogIn /> Iniciar sesión
    </Button>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-white/40 bg-white/55 backdrop-blur-xl supports-backdrop-filter:bg-white/45">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Brand />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-white/70 hover:text-primary"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:block">{cta}</div>

        {/* Menú móvil */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger render={<Button variant="ghost" size="icon-lg" className="md:hidden" aria-label="Abrir menú" />}>
            <Menu />
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetHeader>
              <SheetTitle>Menú</SheetTitle>
            </SheetHeader>
            <nav className="flex flex-col gap-1 px-4" aria-label="Móvil">
              {LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-4">{cta}</div>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
