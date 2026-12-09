import { Fragment } from "react";
import { fieldErrorFor } from "../../../../helpers/contentMeta";
import { Paragraph } from "../../../atoms/paragraph";
import { Title } from "../../../atoms/titles";
import { Field } from "../../field";
import { IMAGE_FRAMES } from "../../../../helpers/imageFrames";
import { InlineImagePicker } from "../../media/inlineImagePicker";
import { TextareaField } from "../../textareaField";
import { useListReveal } from "../../../../hooks/useListReveal";
import { AddItemButton } from "../../addItemButton";
import { useListChanges } from "../../../../hooks/useListChanges";
import { ItemChangeBadge, RemovedItems } from "../itemChanges";
import { itemKey } from "../../../../helpers/itemKeys";
import { RemoveButton } from "../../removeButton";
import { SectionChanges } from "../sectionChanges";

export function TeamBlockEditor({ data, onChange, fieldErrors, disabled }) {
  const membersChanges = useListChanges("members", data.members, onChange);
  const [membersListRef, revealMembers] = useListReveal();
  const updateMember = (index, key, value) => {
    onChange((current) => ({
      ...current,
      members: current.members.map((member, i) =>
        i === index ? { ...member, [key]: value } : member,
      ),
    }));
  };

  const addMember = () => {
    if (data.members.length >= 24) return;
    onChange((current) => ({
      ...current,
      members: [
        ...current.members,
        {
          name: "",
          profession: "",
          position: "",
          description: "",
          photoUrl: "",
          subjects: [],
        },
      ],
    }));
  };

  const removeMember = (index) => {
    if (data.members.length <= 1) return;
    onChange((current) => ({
      ...current,
      members: current.members.filter((_, i) => i !== index),
    }));
  };

  const updateSubjectsText = (index, rawText) => {
    const subjects = rawText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    updateMember(index, "subjects", subjects);
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      <SectionChanges fields={["intro"]} label="Texto de introducción" />
      <TextareaField
        label="Descripción introductoria de Nuestro equipo"
        rows={2}
        value={data.intro}
        onChange={(event) =>
          onChange((current) => ({ ...current, intro: event.target.value }))
        }
        disabled={disabled}
        errorMessage={fieldErrorFor(fieldErrors, "intro")}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text="Plana directiva y docente (1 a 24)" />
            <SectionChanges fields={["members"]} />
          </div>
          <Paragraph
            size="sm"
            text="Puedes subir cada foto desde el equipo (arrastrando o con Ctrl+V), reutilizarla desde Biblioteca o pegar un enlace HTTPS."
          />
        </div>
        <AddItemButton
          label="Añadir integrante"
          count={data.members.length}
          max={24}
          disabled={disabled}
          reveal={revealMembers}
          onAdd={addMember}
        />
      </div>

      <div ref={membersListRef} className="grid grid-cols-1 gap-4">
        {data.members.map((member, index) => (
          <Fragment key={itemKey(member, index)}>
          <RemovedItems changes={membersChanges} at={index} itemLabel="Integrante" full={data.members.length >= 24} disabled={disabled} />
          <section
            {...membersChanges.itemProps(index)}
            className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4"
          >
            <ItemChangeBadge changes={membersChanges} index={index} disabled={disabled} />
            <div className="flex items-center justify-between gap-2">
              <Title
                level="h5"
                text={member.name || `Integrante ${index + 1}`}
              />
              <RemoveButton
                  label={`Quitar integrante ${index + 1}`}
                  disabled={disabled || data.members.length <= 1}
                  onClick={() => removeMember(index)}
                />
            </div>

            <InlineImagePicker
              label="Foto del integrante"
              value={member.photoUrl || ""}
              alt={member.name}
              disabled={disabled}
              errorMessage={fieldErrorFor(
                fieldErrors,
                `members.${index}.photoUrl`,
              )}
              onChange={(photoUrl) => {
                updateMember(index, "photoUrl", photoUrl);
                updateMember(index, "imageCrop", undefined);
              }}
              framePreset={IMAGE_FRAMES.team}
              crop={member.imageCrop}
              onCropChange={(imageCrop) => updateMember(index, "imageCrop", imageCrop)}
            />

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <Field
                label="Nombre completo"
                value={member.name}
                onChange={(event) =>
                  updateMember(index, "name", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `members.${index}.name`,
                )}
              />
              <Field
                label="Profesión"
                value={member.profession}
                onChange={(event) =>
                  updateMember(index, "profession", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `members.${index}.profession`,
                )}
              />
              <Field
                label="Cargo en el IPC"
                value={member.position}
                onChange={(event) =>
                  updateMember(index, "position", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `members.${index}.position`,
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <TextareaField
                label="Reseña breve"
                rows={3}
                value={member.description}
                onChange={(event) =>
                  updateMember(index, "description", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `members.${index}.description`,
                )}
              />
              <TextareaField
                label="Asignaturas (una por línea, máximo 10)"
                rows={3}
                value={(member.subjects || []).join("\n")}
                onChange={(event) =>
                  updateSubjectsText(index, event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `members.${index}.subjects`,
                )}
              />
            </div>
          </section>
          </Fragment>
        ))}
        <RemovedItems changes={membersChanges} at={data.members.length} itemLabel="Integrante" full={data.members.length >= 24} disabled={disabled} />
      </div>
    </div>
  );
}
