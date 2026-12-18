/**
 * Página pública (landing): presenta el panel y sus planes de precios.
 * Es un Server Component: no necesita JavaScript en el navegador salvo el header.
 */
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  KeyRound,
  Mail,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { SiteHeader } from "@/components/landing/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FEATURES = [
  {
    icon: Users,
    title: "Gestión de usuarios",
    text: "Crea, edita y elimina usuarios con buscador, paginación y toda su información a un clic.",
  },
  {
    icon: Mail,
    title: "Asignación de cuentas",
    text: "Pega correos separados por comas o espacios y asígnalos a un usuario en segundos.",
  },
  {
    icon: Search,
    title: "Búsqueda inteligente",
    text: "Busca por cuenta para ver quién la tiene, o por usuario para ver todas sus cuentas.",
  },
  {
    icon: BarChart3,
    title: "Finanzas claras",
    text: "Inversión, ganancias, utilidad neta y ROI del mes y del año en un solo vistazo.",
  },
  {
    icon: ShieldCheck,
    title: "Roles y permisos",
    text: "Administradores y clientes solo ven las cuentas y usuarios que les corresponden.",
  },
  {
    icon: Smartphone,
    title: "Desde cualquier dispositivo",
    text: "Diseño adaptable: trabaja igual de cómodo en el celular, la tablet o el computador.",
  },
];

const PLANS = [
  {
    name: "Básico",
    price: "$ 29.900",
    description: "Para empezar a organizar tus cuentas.",
    features: ["Hasta 50 usuarios", "Hasta 100 cuentas", "Buscador por cuenta y usuario", "Soporte por WhatsApp"],
    highlighted: false,
  },
  {
    name: "Profesional",
    price: "$ 59.900",
    description: "Para revendedores que crecen cada mes.",
    features: [
      "Usuarios ilimitados",
      "Hasta 1.000 cuentas",
      "Administradores y clientes",
      "Panel de finanzas",
      "Soporte prioritario",
    ],
    highlighted: true,
  },
  {
    name: "Empresarial",
    price: "$ 99.900",
    description: "Para equipos con muchos distribuidores.",
    features: [
      "Todo lo de Profesional",
      "Cuentas ilimitadas",
      "Reportes avanzados",
      "Acompañamiento personalizado",
    ],
    highlighted: false,
  },
];

