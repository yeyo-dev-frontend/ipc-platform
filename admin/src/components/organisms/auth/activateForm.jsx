import { useState } from "react";
import { completeRecovery } from "../../../services/accountRecovery";
import { activateAccount } from "../../../services/activateAccount";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Field } from "../../molecules/field";
import { PasswordField } from "../../molecules/passwordField";
import { StatusBanner } from "../../molecules/statusBanner";

export function ActivateForm({
  onActivated,
  onBack,
  recovering = false,
  initialToken = "",
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const token = fields.get("token").trim();
    const password = fields.get("password");
    const confirmPassword = fields.get("confirmPassword");
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (recovering) {
        await completeRecovery(token, password);
        onActivated(
          "Contraseña restablecida. Inicia sesión para verificar tu identidad.",
        );
        return;
      }
      await activateAccount(token, password);
      onActivated(
        "Cuenta activada. Inicia sesión para configurar el autenticador.",
      );
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Paragraph
        text={
          initialToken
            ? "Abriste el enlace de tu correo. Crea una contraseña de al menos 15 caracteres."
            : recovering
              ? "Pide ayuda a la administración del IPC: te enviará a tu correo un enlace para elegir una contraseña nueva. Si te dieron un código, escríbelo aquí."
              : "Abre el enlace que te llegó al correo o escribe aquí el código de activación, y crea una contraseña de al menos 15 caracteres."
        }
      />
      <form onSubmit={submit} aria-busy={busy} className="mt-8 grid grid-cols-1 gap-4.5">
        <Field
          label={
            recovering ? "Código de restablecimiento" : "Código de activación"
          }
          name="token"
          type="text"
          pattern="[A-Za-z0-9_\-]{43}"
          maxLength={43}
          autoComplete="off"
          spellCheck={false}
          defaultValue={initialToken}
          required
          disabled={busy}
        />
        <PasswordField
          label="Nueva contraseña"
          name="password"
          minLength={15}
          maxLength={128}
          autoComplete="new-password"
          required
          disabled={busy}
        />
        <PasswordField
          label="Confirmar contraseña"
          name="confirmPassword"
          minLength={15}
          maxLength={128}
          autoComplete="new-password"
          required
          disabled={busy}
        />
        {error && <StatusBanner role="alert" variant="danger" text={error} />}
        <Button
          type="submit"
          disabled={busy}
          text={
            busy
              ? "Guardando…"
              : recovering
                ? "Restablecer contraseña"
                : "Activar cuenta"
          }
        />
      </form>
      <div className="mt-3 flex flex-wrap justify-between gap-2.5">
        <Button
          variant="link"
          disabled={busy}
          text="Volver al acceso"
          onClick={() => onBack("")}
        />
      </div>
    </>
  );
}
