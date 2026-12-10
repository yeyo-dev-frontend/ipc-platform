import { useCallback, useEffect, useState } from "react";

// Lista paginada con filtros (Consultas, Auditoría). Mientras se pide una página nueva
// no se muestra la anterior; al refrescar la misma consulta, la lista se conserva y
// `refreshing` lo indica. `counts` guarda los últimos contadores por pestaña.
export function useListQuery(fetcher, params, { enabled = true } = {}) {
  const key = JSON.stringify(params);
  const [tick, setTick] = useState(0);
  const [fetched, setFetched] = useState({
    key: "",
    tick: -1,
    list: null,
    error: "",
  });
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    if (!enabled) return undefined;
    let current = true;
    fetcher(JSON.parse(key))
      .then((data) => {
        if (!current) return;
        setFetched({ key, tick, list: data, error: "" });
        if (data?.counts) setCounts(data.counts);
      })
      .catch((failure) => {
        if (!current) return;
        setFetched((prev) => ({
          key,
          tick,
          list: prev.key === key ? prev.list : null,
          error: failure.message,
          failure,
        }));
      });
    return () => {
      current = false;
    };
  }, [fetcher, key, tick, enabled]);

  const refresh = useCallback(() => setTick((value) => value + 1), []);

  const same = fetched.key === key;
  const list = same ? fetched.list : null;
  return {
    list,
    counts,
    error: same ? fetched.error : "",
    failure: same ? fetched.failure : null,
    refreshing: Boolean(enabled && same && list && fetched.tick !== tick),
    refresh,
  };
}
