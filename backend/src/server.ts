/**
 * Servidor local (desarrollo): `pnpm dev` → http://localhost:4000
 * Documentación Swagger: http://localhost:4000/swagger
 */
import { app } from "./app";
import { env } from "./config/env";
import { ensureDatabase } from "./db/setup";

// Preparamos la base antes de aceptar peticiones para ver errores de conexión al instante.
await ensureDatabase();

app.listen(env.PORT, ({ hostname, port }) => {
  console.log(`🚀 API lista en http://${hostname}:${port}`);
  console.log(`📚 Swagger en  http://${hostname}:${port}/swagger`);
});
