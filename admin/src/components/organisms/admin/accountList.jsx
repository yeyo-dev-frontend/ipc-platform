import { LoadingList } from "../../molecules/loadingList";
import { useCallback, useEffect, useRef, useState } from "react";
import { ROLE_LABELS } from "../../../data/workspaceAreas";
import {
  changeAccountRole,
  deactivateAccount,
  listAccounts,
  reactivateAccount,
} from "../../../services/accounts";
import { getSession } from "../../../services/session";
import { issueRecovery } from "../../../services/accountRecovery";
import { reissueActivation } from "../../../services/reissueActivation";
import { useFeedback } from "../../../context/feedbackContext";
import { useAutoRefresh } from "../../../hooks/useAutoRefresh";
import { readReauth } from "../../../helpers/accountActions";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { AccountItem } from "../../molecules/admin/accountItem";
import { StatusBanner } from "../../molecules/statusBanner";

export function AccountList({ revision, onIssued }) {
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${revision}:${attempt}`;
  const [fetched, setFetched] = useState({
    key: "",
    accounts: null,
    error: "",
  });
  const [actionError, setActionError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);
  const [recovery, setRecovery] = useState(null);
  const { confirm } = useFeedback();
  const selfId = getSession()?.admin?.id;

  useEffect(() => {
    let active = true;
    listAccounts()
      .then(({ accounts: loaded }) => {
        if (active) setFetched({ key: requestKey, accounts: loaded, error: "" });
      })
      .catch((failure) => {
        if (active)
          setFetched({
            key: requestKey,
            accounts: null,
            error: failure.message,
          });
      });
    return () => {
      active = false;
    };
  }, [requestKey]);

  // Mantiene el listado al día (activaciones, cambios hechos desde otra pestaña o por
  // otra persona) sin parpadeos; se pausa mientras hay una acción abierta.
  const changedAtRef = useRef(0);
  const silentRefresh = useCallback(() => {
    const startedAt = Date.now();
    listAccounts()
      .then(({ accounts: loaded }) => {
        // Una acción terminada mientras tanto manda: esta respuesta ya llegaría vieja.
        if (changedAtRef.current >= startedAt) return;
        setFetched((current) =>
          current.key === requestKey && current.accounts
            ? { ...current, accounts: loaded }
            : current,
        );
      })
      .catch(() => {});
  }, [requestKey]);
  useAutoRefresh(silentRefresh, {
    paused: Boolean(pending) || submittingId !== null,
  });

  const accounts = fetched.key === requestKey ? fetched.accounts : null;
  const error =
    (pending ? "" : actionError) ||
    (fetched.key === requestKey ? fetched.error : "");

  const activeAdminCount = (accounts || []).filter(
    (item) => item.role === "admin" && item.isActive,
  ).length;

  function replaceAccount(updated, changes = {}) {
    changedAtRef.current = Date.now();
    setFetched((current) => ({
      ...current,
      accounts: (current.accounts || []).map((item) =>
        item.id === updated.id ? { ...item, ...updated, ...changes } : item,
      ),
    }));
  }

  async function handleSubmitAction(target, action, fields) {
    setActionError("");
    setFeedback("");
    setSubmittingId(target.id);
    const proof = readReauth(fields);
    try {
      if (action === "deactivate") {
        const { admin } = await deactivateAccount(target.id, proof);
        replaceAccount(admin, { status: "deactivated" });
        setFeedback(
          `Cuenta de ${target.name} (${target.email}) desactivada. Sus sesiones activas fueron revocadas.`,
        );
      } else if (action === "role") {
        const role = fields.get("role");
        const { admin } = await changeAccountRole(target.id, role, proof);
        replaceAccount(admin);
        setFeedback(
          `${target.name} ahora tiene el rol ${ROLE_LABELS[admin.role]}. Sus sesiones abiertas se cerraron.`,
        );
      } else if (action === "recovery") {
        const result = await issueRecovery({
          ...proof,
          email: target.email,
          resetMfa: fields.has("resetMfa"),
          identityVerified: fields.has("verified"),
        });
        setRecovery({
          id: target.id,
          token: result.token,
          emailSent: result.emailSent === true,
        });
      } else if (action === "reactivate") {
        const invitation = await reactivateAccount(target.id, proof);
        replaceAccount(invitation.admin, { status: "pending" });
        setFeedback(
          invitation.emailSent
            ? `Cuenta de ${target.name} reactivada. Le enviamos un enlace de activación a ${target.email}.`
            : `Cuenta de ${target.name} reactivada. No se pudo enviar el correo: entrega el código que aparece arriba.`,
        );
        onIssued?.({ ...invitation, reactivated: true });
      }
      setPending(null);
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleReissue(target) {
    const accepted = await confirm({
      title: `¿Reenviar la activación a ${target.name}?`,
      message: `Se anulará el enlace anterior y le enviaremos uno nuevo a ${target.email}, válido por 24 horas.`,
      confirmText: "Enviar enlace nuevo",
    });
    if (!accepted) return;
    setActionError("");
    setFeedback("");
    setSubmittingId(target.id);
    try {
      const result = await reissueActivation(target.email);
      setFeedback(
        result.emailSent
          ? `Enviamos un enlace de activación nuevo a ${target.email}.`
          : `No se pudo enviar el correo a ${target.email}. Entrega el código nuevo que aparece arriba.`,
      );
      onIssued?.(result);
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <section aria-labelledby="accounts-heading" className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Title level="h3" id="accounts-heading" text="Cuentas del personal" />
        <Button
          variant="link"
          disabled={!accounts && !error}
          text="Actualizar listado"
          onClick={() => {
            setActionError("");
            setFeedback("");
            setPending(null);
            setAttempt((value) => value + 1);
          }}
        />
      </div>

      {feedback && (
        <StatusBanner
          role="status"
          variant="success"
          text={feedback}
          className="mt-3 mb-0"
        />
      )}

      {error && (
        <StatusBanner
          role="alert"
          variant="danger"
          text={error}
          className="mt-3 mb-0"
        />
      )}

      {!accounts && !error ? (
        <LoadingList label="Cargando cuentas…" className="mt-3" />
      ) : accounts && !accounts.length ? (
        <Paragraph
          className="mt-3"
          text="Todavía no hay cuentas registradas."
        />
      ) : accounts ? (
        <ul className="mt-4 grid grid-cols-1 gap-3">
          {accounts.map((account) => (
            <AccountItem
              key={account.id}
              account={account}
              isSelf={account.id === selfId}
              isProtectedLastAdmin={
                account.role === "admin" && activeAdminCount <= 1
              }
              action={pending?.id === account.id ? pending.action : null}
              submitting={submittingId === account.id}
              error={pending?.id === account.id ? actionError : ""}
              onStartAction={(id, action) => {
                setActionError("");
                setFeedback("");
                setPending({ id, action });
              }}
              onCancelAction={() => {
                setActionError("");
                setPending(null);
              }}
              onSubmitAction={handleSubmitAction}
              onReissue={handleReissue}
              recovery={recovery?.id === account.id ? recovery : null}
              onCloseRecovery={() => setRecovery(null)}
            />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
