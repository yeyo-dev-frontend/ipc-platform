import { useCallback, useEffect, useState } from "react";
import {
  closeAuditAccess,
  closeAuditAccessOnExit,
} from "../../../services/audit";
import { observeLock } from "../../../services/session";
import { AuditAccessGate } from "./auditAccessGate";
import { AuditRegister } from "./auditRegister";

// Auditoría muestra accesos y operaciones sensibles: al entrar se pide contraseña +
// código nuevo. El servidor abre una ventana de 15 minutos solo para esta sesión;
// salir del área, el bloqueo por inactividad o el vencimiento la vuelven a cerrar.
export function AuditPanel() {
  const [unlockedUntil, setUnlockedUntil] = useState(null);
  const lose = useCallback(() => setUnlockedUntil(null), []);

  useEffect(() => observeLock((locked) => locked && lose()), [lose]);

  useEffect(() => {
    if (!unlockedUntil) return;
    const timer = setTimeout(lose, Date.parse(unlockedUntil) - Date.now());
    return () => {
      clearTimeout(timer);
    };
  }, [unlockedUntil, lose]);

  const open = Boolean(unlockedUntil);
  useEffect(() => {
    if (!open) return;
    window.addEventListener("pagehide", closeAuditAccessOnExit);
    return () => {
      window.removeEventListener("pagehide", closeAuditAccessOnExit);
      closeAuditAccess().catch(() => {});
    };
  }, [open]);

  if (!unlockedUntil) return <AuditAccessGate onOpened={setUnlockedUntil} />;
  return <AuditRegister onAccessLost={lose} unlockedUntil={unlockedUntil} />;
}
