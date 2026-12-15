import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPhoneHref,
  buildWhatsAppHref,
  resolveAboutIdentity,
  resolveAdmissionsFees,
  resolveAdmissionsProcess,
  resolveHomeAgreements,
  resolveHomeStats,
  resolveSiteContact,
} from "../src/helpers/siteContent.js";
import {
  resolveAboutTeam,
  resolveAboutTimeline,
  resolveAlumniGraduates,
  resolveAlumniStats,
  resolvePrivacyPolicy,
  resolveStudentLifeWellbeing,
} from "../src/helpers/siteContentStage2.js";
import {
  applyPublishedDocuments,
  applyPublishedTitulation,
  buildAccountingCurriculumYears,
  buildCurriculumYears,
  careerFacts,
  careerSlugFromHref,
  mergeCareerCards,
  documentUnavailableMessage,
  mergeCareerBenefits,
  mergeCareerLearning,
  mergeCareerWorkplaces,
} from "../src/helpers/siteContentStage3.js";

test("resolveSiteContact aplica valores publicados y conserva respaldo cuando faltan", () => {
  const fallback = resolveSiteContact(null);
  assert.match(fallback.address, /Celendín/);
  assert.equal(buildWhatsAppHref(fallback.whatsappNumber), "https://wa.me/51946795283");

  const custom = resolveSiteContact({
    address: "Av. Nueva 123",
    whatsappNumber: "+51 987 654 321",
  });
  assert.equal(custom.address, "Av. Nueva 123");
  assert.equal(buildWhatsAppHref(custom.whatsappNumber), "https://wa.me/51987654321");
  assert.equal(buildWhatsAppHref(""), "");
});

test("resolveAdmissionsFees adapta items al formato de PriceSummaryCard y HomeAdmissions", () => {
  const fees = resolveAdmissionsFees({
    sectionTitle: "Inversión 2027",
    homeCardTitle: "Costos vigentes",
    currency: "S/",
    items: [{ label: "Matrícula", amount: 150 }],
    footnote: "Incluye carné.",
  });
  assert.equal(fees.sectionTitle, "Inversión 2027");
  assert.equal(fees.footnote, "Incluye carné.");
  assert.deepEqual(fees.items, [{ text: "Matrícula", value: 150 }]);
});

test("resolveHomeStats, resolveAdmissionsProcess, resolveAboutIdentity y resolveHomeAgreements mapean correctamente", () => {
  const icons = ["i1", "i2", "i3"];
  const stats = resolveHomeStats(
    {
      items: [
        { value: 800, prefix: "+", suffix: "", description: "Alumnos" },
        { value: 4, prefix: "", suffix: "", description: "Carreras" },
        { value: 20, prefix: "+", suffix: " años", description: "Trayectoria" },
      ],
    },
    icons,
  );
  assert.equal(stats.length, 3);
  assert.equal(stats[0].position, "top");
  assert.equal(stats[2].suffix, " años");
  assert.equal(stats[1].icon, "i2");

  const proc = resolveAdmissionsProcess({
    requirements: ["DNI"],
    steps: [{ title: "Paso 1", description: "Inscribirse" }],
    modality: "Presencial",
    modalityDescription: "Clases en campus.",
    shifts: ["Mañana", "Noche"],
  });
  assert.deepEqual(proc.requirements, ["DNI"]);
  assert.deepEqual(proc.study.shifts, ["Mañana", "Noche"]);

  const identity = resolveAboutIdentity(
    {
      missionTitle: "Misión IPC",
      missionText: "Texto de misión actualizado.",
      visionTitle: "Visión IPC",
      visionText: "Texto de visión actualizado.",
      valuesIntro: "Nuestros pilares:",
      values: [
        { title: "Ética", text: "Actuamos con rectitud." },
        { title: "Servicio", text: "Acompañamos a la comunidad." },
        { title: "Calidad", text: "Mejora continua." },
      ],
    },
    ["v1", "v2"],
  );
  assert.equal(identity.missionVision[0].title, "Misión IPC");
  assert.equal(identity.values[2].icon, "v1");

  const agreements = resolveHomeAgreements(
    { items: [{ title: "Aliado X", description: "Convenio vigente", iconKey: "laptop" }] },
    { laptop: "LAPTOP_ICON" },
    "FALLBACK_ICON",
  );
  assert.deepEqual(agreements, [
    { title: "Aliado X", desc: "Convenio vigente", icon: "LAPTOP_ICON" },
  ]);
});

