import { surfaceClass } from "../../../helpers/surface";
import { useState } from "react";
import { FiCheck, FiCopy, FiEye, FiEyeOff } from "react-icons/fi";
import { ROLE_LABELS } from "../../../data/workspaceAreas";
import { copyText } from "../../../services/copyText";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";
import { Code } from "../../atoms/code";
import { IconButton } from "../../atoms/iconButton";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";

export function InvitationResult({ invitation }) {
  const intro = invitation.reactivated ? "Cuenta reactivada para" : "Cuenta creada para";
  const { admin, activationToken, emailSent } = invitation;
  // Con el correo enviado, el código queda oculto: solo es un respaldo por si no llega.
  const [visible, setVisible] = useState(!emailSent);
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    if (await copyText(activationToken)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  }

  return (
    <article
      className={surfaceClass({ className: "mb-5" })}
      role="status"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <Title
          level="h3"
          text={
            emailSent
              ? "Invitación enviada por correo"
              : "Código de activación emitido"
          }
        />
        <Badge variant="warning" text="Pendiente de activación · 24 h" />
      </div>
      <Paragraph>
        {intro}{" "}
        <Paragraph
          as="strong"
          variant="ink"
          weight="bold"
          text={admin.name}
        />{" "}
        ({admin.email}) con rol{" "}
        <Paragraph
          as="strong"
          variant="ink"
          weight="bold"
          text={ROLE_LABELS[admin.role]}
        />
        .{" "}
        {emailSent
          ? "Le enviamos un enlace de activación a su correo; la cuenta solo se activará si lo abre, así que también confirma que el correo es real. Si no le llega (revisa spam), comparte el código de respaldo por un canal privado. Vence en 24 horas y solo se muestra esta vez."
          : "No se pudo enviar el correo. Comparte este código por un canal privado tras verificar su identidad; vence en 24 horas y solo se muestra esta vez."}
      </Paragraph>
      {visible && (
        <div className="my-4.5 flex items-center justify-between gap-3 rounded-lg border border-line bg-soft p-3.5">
          <Code text={activationToken} />
          <IconButton
            variant="soft"
            label={copied ? "Código copiado" : "Copiar código de activación"}
            onClick={copyCode}
            data-copy-code
            className="shrink-0"
          >
            {copied ? (
              <FiCheck aria-hidden="true" className="text-lg" />
            ) : (
              <FiCopy aria-hidden="true" className="text-lg" />
            )}
          </IconButton>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Button
          variant="link"
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? (
            <>
              <FiEyeOff aria-hidden="true" /> Ocultar código
            </>
          ) : (
            <>
              <FiEye aria-hidden="true" />{" "}
              {emailSent ? "Mostrar código de respaldo" : "Mostrar código"}
            </>
          )}
        </Button>
        {copied && (
          <Paragraph
            as="span"
            size="sm"
            variant="institutional"
            weight="semi"
            text="¡Código copiado al portapapeles!"
          />
        )}
      </div>
    </article>
  );
}
