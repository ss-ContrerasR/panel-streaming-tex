"use client";

/**
 * Permite abrir el modal de detalle de un usuario desde cualquier parte del panel:
 *
 *   const { openUser } = useUserDialog();
 *   <Button onClick={() => openUser(user.id)}>Ver</Button>
 *
 * El modal se renderiza una sola vez (en el layout del panel).
 */
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { UserDetailDialog } from "@/components/panel/user-detail-dialog";

interface UserDialogContextValue {
  openUser: (id: number) => void;
}

const UserDialogContext = createContext<UserDialogContextValue | null>(null);

export function UserDialogProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState<number | null>(null);
  const openUser = useCallback((id: number) => setUserId(id), []);
  const value = useMemo(() => ({ openUser }), [openUser]);

  return (
    <UserDialogContext.Provider value={value}>
      {children}
      <UserDetailDialog userId={userId} onClose={() => setUserId(null)} onOpenUser={openUser} />
    </UserDialogContext.Provider>
  );
}

export function useUserDialog() {
  const context = useContext(UserDialogContext);
  if (!context) throw new Error("useUserDialog debe usarse dentro de <UserDialogProvider>");
  return context;
}
