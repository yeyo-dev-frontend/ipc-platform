import { useCallback, useMemo, useRef, useState } from "react";
import { useLiveRefresh } from "@/hooks/globals/useLiveRefresh";
import { SiteContentContext } from "./siteContentContext";

async function fetchJsonSafe(url, signal) {
  const response = await fetch(url, {
    method: "GET",
    credentials: "omit",
    signal,
  });
  if (!response.ok) return null;
  return response.json().catch(() => null);
}

export function SiteContentProvider({ children }) {
  const [blocks, setBlocks] = useState({});
  const [documents, setDocuments] = useState({});
  const [careers, setCareers] = useState({});
  const [loaded, setLoaded] = useState(false);
  // Última respuesta de cada recurso: si no cambió, no se vuelve a pintar la página.
  const lastRef = useRef({});

  const fetchAll = useCallback(async (signal) => {
    try {
      const [contentRes, docsRes, careersRes] = await Promise.allSettled([
        fetchJsonSafe("/api/v1/content", signal),
        fetchJsonSafe("/api/v1/documents", signal),
        fetchJsonSafe("/api/v1/careers", signal),
      ]);
      if (signal.aborted) return;

      const apply = (key, result, pick, setter) => {
        const value = result.status === "fulfilled" ? pick(result.value) : null;
        if (!value) return;
        const serialized = JSON.stringify(value);
        if (lastRef.current[key] === serialized) return;
        lastRef.current[key] = serialized;
        setter(value);
      };
      apply("blocks", contentRes, (body) => body?.data?.blocks, setBlocks);
      apply("documents", docsRes, (body) => body?.data?.documents, setDocuments);
      apply("careers", careersRes, (body) => body?.data?.careers, setCareers);
    } catch {
      // Conserva valores base o últimos datos publicados si el backend no responde.
    } finally {
      if (!signal.aborted) setLoaded(true);
    }
  }, []);

  useLiveRefresh(fetchAll);

  const value = useMemo(
    () => ({ blocks, documents, careers, loaded }),
    [blocks, documents, careers, loaded],
  );

  return (
    <SiteContentContext.Provider value={value}>
      {children}
    </SiteContentContext.Provider>
  );
}
