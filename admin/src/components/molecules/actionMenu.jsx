import { useEffect, useId, useRef, useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import { twMerge } from "tailwind-merge";
import { Button } from "../atoms/button";

// Menú «Más acciones»: flechas para moverse, Escape o Tab para cerrar.
// items: [{ id, label, onSelect, tone?: "danger", Icon? }]
export function ActionMenu({
  label = "Más acciones",
  items,
  disabled = false,
  className = "",
  buttonClassName = "",
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    rootRef.current?.querySelector('[role="menuitem"]')?.focus();
    function onPointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function close(focusTrigger = true) {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }

  function onMenuKeyDown(event) {
    const options = [...rootRef.current.querySelectorAll('[role="menuitem"]')];
    const index = options.indexOf(document.activeElement);
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Tab") {
      setOpen(false);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      options[(index + step + options.length) % options.length]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      options[event.key === "Home" ? 0 : options.length - 1]?.focus();
    }
  }

  if (!items.length) return null;

  return (
    <div ref={rootRef} className={twMerge("relative", className)}>
      <Button
        ref={triggerRef}
        variant="secondary"
        size="sm"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={twMerge("w-full", buttonClassName)}
      >
        {label}
        <FiChevronDown
          aria-hidden="true"
          className={`transition-transform duration-150 ${open ? "rotate-180" : ""}`}
        />
      </Button>
      {open && (
        <ul
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKeyDown}
          className="absolute top-full left-0 z-30 mt-2 min-w-56 overflow-hidden rounded-lg border border-line bg-[#141d2e] py-1.5 shadow-2xl sm:right-0 sm:left-auto"
        >
          {items.map(({ id, label: itemLabel, onSelect, tone, Icon }) => (
            <li key={id} role="none">
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  close(false);
                  onSelect();
                }}
                className={`flex min-h-11 w-full items-center gap-2.5 px-3.5 text-left font-poppins text-sm font-semibold transition-colors outline-none hover:bg-white/8 focus-visible:bg-white/10 ${
                  tone === "danger" ? "text-[#fca5a5]" : "text-ink"
                }`}
              >
                {Icon && <Icon aria-hidden="true" className="shrink-0 text-base" />}
                {itemLabel}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
