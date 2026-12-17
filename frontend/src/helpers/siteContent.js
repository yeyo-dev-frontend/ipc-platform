export const DEFAULT_SITE_CONTACT = {
  address: "Jr. Dos de Mayo 1390, Celendín - Cajamarca",
  mapsUrl: "https://maps.app.goo.gl/nRQtEvBvmhKf3xLS6",
  headerSchedule: "Lunes - Viernes 8:30 AM - 10:30 PM",
  scheduleDays: "Lunes a Viernes",
  scheduleHours: "8:30 a. m. – 10:30 p. m.",
  shiftsLabel: "Mañana, Tarde y Noche",
  phone: "946 795 283",
  whatsappNumber: "51946795283",
  email: "",
  q10Url:
    "https://site2.q10.com/login?ReturnUrl=%2F&aplentId=14592cc7-5820-4c56-a61c-35fdc90579ed",
  facebookUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
};

export const DEFAULT_ADMISSIONS_FEES = {
  sectionTitle: "Inversión en tu formación",
  homeCardTitle: "Nuestros Servicios",
  currency: "S/",
  items: [
    { label: "Inscripción", amount: 100 },
    { label: "Matrícula", amount: 100 },
    { label: "Mensualidad", amount: 200 },
  ],
  footnote: "",
};

export const DEFAULT_HOME_STATS = {
  items: [
    { value: 500, prefix: "+", suffix: "", description: "Estudiantes" },
    { value: 4, prefix: "", suffix: "", description: "Carreras Profesionales" },
    { value: 19, prefix: "+", suffix: "", description: "Años formando profesionales" },
  ],
};

export const DEFAULT_ADMISSIONS_PROCESS = {
  requirements: [
    "Ficha de inscripción.",
    "Fotocopia de DNI.",
    "Constancia de pago de los derechos de admisión.",
    "Certificado de estudios de la institución de procedencia (original).",
  ],
  steps: [
    {
      title: "Completa tu inscripción",
      description: "Reúne tus documentos y completa la ficha de inscripción.",
    },
    {
      title: "Realiza el pago",
      description: "Conserva la constancia de pago de los derechos de admisión.",
    },
    {
      title: "Rinde el examen",
      description: "Prepárate y participa en el examen de admisión.",
    },
    {
      title: "Obtén tu resultado",
      description: "Consulta el resultado de tu evaluación.",
    },
  ],
  modality: "Presencial",
  modalityDescription:
    "Todas nuestras carreras se desarrollan de manera presencial.",
  shifts: ["Mañana", "Tarde", "Noche"],
};

export const DEFAULT_ABOUT_IDENTITY = {
  missionTitle: "Misión",
  missionText:
    "Formar profesionales técnicos competentes, éticos e innovadores mediante una educación práctica de calidad y adaptada a las exigencias del mercado laboral, impulsando el desarrollo socioeconómico de la región a través de la tecnología, la sostenibilidad y el emprendimiento.",
  visionTitle: "Visión",
  visionText:
    "Ser reconocida como una institución superior técnica líder en excelencia académica e innovación tecnológica, referente por la alta empleabilidad de sus egresados, la calidad de sus alianzas estratégicas con el sector productivo y su contribución al desarrollo sostenible del país.",
  valuesIntro:
    "Nuestra institución tiene el propósito de constituir una comunidad educativa basada en valores, tales como:",
  values: [
    {
      title: "Respeto",
      text: "Valoramos a cada persona, sus ideas y su diversidad.",
    },
    {
      title: "Responsabilidad",
      text: "Cumplimos nuestros compromisos y respondemos por lo que hacemos.",
    },
    {
      title: "Integridad",
      text: "Actuamos con honestidad y transparencia en todo momento.",
    },
    {
      title: "Excelencia",
      text: "Buscamos la mejora continua en cada proceso académico.",
    },
    {
      title: "Innovación",
      text: "Incorporamos nuevas ideas y tecnología para enseñar mejor.",
    },
    {
      title: "Solidaridad",
      text: "Apoyamos a nuestra comunidad y a quienes más lo necesitan.",
    },
  ],
};

