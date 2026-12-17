import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const HASH_WAIT_MS = 3000;

// Desplaza hasta el elemento del ancla (p. ej. /#carreras). Espera a que exista:
// la página puede estar cargándose (lazy) o en la transición de salida de la anterior.
function scrollToHash(hash) {
  const id = decodeURIComponent(hash.slice(1));
  const start = performance.now();
  let frame;
  const tick = () => {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (performance.now() - start < HASH_WAIT_MS) {
      frame = requestAnimationFrame(tick);
    }
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

function useScrollTop() {
  const { pathname, hash } = useLocation();
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (hash) {
      previousPath.current = pathname;
      return scrollToHash(hash);
    }

    // Carga inicial o recarga: dejamos que el navegador restaure su posición
    if (previousPath.current === pathname) return;

    previousPath.current = pathname;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash]);
}

export { useScrollTop };
