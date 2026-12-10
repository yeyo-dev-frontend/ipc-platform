import { surfaceClass } from "../../../helpers/surface";
import { useState } from "react";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { ReauthFields } from "../../molecules/auth/reauthFields";
import { readReauth } from "../../../helpers/accountActions";
import { StatusBanner } from "../../molecules/statusBanner";

export function ReauthenticationForm({
  title,
  submitText,
  children,
  onSubmit,
  result,
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setError("");
    try {
      await onSubmit(readReauth(fields), fields);
      form.reset();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className={surfaceClass({ padding: "md", interactive: true })}>
      <summary className="cursor-pointer py-0.5">
        <Paragraph
          as="span"
          size="sm"
          variant="institutional"
          weight="bold"
          text={title}
        />
      </summary>
      {result || (
        <form onSubmit={submit} className="mt-4 grid grid-cols-1 max-w-md gap-4 border-t border-line/60 pt-4">
          {children}
          <ReauthFields />
          {error && <StatusBanner variant="danger" role="alert" text={error} />}
          <Button type="submit" disabled={busy} text={submitText} />
        </form>
      )}
    </details>
  );
}
