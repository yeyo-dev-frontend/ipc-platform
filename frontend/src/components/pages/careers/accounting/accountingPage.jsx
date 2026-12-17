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
import { accountingDocuments } from "@/data/careers/accounting/documents";
import {
  usePublishedCareer,
  usePublishedDocuments,
} from "@/context/siteContent/siteContentContext";
import { applyPublishedDocuments } from "@/helpers/siteContentStage3";

function AccountingPage() {
  const { isOpen, openModal, closeModal } = useModal();
  const publishedDocs = usePublishedDocuments();
  const publishedCareer = usePublishedCareer("accounting");
  const documents = applyPublishedDocuments(
    accountingDocuments,
    ["accounting.study_plan", "accounting.curriculum"],
    publishedDocs,
  );

  return (
    <MyTemplate className="font-poppins">
      <AccountingHero onRequest={openModal} />
      <AccountingOverview />
      <AccountingValueProps />
      <AccountingLearning />
      <CareerCurriculum id="accounting" career={publishedCareer} />
      <AccountingCareerFields onRequest={openModal} />
      <CareerDocuments
        documents={documents}
        title="Conoce tu formación en Contabilidad"
      />
      {isOpen && <ModalMessage toggleModal={closeModal} />}
    </MyTemplate>
  );
}

export { AccountingPage };
