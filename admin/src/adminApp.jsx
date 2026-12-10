import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { RoleRoute } from "./components/organisms/roleRoute";
import { WorkspaceDashboard } from "./components/organisms/workspaceDashboard";
import { AccountPage } from "./components/pages/accountPage";
import { AreaPage } from "./components/pages/areaPage";
import { WorkspacePage } from "./components/pages/workspacePage";
import { WORKSPACE_AREAS } from "./data/workspaceAreas";
import { useAdminSession } from "./hooks/useAdminSession";
import { logoutSession } from "./services/session";
import { WAITING_NOTICE } from "./services/session/recoveryPending";
import { Button } from "./components/atoms/button";
import { Paragraph } from "./components/atoms/paragraph";
import { LockScreen } from "./components/organisms/auth/lockScreen";

import { useUnsavedChanges } from "./context/unsavedChangesContext";

// El acceso (con el generador de QR del autenticador) solo se descarga sin sesión.
const AccessPage = lazy(() =>
  import("./components/pages/accessPage").then((module) => ({
    default: module.AccessPage,
  })),
);

export function AdminApp() {
  const { confirmExit } = useUnsavedChanges();
  const {
    session,
    restoring,
    locked,
    waiting,
    notice,
    onAuthenticated,
    cancelPending,
  } = useAdminSession();
  // Bloqueo detectado al recargar: aún no hay JWT, así que se pide el código antes.
  if (!restoring && !session && locked)
    return (
      <main className="min-h-svh bg-surface">
        <LockScreen />
      </main>
    );
  if (restoring || waiting)
    return (
      <main className="grid min-h-svh place-content-center gap-4 bg-surface p-6 text-center">
        <Paragraph
          role="status"
          align="center"
          text={restoring ? "Recuperando sesión…" : notice || WAITING_NOTICE}
        />
        {waiting && !restoring && (
          <Button
            variant="secondary"
            text="Cancelar el acceso pendiente"
            onClick={cancelPending}
          />
        )}
      </main>
    );
  if (!session) {
    return (
      <Routes>
        <Route
          path="/"
          element={
            <Suspense fallback={<main className="min-h-svh bg-surface" />}>
              <AccessPage
                onAuthenticated={onAuthenticated}
                initialNotice={notice}
              />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  return (
    <>
      <div className="contents" inert={locked} aria-hidden={locked || undefined}>
        <WorkspaceRoutes session={session} confirmExit={confirmExit} />
      </div>
      {locked && <LockScreen admin={session.admin} />}
    </>
  );
}

function WorkspaceRoutes({ session, confirmExit }) {
  return (
    <Routes>
      <Route
        element={
          <WorkspacePage
            admin={session.admin}
            onLogout={async () => {
              if (await confirmExit()) logoutSession();
            }}
          />
        }
      >
        <Route index element={<WorkspaceDashboard admin={session.admin} />} />
        <Route path="/cuenta" element={<AccountPage admin={session.admin} />} />
        <Route
          path="/admision"
          element={<Navigate to="/admision/consultas" replace />}
        />
        {WORKSPACE_AREAS.map((area) => (
          <Route
            key={area.slug}
            path={area.path + "/*"}
            element={
              <RoleRoute
                role={session.admin.role}
                allowed={area.roles}
                title={area.title}
              >
                <AreaPage area={area} admin={session.admin} />
              </RoleRoute>
            }
          />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
