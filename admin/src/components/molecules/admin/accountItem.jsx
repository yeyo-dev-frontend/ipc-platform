import { useState } from "react";
import { surfaceClass } from "../../../helpers/surface";
import { ROLE_LABELS } from "../../../data/workspaceAreas";
import { accountStatus } from "../../../helpers/accountActions";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import {
  FiKey,
  FiRefreshCw,
  FiRotateCcw,
  FiUserCheck,
  FiUserX,
} from "react-icons/fi";
import { Code } from "../../atoms/code";
import { ActionMenu } from "../actionMenu";
import { ReauthFields } from "../auth/reauthFields";
import { CheckboxField } from "../checkboxField";
import { SelectField } from "../selectField";
import { StatusBanner } from "../statusBanner";

// Administration is a single fixed account: the panel only moves staff between
// non-admin roles and never promotes anyone to admin.
const STAFF_ROLES = ["admissions", "events"];

const STATUS = {
  active: { label: "Activa", variant: "success" },
  pending: { label: "Pendiente de activación", variant: "warning" },
  deactivated: { label: "Desactivada", variant: "light" },
};

const ACTIONS = {
  deactivate: {
    region: "Confirmar desactivación",
    submit: "Confirmar baja",
    busy: "Desactivando…",
    note: "Se revocarán de inmediato sus sesiones activas.",
  },
  role: {
    region: "Cambiar rol",
    submit: "Cambiar rol",
    busy: "Cambiando rol…",
    note: "Sus sesiones abiertas se cerrarán para aplicar el nuevo rol.",
  },
  recovery: {
    region: "Ayudar a recuperar el acceso",
    submit: "Enviar enlace de recuperación",
    busy: "Enviando…",
    note: "Le enviaremos a su correo un enlace de un solo uso (15 minutos) para que elija una contraseña nueva. Si no le llega, verás un código de respaldo para entregarlo por un canal privado.",
  },
  reactivate: {
    region: "Reactivar cuenta",
    submit: "Reactivar y enviar enlace",
    busy: "Reactivando…",
    note: "Le enviaremos a su correo un enlace de activación nuevo (24 h). Elegirá una contraseña nueva y volverá a configurar su autenticador.",
  },
};

export function AccountItem({
  account,
  isSelf,
  isProtectedLastAdmin,
  action,
  submitting,
  error,
  onStartAction,
  onCancelAction,
  onSubmitAction,
  onReissue,
  recovery,
  onCloseRecovery,
}) {
  const status = accountStatus(account);
  const { label: statusLabel, variant: statusVariant } = STATUS[status];
  const current = action ? ACTIONS[action] : null;
  const canManage = !isSelf && !action;
  const isAdminAccount = account.role === "admin";
  const roleOptions = STAFF_ROLES.filter((value) => value !== account.role).map(
    (value) => ({ value, text: ROLE_LABELS[value] }),
  );

  function submit(event) {
    event.preventDefault();
    if (submitting) return;
    onSubmitAction(account, action, new FormData(event.currentTarget));
  }

  return (
    <li className={surfaceClass({ padding: "none", className: "flex flex-col gap-3 p-4 sm:px-5" })}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 wrap-anywhere">
          <Paragraph
            as="strong"
            size="sm"
            variant="ink"
            weight="bold"
            text={account.name}
          />
          <Paragraph size="small">
            {account.email} · {ROLE_LABELS[account.role]}
          </Paragraph>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant={statusVariant} text={statusLabel} />
          {isSelf && <Badge variant="institutional" text="Tu cuenta" />}
          {status === "active" && isProtectedLastAdmin && (
            <Badge variant="institutional" text="Último admin activo" />
          )}

          {canManage && (
            <ActionMenu
              label="Acciones"
              disabled={submitting}
              items={[
                status !== "deactivated" &&
                  !isAdminAccount && {
                    id: "role",
                    label: "Cambiar rol",
                    Icon: FiUserCheck,
                    onSelect: () => onStartAction(account.id, "role"),
                  },
                status === "pending" && {
                  id: "reissue",
                  label: "Reenviar enlace de activación",
                  Icon: FiRefreshCw,
                  onSelect: () => onReissue(account),
                },
                status === "active" && {
                  id: "recovery",
                  label: "Ayudar a recuperar el acceso",
                  Icon: FiKey,
                  onSelect: () => onStartAction(account.id, "recovery"),
                },
                status === "active" &&
                  !isProtectedLastAdmin && {
                    id: "deactivate",
                    label: "Desactivar cuenta",
                    Icon: FiUserX,
                    tone: "danger",
                    onSelect: () => onStartAction(account.id, "deactivate"),
                  },
                status === "deactivated" && {
                  id: "reactivate",
                  label: "Reactivar cuenta",
                  Icon: FiRotateCcw,
                  onSelect: () => onStartAction(account.id, "reactivate"),
                },
              ].filter(Boolean)}
            />
          )}
        </div>
      </div>

      {current && (
        <form
          onSubmit={submit}
          aria-busy={submitting}
          aria-label={`${current.region} de ${account.name}`}
          className="grid grid-cols-1 gap-3 rounded-lg border border-orange/40 bg-soft p-3 sm:max-w-md"
        >
          <Paragraph size="small" variant="ink" text={current.note} />
          {action === "role" && (
            <SelectField
              label="Nuevo rol"
              name="role"
              defaultValue={roleOptions[0]?.value}
              options={roleOptions}
              required
              disabled={submitting}
            />
          )}
          {action === "recovery" && (
            <>
              <CheckboxField
                name="resetMfa"
                label="Reemplazar también su autenticador y anular sus códigos anteriores"
                disabled={submitting}
              />
              <CheckboxField
                name="verified"
                required
                label="Verifiqué su identidad con el registro institucional (por ejemplo, por teléfono o en persona)."
                disabled={submitting}
              />
            </>
          )}
          <ReauthFields disabled={submitting} />
          {error && <StatusBanner role="alert" variant="danger" text={error} />}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="submit"
              variant="secondary"
              size="small"
              disabled={submitting}
              data-confirm-action={`${action}:${account.email}`}
              text={submitting ? current.busy : current.submit}
            />
            <Button
              variant="link"
              size="small"
              disabled={submitting}
              onClick={onCancelAction}
              text="Cancelar"
            />
          </div>
        </form>
      )}

      {recovery && (
        <RecoveryResult
          account={account}
          recovery={recovery}
          onClose={onCloseRecovery}
        />
      )}
    </li>
  );
}

// Con el correo enviado, el código queda oculto como respaldo por si no llega.
function RecoveryResult({ account, recovery, onClose }) {
  const [showCode, setShowCode] = useState(!recovery.emailSent);
  return (
    <div className="grid gap-3 rounded-lg border border-success-light/30 bg-success/10 p-3 sm:max-w-md">
      <Paragraph
        size="small"
        variant="ink"
        text={
          recovery.emailSent
            ? `Enviamos el enlace de recuperación a ${account.email}. Vence en 15 minutos.`
            : `No se pudo enviar el correo. Entrega este código a ${account.name} por un canal privado verificado. Vence en 15 minutos.`
        }
      />
      {showCode ? (
        <Code text={recovery.token} />
      ) : (
        <Button
          variant="link"
          size="small"
          text="No le llegó: mostrar código de respaldo"
          onClick={() => setShowCode(true)}
        />
      )}
      <Button
        variant="secondary"
        size="small"
        text={recovery.emailSent && !showCode ? "Listo" : "Ya lo entregué"}
        onClick={onClose}
      />
    </div>
  );
}
