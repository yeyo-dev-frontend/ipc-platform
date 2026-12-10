import { useLayoutEffect, useRef } from "react";
import { FiPlus } from "react-icons/fi";
import { Button } from "../../atoms/button";
import { fieldErrorFor } from "../../../helpers/contentMeta";
import { Field } from "../field";
import { RemoveButton } from "../removeButton";

// Lista de textos cortos (ámbitos, cursos). Enter añade el siguiente
// elemento y Retroceso en un elemento vacío lo quita.
export function StringListEditor({
  itemLabel,
  items,
  minItems = 1,
  maxItems,
  fieldPrefix,
  fieldErrors,
  disabled,
  onChange,
  addLabel,
  className = "grid gap-2.5",
}) {
  const listRef = useRef(null);
  const pendingFocus = useRef(null);

  // Enfoca la fila nueva en el mismo commit, antes de la siguiente tecla.
  useLayoutEffect(() => {
    if (pendingFocus.current === null) return;
    listRef.current
      ?.querySelector(`[data-list-index="${pendingFocus.current}"]`)
      ?.focus();
    pendingFocus.current = null;
  });

  function focusItem(index) {
    pendingFocus.current = index;
  }

  const update = (index, value) =>
    onChange(items.map((item, i) => (i === index ? value : item)));

  function insertAfter(index) {
    if (items.length >= maxItems) return;
    onChange([...items.slice(0, index + 1), "", ...items.slice(index + 1)]);
    focusItem(index + 1);
  }

  function remove(index) {
    if (items.length <= minItems) return;
    onChange(items.filter((_, i) => i !== index));
    focusItem(Math.max(0, index - 1));
  }

  function handleKeyDown(event, index) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      insertAfter(index);
    } else if (
      event.key === "Backspace" &&
      items[index] === "" &&
      items.length > minItems
    ) {
      event.preventDefault();
      remove(index);
    }
  }

  return (
    <div ref={listRef} className={className}>
      {items.map((item, index) => (
        <div key={index} className="grid grid-cols-[1fr_auto] items-end gap-2">
          <Field
            label={`${itemLabel} ${index + 1}`}
            value={item}
            disabled={disabled}
            data-list-index={index}
            enterKeyHint={index === items.length - 1 ? "enter" : "next"}
            onChange={(event) => update(index, event.target.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            errorMessage={fieldErrorFor(fieldErrors, `${fieldPrefix}.${index}`)}
          />
          <RemoveButton
            label={`Quitar ${itemLabel.toLowerCase()} ${index + 1}`}
            disabled={disabled || items.length <= minItems}
            onClick={() => remove(index)}
          />
        </div>
      ))}
      {/* En el celular no siempre se ve el Enter: botón visible para añadir. */}
      {addLabel && items.length < maxItems && (
        <Button
          variant="link"
          size="sm"
          disabled={disabled}
          className="justify-self-start"
          onClick={() => {
            onChange([...items, ""]);
            focusItem(items.length);
          }}
        >
          <FiPlus aria-hidden="true" />
          {addLabel}
        </Button>
      )}
    </div>
  );
}
