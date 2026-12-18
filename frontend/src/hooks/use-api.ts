"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/api";
import { usePanelData } from "@/providers/panel-data-provider";

interface ApiState<T> {
  /** Identifica la petición que produjo este resultado. */
  key: string | null;
  data: T | null;
  error: string | null;
}

/**
 * Hook mínimo para leer datos de la API.
 *
 * - Vuelve a pedir los datos cuando cambian `deps` (valores simples: textos, números…).
 * - Vuelve a pedirlos automáticamente después de cualquier cambio en el panel
 *   (crear, editar, eliminar…) gracias a `usePanelData().version`.
 * - Mientras carga conserva los datos anteriores (evita "parpadeos" al buscar o paginar)
 *   e ignora respuestas viejas si llega una más nueva.
 *
 * @example const { data, loading } = useApi(() => api.users.list({ page }), [page])
 */
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[] = [], options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  const { version } = usePanelData();
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<ApiState<T>>({ key: null, data: null, error: null });

  // Guardamos la última versión de la función para no tener que incluirla en las dependencias.
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  // Clave única de la petición actual: si cambia, hay que volver a pedir los datos.
  const key = JSON.stringify([version, nonce, ...deps]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetcherRef.current().then(
      (data) => !cancelled && setState({ key, data, error: null }),
      (error) => !cancelled && setState((prev) => ({ ...prev, key, error: getErrorMessage(error) })),
    );
    return () => {
      cancelled = true;
    };
  }, [key, enabled]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  return {
    data: state.data,
    error: state.error,
    loading: enabled && state.key !== key,
    reload,
  };
}
