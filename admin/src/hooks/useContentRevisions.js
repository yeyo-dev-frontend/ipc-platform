import { useCallback, useEffect, useState } from "react";
import { listContentRevisions } from "../services/content";

// Historial de un bloque: se pide al abrir la pestaña Historial y se pagina.
export function useContentRevisions(blockKey, active, onError) {
  const [revisions, setRevisions] = useState(null);
  const [page, setPage] = useState(1);

  const load = useCallback(
    async (key, nextPage = 1) => {
      try {
        const data = await listContentRevisions(key, nextPage);
        setRevisions(data);
        setPage(nextPage);
      } catch (err) {
        onError(err.message || "No se pudo cargar el historial de revisiones.");
      }
    },
    [onError],
  );

  useEffect(() => {
    if (!active || !blockKey || revisions) return;
    let cancelled = false;
    listContentRevisions(blockKey, 1)
      .then((data) => {
        if (cancelled) return;
        setRevisions(data);
        setPage(1);
      })
      .catch((err) => {
        if (!cancelled)
          onError(
            err.message || "No se pudo cargar el historial de revisiones.",
          );
      });
    return () => {
      cancelled = true;
    };
  }, [active, blockKey, revisions, onError]);

  // Olvida el historial cargado (se volverá a pedir al abrir la pestaña).
  const reset = useCallback(() => {
    setRevisions(null);
    setPage(1);
  }, []);

  return { revisions, page, load, reset };
}
