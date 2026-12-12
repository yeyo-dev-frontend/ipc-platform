export const DEFAULT_ABOUT_TIMELINE = {
  intro:
    "Desde sus inicios, el Instituto Privado Celendín se ha caracterizado por su compromiso con la formación integral de sus estudiantes y con las necesidades educativas y laborales de la región.",
  milestones: [
    {
      title: "Cuándo se fundó",
      text: "Nacimos para brindar educación de calidad y formar profesionales capacitados para la región.",
      iconKey: "landmark",
    },
    {
      title: "Cómo ha crecido",
      text: "Sumamos nuevas carreras, mejoramos nuestra infraestructura y nos adaptamos a la tecnología.",
      iconKey: "growth",
    },
    {
      title: "Hoy",
      text: "Formamos profesionales con visión de futuro, comprometidos con el progreso de la sociedad.",
      iconKey: "graduation",
    },
    {
      title: "Hacia el futuro",
      text: "Seguimos creciendo e innovando para responder a los desafíos del mundo actual.",
      iconKey: "rocket",
    },
  ],
};

export const DEFAULT_ABOUT_TEAM_INTRO =
  "Docentes profesionales y apasionados, comprometidos con guiar e inspirar a cada estudiante hacia su máximo potencial.";

export const DEFAULT_ALUMNI_STATS = {
  items: [
    { number: "12,500+", label: "Egresados Titulados", iconKey: "graduation" },
    { number: "96%", label: "Empleabilidad Inmediata", iconKey: "percentage" },
    { number: "19", label: "Años Formando Profesionales", iconKey: "calendar" },
    {
      number: "150+",
      label: "Empresas que Contratan Nuestros Egresados",
      iconKey: "briefcase",
    },
  ],
};

export const DEFAULT_ALUMNI_GRADUATES_INTRO =
  "Conoce a quienes hoy destacan en el mundo laboral gracias a la formación que recibieron con nosotros.";

export const DEFAULT_STUDENT_LIFE_WELLBEING = {
  title: "ACOMPAÑAMOS TU FORMACIÓN",
  intro:
    "Sabemos que una buena experiencia educativa también depende del bienestar y la convivencia. Por ello, buscamos generar un entorno donde nuestros estudiantes puedan desarrollarse de manera integral durante su etapa de formación.",
  items: [
    {
      title: "Acompañamiento",
      description:
        "Brindamos orientación y acompañamiento para ayudar a nuestros estudiantes durante las diferentes etapas de su formación.",
      iconKey: "heart",
    },
    {
      title: "Orientación al estudiante",
      description:
        "Facilitamos información y orientación sobre los procesos y servicios disponibles dentro de la institución.",
      iconKey: "compass",
    },
    {
      title: "Integración",
      description:
        "Promovemos espacios de convivencia que permiten fortalecer las relaciones entre estudiantes y crear una comunidad educativa cercana.",
      iconKey: "users",
    },
    {
      title: "Desarrollo personal",
      description:
        "Impulsamos experiencias que contribuyen al desarrollo de habilidades personales, sociales y profesionales.",
      iconKey: "trending",
    },
    {
      title: "Convivencia",
      description:
        "Fomentamos el respeto, la responsabilidad y la colaboración como parte de nuestra comunidad educativa.",
      iconKey: "smile",
    },
  ],
};

