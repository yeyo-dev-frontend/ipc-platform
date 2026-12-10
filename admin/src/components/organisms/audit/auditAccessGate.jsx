import { useState } from "react";
import { FiLock } from "react-icons/fi";
import { readReauth } from "../../../helpers/accountActions";
import { surfaceClass } from "../../../helpers/surface";
import { openAuditAccess } from "../../../services/audit";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { ReauthFields } from "../../molecules/auth/reauthFields";
import { StatusBanner } from "../../molecules/statusBanner";

// Paso previo a Auditoría: contraseña + código nuevo del autenticador.
export function AuditAccessGate({ onOpened }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    try {
      const data = await openAuditAccess(readReauth(new FormData(form)));
      onOpened(data.unlockedUntil);
    } catch (failure) {
      setError(failure.message);
      form.reset();
      setBusy(false);
    }
  }

  return (
    <section className="mt-6">
      <div
        className={surfaceClass({
          padding: "none",
          className: "max-w-md p-5 sm:p-6",
        })}
      >
        <span className="mb-3 grid size-10 place-items-center rounded-full bg-blue-light/12 text-blue-light">
          <FiLock aria-hidden="true" className="size-5" />
        </span>
        <Title level="h3" text="Confirma que eres tú" />
        <Paragraph
          size="sm"
          className="mt-1.5"
          text="Auditoría muestra quién entró al panel y qué cambió. Para verla o exportarla, escribe tu contraseña y un código nuevo del autenticador."
        />
        <form onSubmit={submit} className="mt-5 grid grid-cols-1 gap-4">
          <ReauthFields disabled={busy} />
          {error && <StatusBanner variant="danger" role="alert" text={error} />}
          <Button
            type="submit"
            disabled={busy}
            text={busy ? "Comprobando…" : "Ver auditoría"}
          />
        </form>
      </div>
    </section>
  );
}
