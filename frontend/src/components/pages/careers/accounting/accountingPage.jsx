import contabilidadImage from "@assets/images/careers/accounting/CONTABILIDAD.webp";
import { ModalMessage } from "@/components/modals/modalMessage";
import { useModal } from "@/hooks/modal/useModal";
import { MyTemplate } from "@/components/templates/myTemplate";
import { AccountingHero } from "@/components/organisms/careers/accounting/accountingHero";
import { AccountingOverview } from "@/components/organisms/careers/accounting/accountingOverview";
import { AccountingValueProps } from "@/components/organisms/careers/accounting/accountingValueProps";
import { AccountingCareerFields } from "@/components/organisms/careers/accounting/accountingCareerFields";
import { AccountingLearning } from "@/components/organisms/careers/accounting/accountingLearning";
import { CareerCurriculum } from "@/components/organisms/careers/shared/careerCurriculum";
import { CareerDocuments } from "@/components/organisms/careers/shared/careerDocuments";
import {
  usePublishedCareer,
  usePublishedDocuments,
} from "@/context/siteContent/siteContentContext";

function AccountingPage() {
  const { isOpen, openModal, closeModal } = useModal();
  const publishedDocs = usePublishedDocuments();
  const publishedCareer = usePublishedCareer("accounting");
  const accountingOfficialDocs = [
    publishedDocs["accounting.study_plan"] && {
      id: "accounting-study-plan",
      title: publishedDocs["accounting.study_plan"].title,
      description: publishedDocs["accounting.study_plan"].description,
      image: contabilidadImage,
      tone: "light",
      pdfUrl: publishedDocs["accounting.study_plan"].fileUrl,
      fileName: publishedDocs["accounting.study_plan"].fileName,
    },
    publishedDocs["accounting.curriculum"] && {
      id: "accounting-curriculum",
      title: publishedDocs["accounting.curriculum"].title,
      description: publishedDocs["accounting.curriculum"].description,
      image: contabilidadImage,
      tone: "dark",
      pdfUrl: publishedDocs["accounting.curriculum"].fileUrl,
      fileName: publishedDocs["accounting.curriculum"].fileName,
    },
  ].filter(Boolean);

  return (
    <MyTemplate className="font-poppins">
      <AccountingHero onRequest={openModal} />
      <AccountingOverview />
      <AccountingValueProps />
      <AccountingLearning />
      <CareerCurriculum id="accounting" career={publishedCareer} />
      {accountingOfficialDocs.length > 0 && (
        <CareerDocuments
          documents={accountingOfficialDocs}
          title="Documentos oficiales de Contabilidad"
        />
      )}
      <AccountingCareerFields onRequest={openModal} />
      {isOpen && <ModalMessage toggleModal={closeModal} />}
    </MyTemplate>
  );
}

export { AccountingPage };
