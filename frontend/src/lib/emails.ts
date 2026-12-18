/**
 * Procesa el texto del textarea de cuentas.
 * Acepta correos separados por comas, espacios, saltos de línea o punto y coma (o mezclados).
 * Es la misma lógica que aplica el backend; aquí se usa para la vista previa en vivo.
 */
const EMAIL_REGEX = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

export function parseEmailList(text: string) {
  const tokens = text
    .split(/[\s,;]+/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  const valid: string[] = [];
  const invalid: string[] = [];
  const duplicated: string[] = [];
  const seen = new Set<string>();

  for (const token of tokens) {
    if (!EMAIL_REGEX.test(token)) invalid.push(token);
    else if (seen.has(token)) duplicated.push(token);
    else {
      seen.add(token);
      valid.push(token);
    }
  }
  return { valid, invalid, duplicated };
}
