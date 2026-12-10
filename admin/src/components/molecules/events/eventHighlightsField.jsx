import { Paragraph } from "../../atoms/paragraph";
import { EVENT_HIGHLIGHTS_MAX } from "../../../helpers/eventFormErrors";
import { StringListEditor } from "../careers/stringListEditor";

// Puntos destacados del evento (opcionales, hasta cuatro).
export function EventHighlightsField({
  items,
  errorMessage,
  disabled,
  onChange,
}) {
  return (
    <fieldset className="grid gap-2.5">
      <legend className="mb-1 font-poppins text-sm font-semibold text-ink">
        Puntos destacados (opcional, hasta {EVENT_HIGHLIGHTS_MAX})
      </legend>
      <StringListEditor
        itemLabel="Punto"
        items={items}
        maxItems={EVENT_HIGHLIGHTS_MAX}
        fieldPrefix="highlights"
        addLabel="Añadir punto"
        fieldErrors={{}}
        disabled={disabled}
        onChange={onChange}
      />
      <Paragraph
        size="sm"
        text={
          items.length < EVENT_HIGHLIGHTS_MAX
            ? "También puedes pulsar Enter al final de un punto para añadir otro."
            : "Ya tienes los cuatro puntos posibles."
        }
      />
      {errorMessage && (
        <Paragraph
          role="alert"
          size="sm"
          variant="danger"
          text={errorMessage}
        />
      )}
    </fieldset>
  );
}
