import { useId } from "react";
import { FiFolder, FiLink, FiMonitor } from "react-icons/fi";
import { Input } from "../../atoms/input";
import { Label } from "../../atoms/label";
import { Paragraph } from "../../atoms/paragraph";

const SOURCE_OPTIONS = [
  { value: "file", label: "Desde el equipo", Icon: FiMonitor },
  { value: "library", label: "Biblioteca", Icon: FiFolder },
  { value: "link", label: "URL HTTPS", Icon: FiLink },
];

export function MediaSourceTabs({ mode, disabled, onChange }) {
  const group = useId();
  return (
    <div className="@container grid grid-cols-3 gap-1.5 rounded-lg border border-line bg-surface p-1.5">
      {SOURCE_OPTIONS.map(({ value, label, Icon }) => (
        <Label key={value} className="relative min-w-0 cursor-pointer">
          <Input
            type="radio"
            name={group}
            value={value}
            checked={mode === value}
            disabled={disabled}
            onChange={() => onChange(value)}
            className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0"
          />
          <Paragraph
            as="span"
            className="flex h-full min-h-11 flex-col items-center justify-center gap-1 rounded-md border border-transparent px-1.5 py-2 text-center text-xs leading-tight font-bold text-muted @md:flex-row transition-colors peer-checked:border-blue-light/30 peer-checked:bg-soft peer-checked:text-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus peer-disabled:opacity-60 @md:gap-2 @md:text-sm"
          >
            <Icon aria-hidden="true" className="shrink-0 text-base" />
            <span className="@md:truncate">{label}</span>
          </Paragraph>
        </Label>
      ))}
    </div>
  );
}
