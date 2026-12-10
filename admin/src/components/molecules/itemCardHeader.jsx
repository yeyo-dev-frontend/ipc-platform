import { itemHeading } from "../../helpers/itemHeading";
import { Title } from "../atoms/titles";
import { RemoveButton } from "./removeButton";

// Nombre de la tarjeta («Pilar 5 · Convivencia») y botón para quitarla.
export function ItemCardHeader({ label, index, name, disabled, onRemove }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Title
        level="h5"
        text={itemHeading(label, index, name)}
        className="min-w-0 truncate"
      />
      <RemoveButton
        label={`Quitar ${label.toLowerCase()} ${index + 1}`}
        disabled={disabled}
        onClick={onRemove}
      />
    </div>
  );
}