test("resolvers de Etapa 2 mapean historia, equipo, egresados, bienestar y privacidad con respaldo", () => {
  const timeline = resolveAboutTimeline(
    {
      intro: "Nuestra trayectoria regional.",
      milestones: [{ title: "Inicio", text: "Fundación en Celendín.", iconKey: "rocket" }],
    },
    { rocket: "ROCKET" },
    "FALLBACK",
  );
  assert.equal(timeline.milestones[0].number, "01");
  assert.equal(timeline.milestones[0].icon, "ROCKET");

  const teamFallback = resolveAboutTeam(null, [{ id: 9, name: "Base" }]);
  assert.equal(teamFallback.members[0].name, "Base");

  const teamLive = resolveAboutTeam(
    {
      intro: "Equipo actualizado.",
      members: [
        {
          name: "Rosa",
          profession: "Contadora",
          position: "Directora",
          description: "Docente con trayectoria.",
          photoUrl: "/api/v1/media/11111111-1111-1111-1111-111111111111",
          subjects: ["Auditoría"],
        },
      ],
    },
    [],
  );
  assert.equal(
    teamLive.members[0].photo,
    "/api/v1/media/11111111-1111-1111-1111-111111111111",
  );
  assert.deepEqual(teamLive.members[0].subjects, ["Auditoría"]);

  const alumniStats = resolveAlumniStats(
    { items: [{ number: "98%", label: "Empleabilidad", iconKey: "percentage" }] },
    { percentage: "PCT" },
    "DEF",
  );
  assert.deepEqual(alumniStats, [{ number: "98%", label: "Empleabilidad", icon: "PCT" }]);

  const grads = resolveAlumniGraduates(
    {
      intro: "Orgullo IPC.",
      items: [{ name: "Ana", description: "Contadora", year: "2024", photoUrl: "" }],
    },
    [],
  );
  assert.equal(grads.items[0].year, "2024");
  assert.equal(grads.items[0].photo, "");

  const wellbeing = resolveStudentLifeWellbeing(
    null,
    { heart: "HEART" },
    "DEF",
  );
  assert.equal(wellbeing.title, "ACOMPAÑAMOS TU FORMACIÓN");
  assert.equal(wellbeing.items[0].icon, "HEART");

  const privacy = resolvePrivacyPolicy({
    title: "Privacidad Oficial",
    noticeTitle: "",
    noticeBody: "",
    sections: [{ title: "Titular", text: "Instituto Privado Celendín." }],
  });
  assert.equal(privacy.title, "Privacidad Oficial");
  assert.equal(privacy.noticeTitle, "");
  assert.equal(privacy.sections[0].id, "section-1");
});

test("resolvers de Etapa 3 aplican PDFs oficiales y datos publicados de carreras", () => {
  const docs = applyPublishedDocuments(
    [
      { id: "plan", title: "Ref Plan", description: "Ref", pdfUrl: "/old.pdf" },
      { id: "malla", title: "Ref Malla", description: "Ref", pdfUrl: "/old2.pdf" },
    ],
    ["administration.study_plan", "administration.curriculum"],
    {
      "administration.study_plan": {
        title: "Plan Oficial 2027",
        description: "Aprobado por dirección.",
        fileUrl: "/api/v1/documents/administration.study_plan/file",
        fileName: "plan-2027.pdf",
      },
    },
  );
  assert.equal(docs[0].title, "Plan Oficial 2027");
  assert.equal(docs[0].pdfUrl, "/api/v1/documents/administration.study_plan/file");
  // Sin PDF oficial publicado no se ofrece el archivo de referencia.
  assert.equal(docs[1].pdfUrl, null);
  assert.equal(docs[1].title, "Ref Malla");

  const titulation = applyPublishedTitulation(
    [
      { title: "Requisitos", description: "Base", pdfUrl: "/pdfs/taller.pdf" },
      { title: "Procesos", description: "Base", pdfUrl: "/pdfs/taller.pdf" },
      { title: "Cronogramas", description: "Base", pdfUrl: "/pdfs/cronograma.pdf" },
    ],
    {
      "alumni.schedule": {
        title: "Cronograma 2027",
        description: "Fechas oficiales",
        fileUrl: "/api/v1/documents/alumni.schedule/file",
      },
    },
  );
  assert.equal(titulation[2].title, "Cronograma 2027");
  assert.equal(titulation[2].pdfUrl, "/api/v1/documents/alumni.schedule/file");
  assert.equal(titulation[0].pdfUrl, null);
  assert.equal(titulation[1].pdfUrl, null);

  assert.equal(
    documentUnavailableMessage({ title: "Malla curricular", unavailableMessage: "Aún no." }),
    "Aún no.",
  );
  assert.match(documentUnavailableMessage({ title: "Malla curricular" }), /«Malla curricular» aún no está disponible/);

  const learning = mergeCareerLearning(
    [{ title: "Old", image: "IMG_A" }],
    { learningAreas: [{ title: "Finanzas", description: "Análisis" }] },
  );
  assert.equal(learning[0].title, "Finanzas");
  assert.equal(learning[0].image, "IMG_A");

  const workplaces = mergeCareerWorkplaces(
    [{ title: "Old", layout: "enterprise" }],
    { workplaces: ["Gestión pública"] },
  );
  assert.equal(workplaces[0].title, "Gestión pública");
  assert.equal(workplaces[0].layout, "enterprise");

  const benefits = mergeCareerBenefits([], {
    benefits: [{ title: "Práctica", description: "Casos reales" }],
  });
  assert.equal(benefits[0].title, "Práctica");

  const years = buildAccountingCurriculumYears([], {
    curriculumCycles: [
      { title: "CICLO I", courses: ["Contabilidad I"] },
      { title: "CICLO II", courses: ["Costos"] },
      { title: "CICLO III", courses: ["Tributación"] },
    ],
  });
  assert.equal(years.length, 2);
  assert.equal(years[0].cycles.length, 2);
  assert.equal(years[1].cycles[0].items[0], "Tributación");
});

