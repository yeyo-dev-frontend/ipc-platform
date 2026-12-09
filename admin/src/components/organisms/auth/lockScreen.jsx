import { useEffect, useRef, useState } from "react";
import { FiLock } from "react-icons/fi";
import { logoutSession, unlockSession } from "../../../services/session";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { Brand } from "../../molecules/brand";
import { Field } from "../../molecules/field";
import { StatusBanner } from "../../molecules/statusBanner";

// Pantalla de bloqueo por inactividad. Cubre todo el panel (que sigue montado debajo,
// con lo que se estaba editando) y solo se abre con un código nuevo del autenticador.
export function LockScreen({ admin, onUnlocked }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const code = String(new FormData(form).get("code") ?? "").trim();
    setBusy(true);
    setError("");
    try {
      await unlockSession(code);
      onUnlocked?.();
    } catch (failure) {
      if (failure.status === 401) return;
      setError(failure.message);
      form.reset();
      inputRef.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    if (busy) return;
    setBusy(true);
    try {
      await logoutSession();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lock-title"
      className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-surface px-5 py-10"
    >
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center text-white">
          <Brand />
        </div>
        <div className="rounded-2xl border border-line bg-card p-6 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.45)] sm:p-7">
          <span className="mb-4 grid size-11 place-items-center rounded-full bg-blue-light/12 text-blue-light">
            <FiLock aria-hidden="true" className="size-5" />
          </span>
          <Title level="h2" id="lock-title" text="Panel bloqueado" />
          <Paragraph
            size="sm"
            className="mt-2"
            text={
              (admin?.name ? admin.name.split(" ")[0] + ", pasaron" : "Pasaron") +
              " 10 minutos sin actividad. Escribe el código de 6 dígitos de tu autenticador para seguir."
            }
          />
          <Paragraph
            size="sm"
            className="mt-1"
            text="Lo que estabas editando sigue aquí."
          />
          <form onSubmit={submit} className="mt-5 grid grid-cols-1 gap-4">
            <Field
              ref={inputRef}
              label="Código del autenticador"
              name="code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              autoComplete="one-time-code"
              required
              disabled={busy}
            />
            {error && (
              <StatusBanner variant="danger" role="alert" text={error} />
            )}
            <Button
              type="submit"
              disabled={busy}
              text={busy ? "Comprobando…" : "Desbloquear"}
            />
            <Button
              type="button"
              variant="outline"
              data-logout
              disabled={busy}
              onClick={logout}
              text="Cerrar sesión"
            />
          </form>
        </div>
      </div>
    </div>
  );
}
