import { FiLock } from "react-icons/fi";
import { ROLE_LABELS } from "../../data/workspaceAreas";
import { surfaceClass } from "../../helpers/surface";
import { Link } from "../atoms/links";
import { Paragraph } from "../atoms/paragraph";
import { Title } from "../atoms/titles";

// Sección fuera del rol de la cuenta: se explica en lugar de saltar al escritorio
// sin aviso. El servidor también rechaza esas peticiones (403).
export function RoleRoute({ role, allowed, title, children }) {
  if (allowed.includes(role)) return children;
  const owners = allowed.map((item) => ROLE_LABELS[item]).filter(Boolean);
  return (
    <section className={surfaceClass({ className: "mt-8 max-w-xl" })}>
      <span className="mb-3 grid size-10 place-items-center rounded-full bg-blue-light/12 text-blue-light">
        <FiLock aria-hidden="true" className="size-5" />
      </span>
      <Title
        level="h2"
        className="text-[24px]"
        text={`${title} no está en tu cuenta`}
      />
      <Paragraph
        size="sm"
        className="mt-1.5"
        text={`Esta sección es para ${owners.join(" y ")}. Tu cuenta es de ${ROLE_LABELS[role] ?? role}. Si necesitas entrar, pídeselo a Administración.`}
      />
      <Link to="/" text="Volver al escritorio" className="mt-4" />
    </section>
  );
}
