import contabilidadImage from "@assets/images/careers/accounting/CONTABILIDAD.webp";
// El PDF oficial llega desde /admin/documentos; sin publicar se muestra unavailableMessage.
const accountingDocuments = [
  {
    id: "accounting-study-plan",
    unavailableMessage:
      "El plan de estudios de Contabilidad aún no está publicado. Vuelve a consultarlo pronto.",
    title: "Plan de estudios",
    description:
      "Documento oficial con competencias, cursos y formación contable, tributaria y financiera.",
    image: contabilidadImage,
    tone: "light",
    pdfUrl: null,
  },
  {
    id: "accounting-curriculum",
    unavailableMessage:
      "La malla curricular de Contabilidad aún no está publicada. Vuelve a consultarla pronto.",
    title: "Malla curricular",
    description:
      "Distribución oficial de los seis ciclos académicos de la carrera de Contabilidad.",
    image: contabilidadImage,
    tone: "dark",
    pdfUrl: null,
  },
];

export { accountingDocuments };
