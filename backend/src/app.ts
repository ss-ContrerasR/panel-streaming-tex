/**
 * Construcción de la aplicación Elysia.
 *
 * Este archivo solo arma la app (plugins, manejo de errores y rutas). No llama
 * a `listen()`, para poder reutilizarla en dos lugares:
 *  - `src/server.ts` → servidor local con Bun (`pnpm dev`).
 *  - `src/index.ts`  → punto de entrada para Vercel (exporta la app).
 */
import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { swagger } from "@elysiajs/swagger";
import { env } from "./config/env";
import { ensureDatabase } from "./db/setup";
import { HttpError } from "./utils/errors";
import { authRoutes } from "./modules/auth/auth.routes";
import { usersRoutes } from "./modules/users/users.routes";
import { accountsRoutes } from "./modules/accounts/accounts.routes";
import { statsRoutes } from "./modules/stats/stats.routes";
import { financesRoutes } from "./modules/finances/finances.routes";

const corsOrigin = env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN.split(",").map((o) => o.trim());

export const app = new Elysia({
  // El router nativo de Bun tiene un bug con la validación de params (/:id) en Elysia 1.4.
  systemRouter: false,
})
  .use(cors({ origin: corsOrigin }))
  .use(
    swagger({
      path: "/swagger",
      documentation: {
        info: {
          title: "Streaming Panel API",
          version: "1.0.0",
          description:
            "API del panel de gestión de usuarios y cuentas.\n\n" +
            "1. Ejecuta **POST /auth/login** con tus credenciales.\n" +
            "2. Copia el `token` y pulsa **Authorize** (arriba a la derecha).\n" +
            "3. Ya puedes probar los endpoints protegidos.",
        },
        tags: [
          { name: "Autenticación", description: "Inicio de sesión y sesión actual" },
          { name: "Usuarios", description: "CRUD de usuarios y registro con credenciales" },
          { name: "Cuentas", description: "Cuentas (correos) y su asociación a usuarios" },
          { name: "Estadísticas", description: "Indicadores de la vista General" },
          { name: "Finanzas", description: "Inversiones e ingresos (solo superadmin)" },
          { name: "Sistema", description: "Estado de la API" },
        ],
        components: {
          securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
        },
      },
    }),
  )

  // Crea las tablas y el superadmin la primera vez (idempotente).
  .onRequest(async () => {
    await ensureDatabase();
  })

  // Formato uniforme de errores: { message: string }
  .onError(({ code, error, set }) => {
    if (error instanceof HttpError) return error.toResponse();

    if (code === "VALIDATION") {
      set.status = 422;
      const first = error.all[0];
      const field = first && "path" in first && first.path ? first.path.replace(/^\//, "") : null;
      return { message: field ? `Dato inválido en "${field}"` : "Datos inválidos" };
    }
    if (code === "NOT_FOUND") {
      set.status = 404;
      return { message: "Ruta no encontrada" };
    }
    if (code === "PARSE") {
      set.status = 400;
      return { message: "El cuerpo de la petición no es válido" };
    }

    console.error(error);
    set.status = 500;
    return { message: "Error interno del servidor" };
  })

  .get("/", ({ redirect }) => redirect("/swagger"), { detail: { hide: true } })
  .get("/health", () => ({ status: "ok", time: new Date().toISOString() }), {
    tags: ["Sistema"],
    detail: { summary: "Estado de la API" },
  })

  .use(authRoutes)
  .use(usersRoutes)
  .use(accountsRoutes)
  .use(statsRoutes)
  .use(financesRoutes);

export type App = typeof app;
