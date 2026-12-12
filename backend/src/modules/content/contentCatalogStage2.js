export const TIMELINE_ICON_KEYS = ["landmark", "growth", "graduation", "rocket"];
export const ALUMNI_STAT_ICON_KEYS = ["graduation", "percentage", "calendar", "briefcase"];
export const WELLBEING_ICON_KEYS = ["heart", "compass", "users", "trending", "smile"];

export const STAGE2_CONTENT_CATALOG = [
  {
    key: "about.timeline",
    section: "about",
    sectionLabel: "Nosotros",
    title: "Historia e hitos del IPC",
    description:
      "Relato introductorio y línea de tiempo institucional mostrados en la sección Nuestro inicio de Nosotros.",
    pages: ["Nosotros"],
    defaultData: {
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
    },
  },
  {
    key: "about.team",
    section: "about",
    sectionLabel: "Nosotros",
    title: "Nuestro equipo y docentes",
    description:
      "Plana directiva y docente con fotografía (subida local, Biblioteca o URL), cargo, descripción y asignaturas.",
    pages: ["Nosotros"],
    defaultData: {
      intro:
        "Docentes profesionales y apasionados, comprometidos con guiar e inspirar a cada estudiante hacia su máximo potencial.",
      members: [
        {
          name: "Rosa Delgado Cabrera",
          profession: "Contadora Pública",
          position: "Directora Académica",
          description: "Más de 15 años formando contadores con enfoque práctico y ético.",
          photoUrl: "",
          subjects: [
            "Contabilidad General",
            "Contabilidad de Costos",
            "Auditoría Financiera",
            "Ética Profesional",
          ],
        },
        {
          name: "Marco Chávez Quispe",
          profession: "Licenciado en Administración",
          position: "Coordinador de Administración",
          description: "Experto en gestión empresarial y emprendimiento regional.",
          photoUrl: "",
          subjects: [
            "Gestión Empresarial",
            "Planeamiento Estratégico",
            "Emprendimiento",
            "Administración de Recursos Humanos",
          ],
        },
        {
          name: "Elena Mendoza Ríos",
          profession: "Ingeniera de Sistemas",
          position: "Coordinadora de Desarrollo de Software",
          description: "Apasionada por la programación y la innovación tecnológica.",
          photoUrl: "",
          subjects: [
            "Lógica de Programación",
            "Desarrollo Web",
            "Ingeniería de Software",
            "Metodologías Ágiles",
          ],
        },
        {
          name: "Patricia Huamán Soto",
          profession: "Licenciada en Educación, Idioma Inglés",
          position: "Coordinadora de Idiomas",
          description: "Certificada en enseñanza del inglés con metodologías comunicativas.",
          photoUrl: "",
          subjects: ["Inglés Básico", "Inglés Intermedio", "Inglés Técnico", "Conversación"],
        },
      ],
    },
  },
  {
    key: "alumni.stats",
    section: "alumni",
    sectionLabel: "Egresados",
    title: "Indicadores de egresados",
    description:
      "Cifras destacadas de titulación, empleabilidad y empresas aliadas mostradas en la página Egresados.",
    pages: ["Egresados"],
    defaultData: {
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
    },
  },
  {
    key: "alumni.graduates",
    section: "alumni",
    sectionLabel: "Egresados",
    title: "Egresados destacados",
    description:
      "Perfiles y testimonios de egresados con promoción y fotografía gestionable desde el equipo o la Biblioteca.",
    pages: ["Egresados"],
    defaultData: {
      intro:
        "Conoce a quienes hoy destacan en el mundo laboral gracias a la formación que recibieron con nosotros.",
      items: [
        {
          name: "Ana Torres",
          description: "Contadora senior en estudio contable regional",
          year: "2022",
          photoUrl: "",
        },
        {
          name: "Carlos Ruiz",
          description: "Administrador en Grupo Comercial del Norte",
          year: "2021",
          photoUrl: "",
        },
        {
          name: "Lucía Vargas",
          description: "Desarrolladora de software en Tecnova SAC",
          year: "2023",
          photoUrl: "",
        },
        {
          name: "Diego Flores",
          description: "Traductor certificado, trabajo independiente",
          year: "2020",
          photoUrl: "",
        },
      ],
    },
  },
  {
    key: "studentLife.wellbeing",
    section: "studentLife",
    sectionLabel: "Vida estudiantil",
    title: "Bienestar y acompañamiento",
    description:
      "Encabezado y pilares de acompañamiento, orientación y convivencia en la página Vida estudiantil.",
    pages: ["Vida estudiantil"],
    defaultData: {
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
    },
  },
  {
    key: "privacy.policy",
    section: "general",
    sectionLabel: "Sitio y contacto",
    title: "Política de privacidad",
    description:
      "Aviso institucional y secciones legales mostradas en la ruta /privacy (editable al aprobarse la política definitiva).",
    pages: ["Privacidad"],
    defaultData: {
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
    },
  },
];
