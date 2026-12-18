/**
 * Utilidades de contraseñas.
 *
 * Usamos bcryptjs (JavaScript puro) para que el mismo código funcione en Bun,
 * en Node y en Vercel sin depender de binarios nativos.
 */
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

/** Longitud de las contraseñas generadas automáticamente. */
export const GENERATED_PASSWORD_LENGTH = 15;

/** Caracteres permitidos (se omiten los ambiguos como 0/O, 1/l/I). */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%*?";

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/**
 * Genera una contraseña aleatoria criptográficamente segura.
 * Usa `crypto.getRandomValues` y descarta valores sesgados (rejection sampling).
 */
export function generatePassword(length = GENERATED_PASSWORD_LENGTH): string {
  const result: string[] = [];
  const limit = 256 - (256 % ALPHABET.length);
  while (result.length < length) {
    const bytes = crypto.getRandomValues(new Uint8Array(length * 2));
    for (const byte of bytes) {
      if (byte < limit && result.length < length) result.push(ALPHABET[byte % ALPHABET.length]!);
    }
  }
  return result.join("");
}
