import { Paragraph } from "../atoms/paragraph";
import { FiAlertCircle, FiCheckCircle, FiInfo, FiX } from "react-icons/fi";

const TONES = {
  success: { Icon: FiCheckCircle, tone: "border-success-light/35 text-success-pale" },
  danger: { Icon: FiAlertCircle, tone: "border-danger-light/45 text-danger-soft" },
  info: { Icon: FiInfo, tone: "border-blue-light/40 text-blue-light" },
};

// Avisos flotantes arriba a la derecha (bajo la barra móvil): se ven desde
// cualquier punto de la página y no tapan la barra de guardar.
export function ToastStack({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-18 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-5 sm:w-[24rem] lg:top-5"
    >
      {toasts.map((toast) => {
        const { Icon, tone } = TONES[toast.tone] || TONES.success;
        return (
          <div
            key={toast.id}
            role={toast.tone === "danger" ? "alert" : "status"}
            className={`toast-enter pointer-events-auto flex w-full items-start gap-2.5 rounded-lg border bg-raised px-3.5 py-3 font-poppins text-sm shadow-2xl ${tone}`}
          >
            <Icon aria-hidden="true" className="mt-0.5 shrink-0 text-base" />
            <Paragraph variant="inherit" size="inherit" align="inherit" weight="inherit" className="min-w-0 flex-1 text-ink">{toast.text}</Paragraph>
            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={() => onDismiss(toast.id)}
              className="-m-1 grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-md text-muted hover:bg-white/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
            >
              <FiX aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
