import { WORKSPACE_AREAS } from "../../data/workspaceAreas";
import { groupAreasForRole } from "../../helpers/workspaceNavigation";
import { Paragraph } from "../atoms/paragraph";
import { Title } from "../atoms/titles";
import { AreaCard } from "../molecules/areaCard";
import { PendingStrip } from "./pendingStrip";

export function WorkspaceDashboard({ admin }) {
  const { groups, showGroupHeadings } = groupAreasForRole(
    WORKSPACE_AREAS,
    admin.role,
  );
  const isAdmin = admin.role === "admin";

  return (
    <>
      <PendingStrip />
      <section aria-labelledby="areas-heading" className="mt-10 border-t border-line/75 pt-8 md:mt-12">
        <div className="mb-6">
          <Title level="h2" id="areas-heading" text="Áreas de trabajo" />
          <Paragraph
            size="sm"
            text={
              isAdmin
                ? "Organizadas por responsabilidad: dirección del sitio, supervisión de áreas operativas y control de seguridad."
                : "Selecciona un módulo según las funciones asignadas a tu cuenta."
            }
            className="mt-1"
          />
        </div>

        <div className="space-y-8">
          {groups.map((group) => (
            <div key={group.id} className="space-y-3.5">
              {showGroupHeadings && (
                <div className="border-b border-line/60 pb-2">
                  <Title level="h3" text={group.title} />
                  <Paragraph size="sm" text={group.description} className="mt-0.5" />
                </div>
              )}

              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-4">
                {group.areas.map(
                  ({
                    slug,
                    path,
                    Icon,
                    title,
                    description,
                    pending,
                    scopeLabel,
                    scopeVariant,
                    shortcut,
                  }) => (
                    <AreaCard
                      key={slug}
                      path={path}
                      Icon={Icon}
                      title={title}
                      description={description}
                      pending={pending}
                      scopeLabel={isAdmin ? scopeLabel : undefined}
                      scopeVariant={scopeVariant}
                      shortcut={pending ? undefined : shortcut}
                    />
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

    </>
  );
}
