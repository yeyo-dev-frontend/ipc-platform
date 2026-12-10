import { Button } from "../atoms/button";

// Alterna la vista previa entre el borrador y lo que la web muestra ahora.
export function PreviewSourceToggle({ value, onChange }) {
  const option = (id, text) => (
    <Button
      type="button"
      variant={value === id ? "primary" : "secondary"}
      size="sm"
      aria-pressed={value === id}
      onClick={() => onChange(id)}
    >
      {text}
    </Button>
  );
  return (
    <div
      className="flex gap-2"
      role="group"
      aria-label="Versión que se muestra"
    >
      {option("draft", "Borrador actual")}
      {option("published", "En la web")}
    </div>
  );
}
