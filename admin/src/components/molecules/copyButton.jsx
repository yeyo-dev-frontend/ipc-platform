import { useEffect, useRef, useState } from "react";
import { FiCheck, FiCopy } from "react-icons/fi";

export function CopyButton({ value, label, compact = false }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    try {
      await navigator.clipboard?.writeText(value);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sin permiso de portapapeles en contextos restringidos.
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copiar ${label}`}
      className={`inline-flex cursor-pointer items-center gap-1 rounded-md border border-line bg-soft px-2 font-poppins text-xs font-medium text-muted transition-colors hover:border-blue-light/40 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
        compact ? "min-h-7 py-0.5" : "min-h-8 py-1"
      }`}
    >
      {copied ? (
        <>
          <FiCheck aria-hidden="true" className="text-success-soft" />
          <span className="text-success-soft">Copiado</span>
        </>
      ) : (
        <>
          <FiCopy aria-hidden="true" />
          <span>Copiar</span>
        </>
      )}
    </button>
  );
}
