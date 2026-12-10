import { useState } from "react";
import { FiCheck } from "react-icons/fi";
import { Button } from "../../atoms/button";
import { Field } from "../field";
import { TextareaField } from "../textareaField";

// Título y descripción visibles en la web para un documento.
export function DocumentTextsForm({ doc, busy, onSave, onCancel }) {
  const [title, setTitle] = useState(doc.title);
  const [description, setDescription] = useState(doc.description);

  async function submitMeta(event) {
    event.preventDefault();
    await onSave({ title: title.trim(), description: description.trim() });
  }

  return (
    <form
      onSubmit={submitMeta}
      className="space-y-3 rounded-lg border border-blue-light/30 bg-surface p-3"
    >
      <Field
        label="Título visible en la web"
        value={title}
        maxLength={140}
        disabled={busy}
        onChange={(event) => setTitle(event.target.value)}
      />
      <TextareaField
        label="Descripción breve"
        rows={2}
        value={description}
        maxLength={400}
        disabled={busy}
        onChange={(event) => setDescription(event.target.value)}
      />
      <div className="flex gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={busy}>
          <FiCheck aria-hidden="true" />
          Guardar textos
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={busy}
          onClick={onCancel}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
