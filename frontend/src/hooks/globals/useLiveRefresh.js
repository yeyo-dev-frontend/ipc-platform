import { useEffect, useRef } from "react";
import { startLiveRefresh } from "@/helpers/liveRefresh";

// load(signal) vuelve a pedir los datos; ver helpers/liveRefresh.js.
export function useLiveRefresh(load, options) {
  const loadRef = useRef(load);
  const intervalMs = options?.intervalMs;

  useEffect(() => {
    loadRef.current = load;
  }, [load]);

  useEffect(
    () =>
      startLiveRefresh((signal) => loadRef.current(signal), {
        ...(intervalMs && { intervalMs }),
      }),
    [intervalMs],
  );
}
