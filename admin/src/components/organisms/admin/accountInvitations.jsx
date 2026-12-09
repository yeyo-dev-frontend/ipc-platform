import { useState } from "react";
import { FiUserPlus } from "react-icons/fi";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { InvitationResult } from "../../molecules/admin/invitationResult";
import { AccountList } from "./accountList";
import { RegisterAdminForm } from "./registerAdminForm";

export function AccountInvitations() {
  const [invitation, setInvitation] = useState(null);
  const [inviting, setInviting] = useState(false);

  return (
    <section aria-label="Cuentas y accesos" className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Paragraph
          size="sm"
          className="max-w-2xl"
          text="Invita al personal de Admisión o Eventos. Para reenviar una activación, ayudar a recuperar el acceso, cambiar el rol o dar de baja, usa «Acciones» en cada persona."
        />
        <Button
          variant={inviting ? "secondary" : "primary"}
          aria-expanded={inviting}
          onClick={() => setInviting((value) => !value)}
        >
          <FiUserPlus aria-hidden="true" />
          {inviting ? "Cerrar invitación" : "Invitar persona"}
        </Button>
      </div>

      {inviting && (
        <RegisterAdminForm
          onCancel={() => setInviting(false)}
          onIssued={(result) => {
            setInvitation(result);
            setInviting(false);
          }}
        />
      )}

      {invitation && (
        <InvitationResult
          key={invitation.activationToken}
          invitation={invitation}
        />
      )}

      <AccountList revision={invitation} onIssued={setInvitation} />
    </section>
  );
}
