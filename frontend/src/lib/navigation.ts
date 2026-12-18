/**
 * Opciones del menú del panel y qué roles pueden verlas.
 * Para añadir una sección nueva basta con agregarla aquí y crear su página en /app/panel.
 */
import { LayoutDashboard, Mail, UserPlus, Users, type LucideIcon } from "lucide-react";
import type { Role } from "./types";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: Role[];
}

export const PANEL_NAV: NavItem[] = [
  { label: "General", href: "/panel", icon: LayoutDashboard, roles: ["superadmin", "admin", "client"] },
  { label: "Usuarios", href: "/panel/usuarios", icon: Users, roles: ["superadmin", "admin", "client"] },
  { label: "Cuentas", href: "/panel/cuentas", icon: Mail, roles: ["superadmin"] },
  { label: "Registro", href: "/panel/registro", icon: UserPlus, roles: ["superadmin"] },
];

export function navForRole(role: Role): NavItem[] {
  return PANEL_NAV.filter((item) => item.roles.includes(role));
}
