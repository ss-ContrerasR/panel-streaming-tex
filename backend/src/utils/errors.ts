/**
 * Error HTTP de la aplicación.
 *
 * Los servicios lanzan `HttpError` y Elysia lo convierte automáticamente en
 * una respuesta JSON gracias al método `toResponse()`.
 * Todas las respuestas de error tienen la forma `{ message: string }`.
 */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }

  toResponse() {
    return Response.json({ message: this.message }, { status: this.status });
  }
}

/** Atajos para los errores más comunes. */
export const errors = {
  badRequest: (message = "Solicitud inválida") => new HttpError(400, message),
  unauthorized: (message = "Debes iniciar sesión") => new HttpError(401, message),
  forbidden: (message = "No tienes permisos para realizar esta acción") => new HttpError(403, message),
  notFound: (message = "Recurso no encontrado") => new HttpError(404, message),
  conflict: (message = "El recurso ya existe") => new HttpError(409, message),
};
