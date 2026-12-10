// Editor de cada bloque de contenido, por clave del catálogo.
import { ActivitiesBlockEditor } from "./activitiesBlockEditor";
import { AgreementsBlockEditor } from "./agreementsBlockEditor";
import { AlumniStatsBlockEditor } from "./alumniStatsBlockEditor";
import { ContactBlockEditor } from "./contactBlockEditor";
import { FeesBlockEditor } from "./feesBlockEditor";
import { GraduatesBlockEditor } from "./graduatesBlockEditor";
import { HeroBlockEditor } from "./heroBlockEditor";
import { IdentityBlockEditor } from "./identityBlockEditor";
import { InfrastructureBlockEditor } from "./infrastructureBlockEditor";
import { PrivacyBlockEditor } from "./privacyBlockEditor";
import { ProcessBlockEditor } from "./processBlockEditor";
import { StatsBlockEditor } from "./statsBlockEditor";
import { TeamBlockEditor } from "./teamBlockEditor";
import { TimelineBlockEditor } from "./timelineBlockEditor";
import { WellbeingBlockEditor } from "./wellbeingBlockEditor";

export const CONTENT_EDITORS = {
  "site.contact": ContactBlockEditor,
  "admissions.fees": FeesBlockEditor,
  "home.stats": StatsBlockEditor,
  "admissions.process": ProcessBlockEditor,
  "about.identity": IdentityBlockEditor,
  "home.agreements": AgreementsBlockEditor,
  "about.timeline": TimelineBlockEditor,
  "about.team": TeamBlockEditor,
  "alumni.stats": AlumniStatsBlockEditor,
  "alumni.graduates": GraduatesBlockEditor,
  "studentLife.wellbeing": WellbeingBlockEditor,
  "privacy.policy": PrivacyBlockEditor,
  "home.hero": HeroBlockEditor,
  "studentLife.activities": ActivitiesBlockEditor,
  "studentLife.infrastructure": InfrastructureBlockEditor,
};
