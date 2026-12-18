"use client";

/**
 * Sección "Finanzas" de la vista General (solo superadmin).
 *
 * - Tarjetas: inversión del mes y del año, ganancias del mes y totales, utilidad neta, ROI…
 * - Gráfica mensual del año (con vista de tabla alternativa).
 * - Lista de movimientos con opción de registrar y eliminar.
 *
 * "Inversión" = dinero invertido (compras, gastos). "Ganancias" = ingresos por ventas.
 */
import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarRange,
  Loader2,
  PiggyBank,
  Plus,
  Table2,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { api, getErrorMessage } from "@/lib/api";
import { formatCurrency, formatDate, todayISO } from "@/lib/format";
import type { FinancePeriod, MovementType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApi } from "@/hooks/use-api";
import { useConfirm } from "@/providers/confirm-provider";
import { usePanelData } from "@/providers/panel-data-provider";
import { EmptyState, PaginationBar, StatCard } from "./shared";

/** Colores de la gráfica: slots 1 y 2 de la paleta categórica validada (azul / naranja). */
const chartConfig = {
  income: { label: "Ganancias", color: "#257de0" },
  investment: { label: "Inversión", color: "#f47230" },
} satisfies ChartConfig;

const MOVEMENT_TYPES = [
  { value: "income", label: "Ganancia (ingreso)" },
  { value: "investment", label: "Inversión (gasto)" },
];

/** Variación porcentual frente al mes anterior. */
function Trend({ period, invert = false }: { period: FinancePeriod; invert?: boolean }) {
  if (period.previousMonth === 0) return <span>Mes anterior: {formatCurrency(0)}</span>;
  const change = ((period.month - period.previousMonth) / period.previousMonth) * 100;
  const up = change >= 0;
  // Para la inversión, subir no es "bueno": invertimos el color.
  const good = invert ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-0.5 font-medium", good ? "text-emerald-600" : "text-rose-600")}>
      <Icon className="size-3" />
      {Math.abs(change).toFixed(1)}% vs. mes anterior
    </span>
  );
}

/** Formato compacto para el eje Y: 1500000 → "1,5 M". */
const compact = (value: number) =>
  new Intl.NumberFormat("es-CO", { notation: "compact", maximumFractionDigits: 1 }).format(value);

/* ─────────────────────────── Nuevo movimiento ─────────────────────────── */

function NewMovementDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const confirm = useConfirm();
  const { invalidate } = usePanelData();
  const [type, setType] = useState<MovementType>("income");
  const [amount, setAmount] = useState("");
  const [occurredOn, setOccurredOn] = useState(todayISO());
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setType("income");
    setAmount("");
    setOccurredOn(todayISO());
    setDescription("");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(amount);
    if (!value || value <= 0) return toast.error("Ingresa un monto mayor a cero");

    const ok = await confirm({
      title: "¿Registrar movimiento?",
      description: `${type === "income" ? "Ganancia" : "Inversión"} de ${formatCurrency(value)} el ${formatDate(occurredOn)}.`,
      confirmText: "Sí, registrar",
    });
    if (!ok) return;

    setSaving(true);
    try {
      await api.finances.create({ type, amount: value, occurredOn, description: description || null });
      toast.success("Movimiento registrado con éxito");
      invalidate();
      reset();
      onOpenChange(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Registrar movimiento</DialogTitle>
            <DialogDescription>Agrega una inversión o una ganancia para actualizar tus finanzas.</DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="mv-type">Tipo</Label>
            <Select items={MOVEMENT_TYPES} value={type} onValueChange={(v) => v && setType(v as MovementType)}>
              <SelectTrigger id="mv-type" className="h-10 w-full bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MOVEMENT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mv-amount">Monto (COP)</Label>
              <Input
                id="mv-amount"
                type="number"
                inputMode="decimal"
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="150000"
                className="h-10 bg-white"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mv-date">Fecha</Label>
              <Input
                id="mv-date"
                type="date"
                value={occurredOn}
                onChange={(e) => setOccurredOn(e.target.value)}
                className="h-10 bg-white"
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mv-desc">
              Descripción <span className="text-xs text-muted-foreground">(opcional)</span>
            </Label>
            <Textarea
              id="mv-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej: Compra de 20 cuentas"
              className="bg-white"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="animate-spin" /> : <Plus />} Registrar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ─────────────────────────── Sección completa ─────────────────────────── */

export function FinanceSection() {
  const confirm = useConfirm();
  const { invalidate } = usePanelData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [page, setPage] = useState(1);

  const { data: summary, loading } = useApi(() => api.finances.summary(), []);
  const { data: movements } = useApi(() => api.finances.movements({ page, pageSize: 5 }), [page]);

  const removeMovement = async (id: number, amount: number) => {
    const ok = await confirm({
      title: "¿Eliminar movimiento?",
      description: `Se eliminará el movimiento de ${formatCurrency(amount)}.`,
      confirmText: "Sí, eliminar",
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.finances.remove(id);
      toast.success("Movimiento eliminado con éxito");
      invalidate();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const s = summary;

  return (
    <section className="space-y-4" aria-labelledby="finanzas-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="finanzas-title" className="flex items-center gap-2 text-lg font-semibold">
            <Wallet className="size-5 text-primary" /> Finanzas
          </h2>
          <p className="text-sm text-muted-foreground">Inversiones y ganancias de tu negocio.</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus /> Registrar movimiento
        </Button>
      </div>

      {/* Indicadores principales */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Inversión del mes actual"
          icon={PiggyBank}
          tone="amber"
          loading={loading && !s}
          value={formatCurrency(s?.investment.month ?? 0)}
          hint={s && <Trend period={s.investment} invert />}
        />
        <StatCard
          label="Inversión este año"
          icon={CalendarRange}
          tone="rose"
          loading={loading && !s}
          value={formatCurrency(s?.investment.year ?? 0)}
          hint={s && `Total histórico: ${formatCurrency(s.investment.total)}`}
        />
        <StatCard
          label="Ganancias del mes actual"
          icon={TrendingUp}
          tone="emerald"
          loading={loading && !s}
          value={formatCurrency(s?.income.month ?? 0)}
          hint={s && <Trend period={s.income} />}
        />
        <StatCard
          label="Ganancias totales"
          icon={Wallet}
          tone="blue"
          loading={loading && !s}
          value={formatCurrency(s?.income.total ?? 0)}
          hint={s && `Este año: ${formatCurrency(s.income.year)}`}
        />
        <StatCard
          label="Utilidad neta del mes"
          icon={BarChart3}
          tone="violet"
          loading={loading && !s}
          value={
            <span className={cn((s?.net.month ?? 0) < 0 && "text-rose-600")}>{formatCurrency(s?.net.month ?? 0)}</span>
          }
          hint="Ganancias − inversión del mes"
        />
        <StatCard
          label="Utilidad neta total"
          icon={BarChart3}
          tone="sky"
          loading={loading && !s}
          value={
            <span className={cn((s?.net.total ?? 0) < 0 && "text-rose-600")}>{formatCurrency(s?.net.total ?? 0)}</span>
          }
          hint={s && `Este año: ${formatCurrency(s.net.year)}`}
        />
        <StatCard
          label="Retorno de inversión (ROI)"
          icon={TrendingUp}
          tone="emerald"
          loading={loading && !s}
          value={s?.roi === null || s?.roi === undefined ? "—" : `${s.roi.toFixed(1)}%`}
          hint="Sobre la inversión total"
        />
        <StatCard
          label="Movimientos registrados"
          icon={Table2}
          tone="blue"
          loading={loading && !s}
          value={s?.movementsCount ?? 0}
          hint="Inversiones + ganancias"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Gráfica mensual */}
        <div className="rounded-2xl border bg-white/80 p-4 shadow-sm backdrop-blur lg:col-span-3 sm:p-5">
          <Tabs defaultValue="chart">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">Resumen mensual {s?.period.year}</h3>
              <TabsList>
                <TabsTrigger value="chart">
                  <BarChart3 /> Gráfica
                </TabsTrigger>
                <TabsTrigger value="table">
                  <Table2 /> Tabla
                </TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="chart">
              <ChartContainer config={chartConfig} className="h-64 w-full sm:h-72">
                <BarChart data={s?.monthly ?? []} barGap={2} margin={{ left: 0, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
                  <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={compact} />
                  <ChartTooltip
                    cursor={{ fill: "var(--muted)" }}
                    content={<ChartTooltipContent formatter={(value, name) => (
                      <div className="flex w-full items-center justify-between gap-4">
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <span
                            className="size-2.5 rounded-[2px]"
                            style={{ background: chartConfig[name as keyof typeof chartConfig].color }}
                          />
                          {chartConfig[name as keyof typeof chartConfig].label}
                        </span>
                        <span className="font-mono font-medium text-foreground">{formatCurrency(Number(value))}</span>
                      </div>
                    )} />}
                  />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="income" fill="var(--color-income)" radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="investment" fill="var(--color-investment)" radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ChartContainer>
            </TabsContent>
            <TabsContent value="table">
              <div className="max-h-72 overflow-y-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mes</TableHead>
                      <TableHead className="text-right">Ganancias</TableHead>
                      <TableHead className="text-right">Inversión</TableHead>
                      <TableHead className="text-right">Neto</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {s?.monthly.map((m) => (
                      <TableRow key={m.month}>
                        <TableCell>{m.label}</TableCell>
                        <TableCell className="text-right">{formatCurrency(m.income)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(m.investment)}</TableCell>
                        <TableCell
                          className={cn("text-right font-medium", m.income - m.investment < 0 && "text-rose-600")}
                        >
                          {formatCurrency(m.income - m.investment)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Últimos movimientos */}
        <div className="flex flex-col rounded-2xl border bg-white/80 p-4 shadow-sm backdrop-blur lg:col-span-2 sm:p-5">
          <h3 className="mb-3 font-semibold">Últimos movimientos</h3>
          {movements && movements.data.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="Sin movimientos"
              description="Registra tu primera inversión o ganancia."
            />
          ) : (
            <ul className="flex-1 divide-y">
              {movements?.data.map((m) => (
                <li key={m.id} className="flex items-center gap-3 py-2.5">
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg",
                      m.type === "income" ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700",
                    )}
                  >
                    {m.type === "income" ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {m.description || (m.type === "income" ? "Ganancia" : "Inversión")}
                    </p>
                    <p className="text-xs text-muted-foreground">{formatDate(m.occurredOn)}</p>
                  </div>
                  <div className="text-right">
                    <p className={cn("text-sm font-semibold", m.type === "income" ? "text-blue-700" : "text-orange-700")}>
                      {m.type === "income" ? "+" : "−"}
                      {formatCurrency(m.amount)}
                    </p>
                    <Badge variant="outline" className="text-[10px]">
                      {m.type === "income" ? "Ganancia" : "Inversión"}
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Eliminar movimiento"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => removeMovement(m.id, m.amount)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <PaginationBar meta={movements?.meta} onPageChange={setPage} className="mt-3 sm:flex-col sm:items-stretch" />
        </div>
      </div>

      <NewMovementDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </section>
  );
}
