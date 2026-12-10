import { useState } from "react";
import { registerAdmin } from "../../../services/registerAdmin";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { Field } from "../../molecules/field";
import { SelectField } from "../../molecules/selectField";
import { StatusBanner } from "../../molecules/statusBanner";
import { ReauthFields } from "../../molecules/auth/reauthFields";
import { readReauth } from "../../../helpers/accountActions";

const roleOptions = [
  { value: "admissions", text: "Admisión" },
  { value: "events", text: "Eventos" },
];

export function RegisterAdminForm({ onIssued, onCancel }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setError("");
    try {
      const result = await registerAdmin({
        name: fields.get("name").trim(),
        email: fields.get("email").trim(),
        role: fields.get("role"),
        ...readReauth(fields),
      });
      form.reset();
      onIssued(result);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="max-w-2xl rounded-xl border border-blue-light/30 bg-card p-4 shadow-card sm:p-6">
      <div>
        <Title
          level="h3"
          text="Invitar persona"
          className="mb-1"
        />
        <Paragraph
          size="sm"
          text="Le enviaremos a su correo un enlace para activar la cuenta (válido 24 horas). Solo podrá activarla si el correo es real."
        />
      </div>
      <form onSubmit={submit} aria-busy={busy} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Nombre completo"
          name="name"
          type="text"
          minLength={2}
          maxLength={100}
          required
          disabled={busy}
        />
        <Field
          label="Correo institucional"
          name="email"
          type="email"
          maxLength={254}
          required
          disabled={busy}
        />
        <SelectField
          label="Rol"
          name="role"
          defaultValue="admissions"
          options={roleOptions}
          required
          disabled={busy}
        />
        <ReauthFields disabled={busy} />
        {error && (
          <StatusBanner
            role="alert"
            variant="danger"
            text={error}
            className="sm:col-span-2"
          />
        )}
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button
            type="submit"
            disabled={busy}
            text={busy ? "Generando invitación…" : "Crear invitación"}
          />
          {onCancel && (
            <Button
              variant="secondary"
              disabled={busy}
              text="Cancelar"
              onClick={onCancel}
            />
          )}
        </div>
      </form>
    </article>
  );
}
