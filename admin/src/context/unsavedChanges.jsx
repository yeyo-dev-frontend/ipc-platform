import { useCallback, useEffect, useRef, useState } from "react";
import { useBlocker } from "react-router-dom";
import { useFeedback } from "./feedbackContext";
import { UnsavedChangesContext } from "./unsavedChangesContext";

export function UnsavedChangesProvider({ children }) {
  const { confirm } = useFeedback();
  const [guard, setGuard] = useState({ dirty: false, busy: false, scope: null });

  // Promesa: true si se puede salir (no hay cambios o se aceptó perderlos).
  const confirmExit = useCallback(async () => {
    if (guard.busy) {
      await confirm({
        tone: "info",
        title: "Espera un momento",
        message: "Se están guardando los cambios. Podrás salir en cuanto termine.",
      });
      return false;
    }
    if (!guard.dirty) return true;
    return confirm({
      tone: "danger",
      title: "¿Salir sin guardar?",
      message:
        "Tienes cambios sin guardar en este formulario. Si sales ahora, se perderán.",
      confirmText: "Salir y descartar",
      cancelText: "Seguir editando",
    });
  }, [guard, confirm]);

  // Tras guardar, el formulario navega antes de que el aviso se actualice.
  const skipNext = useRef(false);
  const allowNextNavigation = useCallback(() => {
    skipNext.current = true;
  }, []);

  const blocker = useBlocker(({ nextLocation }) => {
    if (skipNext.current) {
      skipNext.current = false;
      return false;
    }
    if (!guard.dirty && !guard.busy) return false;
    const path = nextLocation.pathname;
    const insideScope =
      guard.scope && (path === guard.scope || path.startsWith(guard.scope + "/"));
    return !insideScope;
  });
  const asking = useRef(false);
  useEffect(() => {
    if (blocker.state !== "blocked" || asking.current) return;
    asking.current = true;
    confirmExit().then((leave) => {
      asking.current = false;
      if (leave) blocker.proceed();
      else blocker.reset();
    });
  }, [blocker, confirmExit]);

  useEffect(() => {
    if (!guard.dirty && !guard.busy) return;
    function beforeUnload(event) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [guard]);

  return (
    <UnsavedChangesContext.Provider value={{ setGuard, confirmExit, allowNextNavigation }}>
      {children}
    </UnsavedChangesContext.Provider>
  );
}
