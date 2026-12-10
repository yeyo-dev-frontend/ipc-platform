import { FiChevronDown } from "react-icons/fi";
import { twMerge } from "tailwind-merge";

const base =
  "min-h-11 w-full cursor-pointer appearance-none rounded-lg border bg-soft py-2.5 pr-10 pl-3.5 font-poppins text-base text-ink transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:bg-surface disabled:opacity-60";

export function Select({
  id,
  name,
  value,
  defaultValue,
  onChange,
  options,
  children,
  required = false,
  disabled = false,
  error = false,
  className = "",
  wrapperClassName = "",
  ...props
}) {
  return (
    <span className={twMerge("relative block min-w-0", wrapperClassName)}>
      <select
        id={id}
        name={name}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        required={required}
        disabled={disabled}
        aria-invalid={error || undefined}
        className={twMerge(
          base,
          error ? "border-danger-light" : "border-line hover:border-blue-light/50",
          className,
        )}
        {...props}
      >
        {options
          ? options.map((opt) => (
              <option
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className="bg-raised font-poppins font-normal text-ink"
              >
                {opt.text ?? opt.label}
              </option>
            ))
          : children}
      </select>
      <FiChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3.5 h-5 w-5 -translate-y-1/2 text-blue-light"
      />
    </span>
  );
}
