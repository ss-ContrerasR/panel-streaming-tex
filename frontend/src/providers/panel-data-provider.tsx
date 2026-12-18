"use client";

/**
 * Sincronización de datos del panel.
 *
 * Cada vez que algo cambia (crear, editar, eliminar, asignar…) se llama a
 * `invalidate()`. Eso incrementa `version`, y todos los componentes que usan
 * `useApi` vuelven a pedir sus datos. Así tablas, tarjetas y modales siempre
 * muestran información actualizada sin tener que pasar callbacks entre componentes.
 */
import { createContext, useCallback, useContext, useMemo, useState } from "react";

interface PanelDataContextValue {
  version: number;
  invalidate: () => void;
}

const PanelDataContext = createContext<PanelDataContextValue>({ version: 0, invalidate: () => {} });

export function PanelDataProvider({ children }: { children: React.ReactNode }) {
  const [version, setVersion] = useState(0);
  const invalidate = useCallback(() => setVersion((v) => v + 1), []);
  const value = useMemo(() => ({ version, invalidate }), [version, invalidate]);
  return <PanelDataContext.Provider value={value}>{children}</PanelDataContext.Provider>;
}

export function usePanelData() {
  return useContext(PanelDataContext);
}
