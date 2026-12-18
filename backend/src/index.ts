/**
 * Punto de entrada para Vercel.
 *
 * Vercel detecta Elysia automáticamente cuando `src/index.ts` exporta la app
 * por defecto, y la ejecuta como función serverless con el runtime de Bun
 * (configurado en `vercel.json`). Aquí no se llama a `listen()`.
 */
import { app } from "./app";

export default app;
