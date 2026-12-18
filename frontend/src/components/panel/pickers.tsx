"use client";

/**
 * Selectores con buscador (Popover + Command de shadcn):
 *  - UserCombobox: elige un usuario buscando en el servidor.
 *  - AccountMultiPicker: elige varias cuentas disponibles para asignar.
 */
import { useState } from "react";
import { Check, ChevronsUpDown, Loader2, Mail, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { api } from "@/lib/api";
import { ROLE_LABELS } from "@/lib/format";
import type { AccountRef, User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApi } from "@/hooks/use-api";
import { useDebounce } from "@/hooks/use-debounce";

/* ─────────────────────────── Usuario ─────────────────────────── */

export function UserCombobox({
  value,
  onChange,
  placeholder = "Selecciona un usuario",
}: {
  value: User | null;
  onChange: (user: User | null) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search);

  // Solo se consulta mientras el selector está abierto.
  const { data, loading } = useApi(() => api.users.list({ search: debounced, pageSize: 20 }), [debounced], {
    enabled: open,
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="h-11 w-full justify-between bg-white px-3 font-normal"
          />
        }
      >
        {value ? (
          <span className="flex min-w-0 items-center gap-2">
            <UserRound className="size-4 text-primary" />
            <span className="truncate font-medium">{value.fullName}</span>
            <span className="hidden truncate text-xs text-muted-foreground sm:inline">
              · {ROLE_LABELS[value.role]} {value.accounts.length > 0 && `· ${value.accounts.length} cuentas`}
            </span>
          </span>
        ) : (
          <span className="text-muted-foreground">{placeholder}</span>
        )}
        <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent className="w-(--anchor-width) min-w-72 p-0" align="start">
        {/* shouldFilter=false: el filtrado lo hace el servidor */}
        <Command shouldFilter={false}>
          <CommandInput placeholder="Buscar por nombre, teléfono, correo…" value={search} onValueChange={setSearch} />
          <CommandList>
            {loading && (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Buscando…
              </div>
            )}
            {!loading && <CommandEmpty>No se encontraron usuarios.</CommandEmpty>}
            <CommandGroup>
              {!loading &&
                data?.data.map((user) => (
                  <CommandItem
                    key={user.id}
                    value={String(user.id)}
                    onSelect={() => {
                      onChange(user);
                      setOpen(false);
                    }}
                  >
                    <Check className={cn("size-4", value?.id === user.id ? "opacity-100" : "opacity-0")} />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{user.fullName}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {ROLE_LABELS[user.role]}
                        {user.phone && ` · ${user.phone}`}
                        {` · ${user.accounts.length} cuentas`}
                      </p>
                    </div>
                  </CommandItem>
                ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/* ─────────────────────────── Cuentas ─────────────────────────── */

export function AccountMultiPicker({
  selected,
  onChange,
  exclude = [],
}: {
  selected: AccountRef[];
  onChange: (accounts: AccountRef[]) => void;
  /** IDs que no deben aparecer (p. ej. las que el usuario ya tiene). */
  exclude?: number[];
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search);
  const { data, loading } = useApi(() => api.accounts.options(debounced), [debounced], { enabled: open });

  const options = (data ?? []).filter((a) => !exclude.includes(a.id));
  const isSelected = (id: number) => selected.some((s) => s.id === id);

  const toggle = (account: AccountRef) =>
    onChange(isSelected(account.id) ? selected.filter((s) => s.id !== account.id) : [...selected, account]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button variant="outline" className="h-10 w-full justify-between bg-white px-3 font-normal" />}
      >
        <span className={cn("flex items-center gap-2 truncate", selected.length === 0 && "text-muted-foreground")}>
          <Mail className="size-4" />
          {selected.length > 0 ? `${selected.length} cuenta(s) seleccionada(s)` : "Elegir cuentas disponibles"}
        </span>
        <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent className="w-(--anchor-width) min-w-72 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput placeholder="Buscar correo…" value={search} onValueChange={setSearch} />
          <CommandList>
            {loading && (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Cargando…
              </div>
            )}
            {!loading && <CommandEmpty>No hay cuentas disponibles.</CommandEmpty>}
            <CommandGroup>
              {!loading &&
                options.map((account) => (
                  <CommandItem key={account.id} value={String(account.id)} onSelect={() => toggle(account)}>
                    <Check className={cn("size-4", isSelected(account.id) ? "opacity-100" : "opacity-0")} />
                    <span className="truncate">{account.email}</span>
                  </CommandItem>
                ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