const FAQS = [
  {
    q: "¿Cómo obtengo acceso al panel?",
    a: "El administrador principal te registra y te entrega un usuario y una contraseña generada automáticamente.",
  },
  {
    q: "¿Puedo asignar la misma cuenta a varios usuarios?",
    a: "Sí. Una cuenta puede estar en varios usuarios, pero nunca repetida dentro del mismo usuario.",
  },
  {
    q: "¿Qué ve un administrador o un cliente?",
    a: "Solo las cuentas que se le asignaron y los usuarios que él mismo creó.",
  },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-16 pb-12 text-center sm:px-6 sm:pt-24">
          <Badge variant="outline" className="mb-6 gap-1.5 border-blue-200 bg-white/70 px-3 py-1 text-blue-700">
            <Sparkles className="size-3.5" /> Tu negocio de streaming, organizado
          </Badge>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-balance text-slate-900 sm:text-5xl lg:text-6xl">
            Administra usuarios y cuentas{" "}
            <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 bg-clip-text text-transparent">
              sin complicaciones
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-pretty text-slate-600 sm:text-lg">
            Asigna cuentas en segundos, controla quién tiene qué, gestiona a tus distribuidores y conoce tus ganancias
            desde un panel rápido y fácil de usar.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              render={<Link href="/login" />}
              nativeButton={false}
              className="h-11 w-full px-6 shadow-lg shadow-blue-600/25 sm:w-auto"
            >
              Iniciar sesión <ArrowRight />
            </Button>
            <Button
              size="lg"
              variant="outline"
              render={<a href="#precios" />}
              nativeButton={false}
              className="h-11 w-full bg-white/70 px-6 sm:w-auto"
            >
              Ver planes
            </Button>
          </div>

          {/* Vista previa del panel */}
          <div className="relative mx-auto mt-14 max-w-4xl">
            <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-r from-blue-400/30 via-indigo-400/20 to-sky-300/30 blur-2xl" />
            <div className="rounded-2xl border border-white/70 bg-white/70 p-3 shadow-2xl shadow-blue-900/10 backdrop-blur sm:p-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Cuentas", value: "1.248", icon: Mail, tone: "from-blue-500 to-blue-600" },
                  { label: "Usuarios", value: "386", icon: Users, tone: "from-emerald-500 to-emerald-600" },
                  { label: "Ganancias mes", value: "$ 4,2 M", icon: BarChart3, tone: "from-violet-500 to-purple-600" },
                  { label: "Accesos", value: "24", icon: KeyRound, tone: "from-amber-400 to-orange-500" },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-3 rounded-xl border bg-white p-3 text-left">
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white",
                        item.tone,
                      )}
                    >
                      <item.icon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs text-slate-500">{item.label}</p>
                      <p className="font-semibold">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex h-28 items-end gap-1.5 rounded-xl border bg-white p-3 sm:h-36">
                {[35, 50, 42, 65, 58, 72, 60, 80, 74, 90, 85, 95].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t-md bg-gradient-to-t from-blue-600 to-sky-400 opacity-90"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Características */}
        <section id="caracteristicas" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Todo lo que necesitas</h2>
            <p className="mt-3 text-slate-600">Herramientas pensadas para el día a día de tu negocio.</p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-white/70 bg-white/70 p-6 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex size-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                  <feature.icon className="size-5" />
                </div>
                <h3 className="mt-4 font-semibold">{feature.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{feature.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Precios */}
        <section id="precios" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Planes y precios</h2>
            <p className="mt-3 text-slate-600">Elige el plan que se adapte a tu volumen. Precios mensuales en COP.</p>
          </div>
          <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={cn(
                  "relative flex flex-col rounded-3xl border p-6 shadow-sm backdrop-blur sm:p-8",
                  plan.highlighted
                    ? "border-blue-500/40 bg-gradient-to-b from-blue-600 to-indigo-700 text-white shadow-xl shadow-blue-600/30 lg:-translate-y-3"
                    : "border-white/70 bg-white/75",
                )}
              >
                {plan.highlighted && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-400 text-amber-950 hover:bg-amber-400">
                    Más popular
                  </Badge>
                )}
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                <p className={cn("mt-1 text-sm", plan.highlighted ? "text-blue-100" : "text-slate-600")}>
                  {plan.description}
                </p>
                <p className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tracking-tight">{plan.price}</span>
                  <span className={cn("text-sm", plan.highlighted ? "text-blue-100" : "text-slate-500")}>/mes</span>
                </p>
                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <CheckCircle2
                        className={cn("mt-0.5 size-4 shrink-0", plan.highlighted ? "text-sky-200" : "text-blue-600")}
                      />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  render={<Link href="/login" />}
                  nativeButton={false}
                  variant={plan.highlighted ? "secondary" : "default"}
                  className="mt-8 h-11 w-full"
                >
                  Empezar ahora
                </Button>
              </div>
            ))}
          </div>
        </section>

        {/* Preguntas frecuentes */}
        <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-16 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight">Preguntas frecuentes</h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((faq) => (
              <details
                key={faq.q}
                className="group rounded-2xl border border-white/70 bg-white/75 p-5 shadow-sm backdrop-blur"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {faq.q}
                  <span className="text-primary transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm text-slate-600">{faq.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-white/60 bg-white/40 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6">
          <Brand />
          <p>© StreamPanel. Todos los derechos reservados.</p>
        </div>
      </footer>
    </>
  );
}
