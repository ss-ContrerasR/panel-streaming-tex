"use client";

import { useEffect, useState } from "react";

/**
 * Devuelve `value` con retraso: útil para no llamar a la API en cada tecla del buscador.
 * @example const debouncedSearch = useDebounce(search, 300)
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
