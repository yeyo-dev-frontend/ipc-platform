import { twMerge } from "tailwind-merge";

// Clases de la tarjeta base del panel (borde, fondo y brillo comunes) con relleno
// por tamaño, para que todas las tarjetas se vean iguales.
const paddings = {
  none: "",
  sm: "p-3",
  md: "p-4 sm:p-5",
  lg: "p-4 sm:p-6",
  xl: "p-6 sm:p-8",
};

export function surfaceClass({
  padding = "lg",
  interactive = false,
  className = "",
} = {}) {
  return twMerge(
    "rounded-xl border border-line bg-card shadow-card",
    paddings[padding] ?? paddings.lg,
    interactive && "transition-colors hover:border-blue-light/40",
    className,
  );
}
