import { useCallback, useState } from "react";

// Estado común de las acciones de un editor: ocupado, error, aviso, errores por campo
// y conflicto de versión. run() envuelve una acción: limpia los avisos, marca ocupado
// y, si la acción devuelve un texto, lo muestra como aviso.
export function useActionStatus({ conflictCode } = {}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [conflict, setConflict] = useState(false);

  const clear = useCallback(() => {
    setError("");
    setNotice("");
    setFieldErrors({});
    setConflict(false);
  }, []);

  const fail = useCallback(
    (err, fallback) => {
      setError(err?.message || fallback);
      setConflict(Boolean(conflictCode) && err?.code === conflictCode);
      setFieldErrors(err?.fields || {});
    },
    [conflictCode],
  );

  const run = useCallback(
    async (task, fallback) => {
      setBusy(true);
      setError("");
      setNotice("");
      setFieldErrors({});
      try {
        const message = await task();
        if (typeof message === "string" && message) setNotice(message);
        return true;
      } catch (err) {
        fail(err, fallback);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [fail],
  );

  return {
    busy,
    error,
    notice,
    fieldErrors,
    conflict,
    setError,
    setNotice,
    setFieldErrors,
    setConflict,
    clear,
    fail,
    run,
  };
}
