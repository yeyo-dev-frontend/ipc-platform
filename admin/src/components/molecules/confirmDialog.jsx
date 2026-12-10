import { useEffect, useRef } from "react";
import { FiAlertTriangle, FiHelpCircle, FiInfo } from "react-icons/fi";
import { Button } from "../atoms/button";
import { Paragraph } from "../atoms/paragraph";
import { Title } from "../atoms/titles";

const ICONS = {
  danger: { Icon: FiAlertTriangle, tone: "bg-danger/15 text-danger-soft" },
  primary: { Icon: FiHelpCircle, tone: "bg-blue/15 text-blue-light" },
  info: { Icon: FiInfo, tone: "bg-blue/15 text-blue-light" },
};

// Diálogo único de confirmación del panel. La opción segura (Cancelar)
// recibe el foco y Escape equivale a cancelar. «details» añade una lista
// (por ejemplo, lo que cambiará al publicar) y «secondaryText» un tercer
// botón cuya respuesta es "secondary".
export function ConfirmDialog({ request, onAnswer }) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (request && !dialog.open) {
      dialog.showModal();
      cancelRef.current?.focus();
    }
    if (!request && dialog.open) dialog.close();
  }, [request]);

  const tone = request?.tone || "primary";
  const { Icon, tone: iconTone } = ICONS[tone] || ICONS.primary;
  const infoOnly = tone === "info";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
      onCancel={(event) => {
        event.preventDefault();
        onAnswer(false);
      }}
      className="m-auto w-[min(34rem,92vw)] max-w-none rounded-xl border border-line bg-card p-0 text-ink shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-[2px]"
    >
      {request && (
        <div className="grid gap-4 p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg ${iconTone}`}
            >
              <Icon />
            </span>
            <div className="min-w-0 space-y-1.5">
              <Title level="h4" id="confirm-dialog-title" text={request.title} />
              {request.message && (
                <Paragraph
                  id="confirm-dialog-message"
                  size="sm"
                  text={request.message}
                />
              )}
            </div>
          </div>
          {request.details?.length > 0 && (
            <ul className="max-h-[40vh] space-y-1.5 overflow-y-auto rounded-lg border border-line bg-surface/60 px-4 py-3 font-poppins text-sm text-ink/90">
              {request.details.map((line) => (
                <li key={line} className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-light" />
                  <span className="min-w-0 break-words">{line}</span>
                </li>
              ))}
            </ul>
          )}
          {request.note && (
            <Paragraph size="sm" className="text-xs" text={request.note} />
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {request.secondaryText && (
              <Button
                variant="link"
                onClick={() => onAnswer("secondary")}
                text={request.secondaryText}
                className="sm:mr-auto"
              />
            )}
            <Button
              ref={cancelRef}
              variant="secondary"
              onClick={() => onAnswer(false)}
              text={request.cancelText || (infoOnly ? "Entendido" : "Cancelar")}
            />
            {!infoOnly && (
              <Button
                variant={tone === "danger" ? "danger" : "primary"}
                onClick={() => onAnswer(true)}
                text={request.confirmText || "Confirmar"}
              />
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