export const DEFAULT_PRIVACY_POLICY = {
  title: "Política de privacidad",
  noticeTitle: "Borrador para revisión institucional",
  noticeBody:
    "Esta propuesta aún no es una política definitiva. El correo de privacidad está pendiente de habilitación y confirmación. No utilices esta versión como autorización para recoger datos.",
  sections: [
    {
      title: "Quién está a cargo",
      text: "Instituto Privado Celendín. Responsable designada para esta propuesta: Deiny Emily Cabos Cabanillas. Antes de aprobar la política deben confirmarse la razón social del titular del banco de datos, su domicilio y el canal de atención de privacidad.",
    },
    {
      title: "Qué información solicitamos",
      text: "El formulario solicita nombre completo, correo electrónico, teléfono, dirección, carrera de interés, turno y el mensaje de consulta. La dirección permite conocer si la persona se encuentra en Celendín o en otra localidad para orientarla sobre facilidades disponibles. No es necesario incluir datos sensibles en el mensaje.",
    },
    {
      title: "Para qué se utilizarán los datos",
      text: "La finalidad prevista es atender la solicitud de información y contactar a la persona por teléfono acerca del examen y el proceso de admisión. Si no contesta, se podrá responder por correo electrónico. La ubicación se utilizará para evaluar alternativas de atención, como orientar sobre una inscripción virtual cuando esté disponible; no implica que esa modalidad esté garantizada.",
    },
    {
      title: "Correos que te enviaremos",
      text: "Si envías una consulta, recibirás en el correo que indiques un aviso de que la recibimos, otro cuando una persona de Admisión empiece a atenderla y otro cuando la demos por atendida. Son mensajes automáticos sobre tu consulta, no publicidad. Para enviarlos usamos Brevo, un proveedor externo de correo, que recibe solo tu nombre, tu correo y el texto del mensaje. Si no deseas recibirlos, indícalo en tu consulta o por el canal de privacidad.",
    },
    {
      title: "Dónde se guardarán",
      text: "Según lo previsto por la institución, la información se almacenará en su base de datos. Queda pendiente confirmar el nombre y registro del banco de datos, el plazo de conservación, las personas autorizadas para acceder, los proveedores que intervengan y si existen transferencias nacionales o internacionales. Esta propuesta no acredita que esas medidas estén implementadas.",
    },
    {
      title: "Tus derechos y el contacto contigo",
      text: "Puedes solicitar el acceso, la rectificación, la cancelación u oposición al tratamiento de tus datos, según corresponda, y revocar el consentimiento otorgado. El instituto debe habilitar y confirmar el canal para estas solicitudes. Antes de activar el formulario se deberá definir el consentimiento aplicable y su registro; las comunicaciones publicitarias futuras no deben darse por autorizadas por el simple envío de una consulta.",
    },
  ],
};

export function resolveAboutTimeline(published, iconMap, fallbackIcon) {
  const source =
    published && Array.isArray(published.milestones) && published.milestones.length > 0
      ? { ...DEFAULT_ABOUT_TIMELINE, ...published }
      : DEFAULT_ABOUT_TIMELINE;
  return {
    intro: source.intro,
    milestones: source.milestones.map((item, index) => ({
      number: String(index + 1).padStart(2, "0"),
      title: item.title,
      text: item.text,
      icon: iconMap[item.iconKey] ?? fallbackIcon,
    })),
  };
}

export function resolveAboutTeam(published, fallbackMembers) {
  if (!published || !Array.isArray(published.members) || !published.members.length) {
    return { intro: DEFAULT_ABOUT_TEAM_INTRO, members: fallbackMembers };
  }
  return {
    intro: published.intro || DEFAULT_ABOUT_TEAM_INTRO,
    members: published.members.map((member, index) => ({
      id: index + 1,
      name: member.name,
      profession: member.profession,
      position: member.position,
      description: member.description,
      photo: member.photoUrl || "",
      photoCrop: member.imageCrop,
      subjects: Array.isArray(member.subjects) ? member.subjects : [],
    })),
  };
}

export function resolveAlumniStats(published, iconMap, fallbackIcon) {
  const raw =
    published && Array.isArray(published.items) && published.items.length > 0
      ? published.items
      : DEFAULT_ALUMNI_STATS.items;
  return raw.map((item) => ({
    number: item.number,
    label: item.label,
    icon: iconMap[item.iconKey] ?? fallbackIcon,
  }));
}

export function resolveAlumniGraduates(published, fallbackItems) {
  if (!published || !Array.isArray(published.items) || !published.items.length) {
    return { intro: DEFAULT_ALUMNI_GRADUATES_INTRO, items: fallbackItems };
  }
  return {
    intro: published.intro || DEFAULT_ALUMNI_GRADUATES_INTRO,
    items: published.items.map((item, index) => ({
      id: index + 1,
      name: item.name,
      description: item.description,
      year: item.year,
      photo: item.photoUrl || "",
      photoCrop: item.imageCrop,
    })),
  };
}

export function resolveStudentLifeWellbeing(published, iconMap, fallbackIcon) {
  const source =
    published && Array.isArray(published.items) && published.items.length > 0
      ? { ...DEFAULT_STUDENT_LIFE_WELLBEING, ...published }
      : DEFAULT_STUDENT_LIFE_WELLBEING;
  return {
    title: source.title,
    intro: source.intro,
    items: source.items.map((item, index) => ({
      id: index + 1,
      title: item.title,
      description: item.description,
      icon: iconMap[item.iconKey] ?? fallbackIcon,
    })),
  };
}

export function resolvePrivacyPolicy(published) {
  const source =
    published && Array.isArray(published.sections) && published.sections.length > 0
      ? { ...DEFAULT_PRIVACY_POLICY, ...published }
      : DEFAULT_PRIVACY_POLICY;
  return {
    title: source.title,
    noticeTitle: source.noticeTitle ?? "",
    noticeBody: source.noticeBody ?? "",
    sections: source.sections.map((section, index) => ({
      id: `section-${index + 1}`,
      title: section.title,
      text: section.text,
    })),
  };
}
