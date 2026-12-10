import { twMerge } from "tailwind-merge";

const variants = {
  institutional: "border border-blue-light/25 bg-blue/15 text-blue-light",
  neutral: "border border-line bg-soft text-muted",
  light: "border border-white/15 bg-white/10 text-ink",
  warning: "border border-warning/30 bg-warning/12 text-warning-light",
  danger: "border border-danger-light/30 bg-danger/12 text-danger-soft",
  success: "border border-success-light/30 bg-success/12 text-success-soft",
};

export function Badge({
  text,
  children,
  variant = "institutional",
  className = "",
  ...props
}) {
  return (
    <span
      className={twMerge(
        "inline-flex w-fit items-center gap-1.5 rounded-md px-2.5 py-0.5 font-poppins text-xs font-semibold tracking-tight",
        variants[variant] || variants.institutional,
        className,
      )}
      {...props}
    >
      {children || text}
    </span>
  );
}