test("A-05: datos publicados de carreras llegan a ficha, malla e Inicio", () => {
  const published = {
    title: "Computación Aplicada",
    duration: "3 años",
    modality: "Semipresencial",
    degreeTitle: "",
    coverImageUrl: "/media/portada.webp",
    curriculumCycles: [
      { title: "PRIMER CICLO", courses: ["Algoritmos"] },
      { title: "SEGUNDO CICLO", courses: ["Redes"] },
      { title: "TERCER CICLO", courses: ["Bases de datos"] },
    ],
  };
  assert.deepEqual(careerFacts(published), [
    { key: "duration", label: "Duración", value: "3 años" },
    { key: "modality", label: "Modalidad", value: "Semipresencial" },
  ]);
  assert.deepEqual(careerFacts(null), []);

  const years = buildCurriculumYears(published);
  assert.equal(years.length, 2);
  assert.equal(years[1].cycles[0].items[0], "Bases de datos");
  assert.deepEqual(buildCurriculumYears({ curriculumCycles: [] }), []);
  assert.deepEqual(buildCurriculumYears(null), []);

  assert.equal(careerSlugFromHref("/career/computer-science"), "computer-science");
  const base = [
    { title: "Computación e Informática", href: "/career/computer-science", img: "cs.webp" },
    { title: "Contabilidad", href: "/career/accounting", img: "acc.webp" },
  ];
  const cards = mergeCareerCards(base, {
    "computer-science": published,
    accounting: { title: "Contabilidad", coverImageUrl: "" },
  });
  assert.equal(cards[0].title, "Computación Aplicada");
  assert.equal(cards[0].img, "/media/portada.webp");
  assert.equal(cards[1].img, "acc.webp");
  assert.deepEqual(mergeCareerCards(base, {}), base);
});

test("hero y galerías usan fotos de Biblioteca, fotos base o el contenido base", async () => {
  const {
    resolveHomeHero,
    resolveStudentLifeActivities,
    resolveStudentLifeInfrastructure,
  } = await import("../src/helpers/siteContentMedia.js");
  const presets = { "hero-campus": "/campus.webp", "space-library": "/lib.webp" };

  const fallback = resolveHomeHero(null, presets);
  assert.equal(fallback.slides.length, 4);
  assert.equal(fallback.slides[0].src, "/campus.webp");
  assert.equal(fallback.slides[1].src, "");

  const hero = resolveHomeHero(
    {
      eyebrow: "Nueva frase",
      title: "Nuevo título",
      slides: [
        {
          imageUrl: "/api/v1/media/abc",
          preset: "hero-campus",
          alt: "Foto",
          imageCrop: { x: 70, y: 40, zoom: 1.2 },
        },
      ],
    },
    presets,
  );
  assert.equal(hero.title, "Nuevo título");
  assert.deepEqual(hero.slides, [
    { src: "/api/v1/media/abc", crop: { x: 70, y: 40, zoom: 1.2 }, alt: "Foto" },
  ]);

  assert.equal(resolveStudentLifeActivities({ items: [] }, presets).items.length, 6);

  const infra = resolveStudentLifeInfrastructure(
    {
      title: "T",
      intro: "I",
      note: "",
      items: [
        { title: "A", category: "Aulas", description: "d", imageUrl: "", preset: "space-library", alt: "" },
        { title: "B", category: "Aulas", description: "d", imageUrl: "", preset: "", alt: "" },
        { title: "C", category: "Patio", description: "d", imageUrl: "", preset: "", alt: "" },
      ],
    },
    presets,
  );
  assert.deepEqual(infra.categories, ["Aulas", "Patio"]);
  assert.equal(infra.spaces[0].image, "/lib.webp");
  assert.equal(infra.spaces[0].alt, "A");
});

test("buildPhoneHref arma el enlace tel: del teléfono del panel", () => {
  assert.equal(buildPhoneHref("946 795 283"), "tel:+51946795283");
  assert.equal(buildPhoneHref("51 946 795 283"), "tel:+51946795283");
  assert.equal(buildPhoneHref("+51 946-795-283"), "tel:+51946795283");
  assert.equal(buildPhoneHref(""), "");
  assert.equal(buildPhoneHref(undefined), "");
});
