import { twMerge } from "tailwind-merge";

// Bloque gris animado que reserva el espacio del contenido mientras carga.
export function Skeleton({ className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={twMerge(
        "block animate-pulse rounded-md bg-soft motion-reduce:animate-none",
        className,
      )}
    />
  );
}
