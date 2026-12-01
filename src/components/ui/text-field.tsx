import { useId, type InputHTMLAttributes } from "react";

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "placeholder"> {
  label: string;
  hint: string;
  width?: number;
}

/**
 * Pill text field with a floating label, styled after the Flutter
 * `OutlineInputBorder` inputs (dark-blue border, light-blue when focused).
 */
export function TextField({ label, hint, width = 300, className = "", ...props }: TextFieldProps) {
  const id = useId();

  return (
    <div className={`relative max-w-full ${className}`} style={{ width }}>
      <input
        id={id}
        placeholder={hint}
        className="peer h-[50px] w-full rounded-full border border-dark-blue bg-white px-5 text-center text-dark-blue outline-none transition placeholder:text-transparent focus:border-2 focus:border-light-blue focus:placeholder:text-dark-blue"
        {...props}
      />
      <label
        htmlFor={id}
        className="pointer-events-none absolute inset-x-5 top-1/2 -translate-y-1/2 truncate text-center text-gray-500 transition-all peer-focus:inset-x-auto peer-focus:left-5 peer-focus:top-0 peer-focus:bg-white peer-focus:px-1 peer-focus:text-xs peer-focus:text-light-blue peer-[:not(:placeholder-shown)]:inset-x-auto peer-[:not(:placeholder-shown)]:left-5 peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:bg-white peer-[:not(:placeholder-shown)]:px-1 peer-[:not(:placeholder-shown)]:text-xs"
      >
        {label}
      </label>
    </div>
  );
}
