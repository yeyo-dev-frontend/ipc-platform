// Correos de consultas: aviso al equipo (Administración y Admisión) y seguimiento a quien consulta.
// Al archivar no se escribe: el archivado es automático y la persona ya recibió el cierre.
import { compose, INSTITUTE } from "../../infrastructure/mail/template.js";
import { CAREER_LABELS, SHIFT_LABELS } from "./inquiryCsv.js";

const career = (inquiry) => CAREER_LABELS[inquiry.career] ?? inquiry.career;
const shift = (inquiry) => SHIFT_LABELS[inquiry.shift] ?? inquiry.shift;
const PUBLIC_HEADER = "Admisión";
const NO_REPLY =
  "Este correo se envía automáticamente; para escribirnos usa los canales del sitio web.";

// Sin teléfono, correo ni mensaje: los datos personales se consultan en el panel.
export function newInquiryTeamEmail({ inquiry, recipients, origin }) {
  return compose({
    template: "inquiry.team_new",
    to: recipients,
    subject: `Nueva consulta: ${career(inquiry)} · ${inquiry.name}`,
    greeting: "Hola, equipo:",
    lines: [
      `Llegó una consulta nueva desde el sitio web de ${inquiry.name}.`,
      `Carrera: ${career(inquiry)} · Turno: ${shift(inquiry)}.`,
      "Tómala desde la bandeja de Admisión para responderle.",
    ],
    action: { label: "Abrir la bandeja", url: `${origin}/admin/admision/consultas` },
    closing: ["Recibes este aviso por tener una cuenta de Administración o Admisión."],
  });
}

export function inquiryReceivedEmail({ inquiry }) {
  return compose({
    template: "inquiry.received",
    header: PUBLIC_HEADER,
    to: inquiry.email,
    subject: `Recibimos tu consulta · ${INSTITUTE}`,
    greeting: `Hola, ${inquiry.name}:`,
    lines: [
      `Gracias por escribirnos. Recibimos tu consulta sobre ${career(inquiry)} (turno ${shift(inquiry).toLowerCase()}).`,
      "Nuestro equipo de Admisión te responderá pronto por correo, teléfono o WhatsApp.",
    ],
    closing: ["Si no enviaste ninguna consulta, ignora este mensaje.", NO_REPLY],
  });
}

export function inquiryInProgressEmail({ inquiry }) {
  return compose({
    template: "inquiry.in_progress",
    header: PUBLIC_HEADER,
    to: inquiry.email,
    subject: `Tu consulta está en seguimiento · ${INSTITUTE}`,
    greeting: `Hola, ${inquiry.name}:`,
    lines: [
      `Una persona de Admisión ya está atendiendo tu consulta sobre ${career(inquiry)}.`,
      "Te contactaremos por correo, teléfono o WhatsApp con la información que necesitas.",
    ],
    closing: [NO_REPLY],
  });
}

export function inquiryResolvedEmail({ inquiry }) {
  return compose({
    template: "inquiry.resolved",
    header: PUBLIC_HEADER,
    to: inquiry.email,
    subject: `Gracias por contactarnos · ${INSTITUTE}`,
    greeting: `Hola, ${inquiry.name}:`,
    lines: [
      "Damos por atendida tu consulta. Gracias por tu interés en el instituto.",
      "Si te queda alguna duda o quieres retomar la conversación, escríbenos de nuevo desde el sitio web.",
    ],
    closing: [NO_REPLY],
  });
}