export const DEFAULT_HOME_AGREEMENTS = {
  items: [
    {
      title: "UPN",
      description: "Universidad Privada del Norte — formación profesional de calidad.",
      iconKey: "buildings",
    },
    {
      title: "Coronel Cortegana",
      description: "Institución educativa con historia y compromiso académico.",
      iconKey: "student",
    },
    {
      title: "Pedro Paula",
      description: "Centro educativo enfocado en el desarrollo integral del estudiante.",
      iconKey: "teacher",
    },
    {
      title: "AMM",
      description: "Asociación comprometida con la excelencia y la innovación educativa.",
      iconKey: "users",
    },
    {
      title: "IDAT",
      description: "Instituto de diseño y tecnología con enfoque aplicado y práctico.",
      iconKey: "monitor",
    },
    {
      title: "Cibertec",
      description: "Instituto tecnológico líder en carreras técnicas y digitales.",
      iconKey: "laptop",
    },
  ],
};

export function resolveSiteContact(published) {
  if (!published || typeof published !== "object") return DEFAULT_SITE_CONTACT;
  return { ...DEFAULT_SITE_CONTACT, ...published };
}

export function buildWhatsAppHref(number) {
  const digits = String(number ?? "").replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : "";
}

// Enlace tel: del teléfono del panel. Un número peruano de 9 dígitos recibe el +51;
// si ya trae prefijo (51… o +…), se respeta.
export function buildPhoneHref(phone) {
  const raw = String(phone ?? "").trim();
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (raw.startsWith("+")) return `tel:+${digits}`;
  return digits.length === 9 ? `tel:+51${digits}` : `tel:+${digits}`;
}

export function resolveAdmissionsFees(published) {
  const source =
    published && Array.isArray(published.items) && published.items.length > 0
      ? { ...DEFAULT_ADMISSIONS_FEES, ...published }
      : DEFAULT_ADMISSIONS_FEES;
  return {
    sectionTitle: source.sectionTitle,
    homeCardTitle: source.homeCardTitle,
    currency: source.currency || "S/",
    footnote: source.footnote || "",
    items: source.items.map((item) => ({
      text: item.label,
      value: item.amount,
    })),
  };
}

const STAT_POSITIONS = ["top", "middle", "bottom"];

export function resolveHomeStats(published, icons) {
  const rawItems =
    published && Array.isArray(published.items) && published.items.length === 3
      ? published.items
      : DEFAULT_HOME_STATS.items;

  return rawItems.map((item, index) => ({
    id: index + 1,
    value: Number(item.value) || 0,
    prefix: item.prefix ?? "",
    suffix: item.suffix ?? "",
    description: item.description,
    position: STAT_POSITIONS[index],
    icon: icons[index],
  }));
}

export function resolveAdmissionsProcess(published) {
  const source =
    published &&
    Array.isArray(published.requirements) &&
    Array.isArray(published.steps)
      ? { ...DEFAULT_ADMISSIONS_PROCESS, ...published }
      : DEFAULT_ADMISSIONS_PROCESS;
  return {
    requirements: source.requirements,
    steps: source.steps,
    study: {
      modality: source.modality,
      description: source.modalityDescription,
      shifts: Array.isArray(source.shifts) && source.shifts.length
        ? source.shifts
        : DEFAULT_ADMISSIONS_PROCESS.shifts,
    },
  };
}

export function resolveAboutIdentity(published, valueIcons) {
  const source =
    published && Array.isArray(published.values) && published.values.length > 0
      ? { ...DEFAULT_ABOUT_IDENTITY, ...published }
      : DEFAULT_ABOUT_IDENTITY;
  return {
    missionVision: [
      { title: source.missionTitle, description: source.missionText },
      { title: source.visionTitle, description: source.visionText },
    ],
    valuesIntro: source.valuesIntro,
    values: source.values.map((item, index) => ({
      title: item.title,
      text: item.text,
      icon: valueIcons[index % valueIcons.length],
    })),
  };
}

export function resolveHomeAgreements(published, iconMap, fallbackIcon) {
  const rawItems =
    published && Array.isArray(published.items) && published.items.length > 0
      ? published.items
      : DEFAULT_HOME_AGREEMENTS.items;
  return rawItems.map((item) => ({
    title: item.title,
    desc: item.description,
    icon: iconMap[item.iconKey] ?? fallbackIcon,
  }));
}
