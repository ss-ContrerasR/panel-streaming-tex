import Link from "next/link";
import { MonitorPlay } from "lucide-react";
import { cn } from "@/lib/utils";

/** Logo de la aplicación. Cambia el nombre aquí para renombrar todo el panel. */
export const APP_NAME = "StreamPanel";

export function Brand({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30">
        <MonitorPlay className="size-5" />
      </span>
      <span className="text-lg">
        Stream<span className="text-primary">Panel</span>
      </span>
    </Link>
  );
}
