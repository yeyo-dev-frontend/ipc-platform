import { twMerge } from "tailwind-merge";
import { Skeleton } from "../atoms/skeleton";
import { surfaceClass } from "../../helpers/surface";

// Esqueleto con la forma de la lista que va a llegar: evita que la página salte.
// layout: "rows" (tarjetas a lo ancho), "grid" (tarjetas en columnas), "tiles" (miniaturas).
const layouts = {
  rows: "grid grid-cols-1 gap-3",
  grid: "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3",
  tiles: "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4",
};

export function LoadingList({
  label,
  layout = "rows",
  count = 3,
  className = "",
}) {
  return (
    <div role="status" className={twMerge("mt-4", className)}>
      <span className="sr-only">{label}</span>
      <div className={layouts[layout] ?? layouts.rows}>
        {Array.from({ length: count }, (_, index) =>
          layout === "tiles" ? (
            <div
              key={index}
              className={surfaceClass({
                padding: "none",
                className: "overflow-hidden",
              })}
            >
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="grid gap-2 p-3">
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ) : (
            <div
              key={index}
              className={surfaceClass({
                padding: "md",
                className: "grid gap-3",
              })}
            >
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-3 w-4/5" />
              <Skeleton className="h-3 w-3/5" />
            </div>
          ),
        )}
      </div>
    </div>
  );
}
