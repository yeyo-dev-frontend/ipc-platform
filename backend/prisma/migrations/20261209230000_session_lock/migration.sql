-- Bloqueo por inactividad: activeAt solo cambia con actividad real de la persona
-- (aviso del panel, desbloqueo o inicio de sesión), no con consultas en segundo plano.
-- auditUnlockedUntil: ventana breve en la que Auditoría queda abierta tras pedir
-- contraseña y código del autenticador.
ALTER TABLE "sessions"
  ADD COLUMN "activeAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "auditUnlockedUntil" TIMESTAMPTZ(3);
