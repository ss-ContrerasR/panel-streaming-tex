/**
 * Utilidades para procesar listas de correos.
 */

/** Validación de correo sencilla y suficiente para este caso de uso. */
const EMAIL_REGEX = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value);
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Convierte un texto libre en una lista de correos.
 * Acepta separadores por comas, espacios, saltos de línea o punto y coma (o mezclados).
 *
 * @example parseEmailList("a@x.com b@x.com, c@x.com") → valid: [a, b, c]
 */
export function parseEmailList(text: string) {
  const tokens = text
    .split(/[\s,;]+/)
    .map(normalizeEmail)
    .filter(Boolean);

  const valid: string[] = [];
  const invalid: string[] = [];
  const duplicated: string[] = [];
  const seen = new Set<string>();

  for (const token of tokens) {
    if (!isValidEmail(token)) invalid.push(token);
    else if (seen.has(token)) duplicated.push(token);
    else {
      seen.add(token);
      valid.push(token);
    }
  }

  return { valid, invalid, duplicated };
}
