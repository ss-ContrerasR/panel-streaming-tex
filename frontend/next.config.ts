import path from "node:path";
import type { NextConfig } from "next";

/**
 * URL del backend (Elysia).
 *  - Local: http://localhost:4000
 *  - Vercel: la URL del proyecto del backend, p. ej. https://mi-backend.vercel.app
 */
const BACKEND_URL = (process.env.BACKEND_URL ?? "http://localhost:4000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,

  turbopack: {
    // Monorepo pnpm: las dependencias viven en el node_modules de la carpeta raíz.
    root: path.join(__dirname, ".."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  /**
   * Proxy: el navegador llama a /api/... y Next.js lo reenvía al backend.
   * Así frontend y backend comparten dominio y no hay problemas de CORS.
   */
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/:path*` }];
  },
};

export default nextConfig;
