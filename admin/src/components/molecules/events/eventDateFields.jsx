import { Paragraph } from "../../atoms/paragraph";
import { Field } from "../field";

// Inicio y fin del evento en hora de Lima. En un evento publicado la fecha
// solo se cambia con «Reprogramar» o «Posponer».
export function EventDateFields({ startsAt, endsAt, errors, locked }) {
  return (
    <div className="grid grid-cols-1 gap-4 @lg:grid-cols-2">
      <Field
        label="Inicio (hora de Lima)"
        name="startsAt"
        errorMessage={errors.startsAt}
        type="datetime-local"
        defaultValue={startsAt}
        disabled={locked}
        required
      />
      <Field
        label="Finalización (hora de Lima)"
        name="endsAt"
        type="datetime-local"
        defaultValue={endsAt}
        errorMessage={errors.endsAt}
        disabled={locked}
        required
      />
      {locked && (
        <Paragraph
          size="sm"
          className="@lg:col-span-2"
          text="La fecha de un evento publicado se cambia con «Reprogramar» o «Posponer», para que la web muestre el aviso del cambio."
        />
      )}
    </div>
  );
}
