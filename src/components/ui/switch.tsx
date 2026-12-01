interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  activeColor: string;
  label: string;
}

/** Toggle with a visible label, styled like a Material switch. */
export function Switch({ checked, onChange, activeColor, label }: SwitchProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-5 py-2 text-xl" style={{ color: activeColor }}>
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-blue"
        style={{ backgroundColor: checked ? activeColor : "#9CA3AF" }}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </button>
    </label>
  );
}
