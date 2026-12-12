import {
  inquiryInProgressEmail,
  inquiryReceivedEmail,
  inquiryResolvedEmail,
  newInquiryTeamEmail,
} from "./inquiryEmails.js";

const disabledMailer = { send: async () => false };

// Envía los correos de consultas. Nunca lanza: un fallo de correo no debe romper la bandeja
// ni el formulario público (mailer.send ya devuelve false y deja el registro mail.failed).
export function createInquiryNotifier({ db, mailer = disabledMailer, origin }) {
  async function teamRecipients() {
    const team = await db.admin.findMany({
      where: { isActive: true, role: { in: ["admin", "admissions"] } },
      select: { email: true },
      orderBy: { email: "asc" },
    });
    return team.map((member) => member.email);
  }
  return {
    async created(inquiry) {
      try {
        const recipients = await teamRecipients();
        await Promise.all([
          mailer.send(inquiryReceivedEmail({ inquiry })),
          recipients.length
            ? mailer.send(newInquiryTeamEmail({ inquiry, recipients, origin }))
            : false,
        ]);
      } catch {
        // La consulta ya quedó guardada; el equipo la verá igual en la bandeja.
      }
    },
    // Solo el primer paso a «en seguimiento» y el paso a «resuelta» escriben a la persona;
    // reabrir o archivar no envía nada para no llenar su bandeja.
    async statusChanged(inquiry, previousStatus) {
      if (!inquiry || previousStatus === inquiry.status) return;
      if (previousStatus === "new" && inquiry.status === "in_progress") {
        await mailer.send(inquiryInProgressEmail({ inquiry }));
      } else if (inquiry.status === "resolved") {
        await mailer.send(inquiryResolvedEmail({ inquiry }));
      }
    },
  };
}
