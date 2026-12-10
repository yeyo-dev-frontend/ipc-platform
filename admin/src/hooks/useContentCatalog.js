import { useCallback, useEffect, useState } from "react";
import { listContentBlocks } from "../services/content";

// Catálogo de bloques de Contenido filtrado por sección. refresh() vuelve a pedirlo
// (por ejemplo, al volver a la lista para actualizar los contadores).
export function useContentCatalog(section, onError) {
  const [catalog, setCatalog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    listContentBlocks(section)
      .then((data) => {
        if (!cancelled) setCatalog(data);
      })
      .catch((err) => {
        if (!cancelled)
          onError(
            err.message || "No se pudo cargar el contenido institucional.",
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [section, tick, onError]);

  const refresh = useCallback(() => setTick((value) => value + 1), []);

  // Sustituye un bloque del catálogo tras guardarlo o publicarlo.
  const replaceBlock = useCallback((block) => {
    setCatalog((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              item.key === block.key ? block : item,
            ),
          }
        : prev,
    );
  }, []);

  return { catalog, loading, refresh, replaceBlock };
}
