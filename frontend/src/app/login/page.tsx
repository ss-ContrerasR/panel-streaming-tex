"use client";

/**
 * Inicio de sesión.
 * Se puede entrar con correo, nombre de usuario o teléfono + contraseña.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, LogIn, Mail, ShieldCheck, Users, Zap } from "lucide-react";
import { toast } from "sonner";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getErrorMessage } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, login } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Si ya hay sesión activa, vamos directo al panel.
  useEffect(() => {
    if (!loading && user) router.replace("/panel");
  }, [loading, user, router]);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const logged = await login(identifier.trim(), password);
      toast.success(`¡Bienvenido, ${logged.fullName.split(" ")[0]}!`);
      router.replace("/panel");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      {/* Columna decorativa (solo pantallas grandes) */}
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-700 to-sky-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-sky-400/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 size-[28rem] rounded-full bg-indigo-400/30 blur-3xl" />

        <Brand className="relative text-white [&_span.text-primary]:text-sky-200" />

        <div className="relative max-w-md space-y-6">
          <h2 className="text-4xl leading-tight font-bold">Tus cuentas y usuarios, bajo control.</h2>
          <p className="text-blue-100">
            Asigna cuentas en segundos, revisa quién tiene cada una y sigue tus ganancias desde un solo lugar.
          </p>
          <ul className="space-y-3 text-sm">
            {[
              { icon: Zap, text: "Asignación masiva de correos" },
              { icon: Users, text: "Administradores y clientes con permisos" },
              { icon: ShieldCheck, text: "Acceso seguro con contraseñas cifradas" },
            ].map((item) => (
              <li key={item.text} className="flex items-center gap-3">
                <span className="flex size-8 items-center justify-center rounded-lg bg-white/15 backdrop-blur">
                  <item.icon className="size-4" />
                </span>
                {item.text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-blue-200">© StreamPanel</p>
      </section>

      {/* Formulario */}
      <section className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Brand />
          </div>

          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-primary"
          >
            <ArrowLeft className="size-4" /> Volver al inicio
          </Link>

          <div className="rounded-3xl border border-white/70 bg-white/80 p-6 shadow-xl shadow-blue-900/10 backdrop-blur-xl sm:p-8">
            <div className="mb-6 space-y-2">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/30">
                <Lock className="size-5" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight">Iniciar sesión</h1>
              <p className="text-sm text-muted-foreground">Ingresa con tu correo o usuario y tu contraseña.</p>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="identifier">Correo o usuario</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="identifier"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="tucorreo@ejemplo.com"
                    autoComplete="username"
                    className="h-11 bg-white pl-9"
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Contraseña</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="h-11 bg-white pr-10 pl-9"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:bg-muted"
                    aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                disabled={submitting}
                className="h-11 w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-base shadow-lg shadow-blue-600/25 hover:from-blue-700 hover:to-indigo-700"
              >
                {submitting ? <Loader2 className="animate-spin" /> : <LogIn />}
                {submitting ? "Ingresando…" : "Ingresar"}
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-muted-foreground">
              ¿No tienes acceso? Solicítalo al administrador del panel.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
