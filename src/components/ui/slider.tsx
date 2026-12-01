import { useId } from "react";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  color: string;
  onChange: (value: number) => void;
  /** Called once when the user releases the thumb (Flutter's onChangeEnd). */
  onCommit: (value: number) => void;
}

export function Slider({ label, value, min, max, color, onChange, onCommit }: SliderProps) {
  const id = useId();
  const commit = (event: { currentTarget: HTMLInputElement }) =>
    onCommit(Number(event.currentTarget.value));

  return (
    <div className="flex w-full flex-col items-center gap-1">
      <label htmlFor={id} className="text-xs text-gray-500">
        {label}
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step="any"
        value={value}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
        onPointerUp={commit}
        onKeyUp={(event) => {
          if (/^(Arrow|Home|End|Page)/.test(event.key)) commit(event);
        }}
        className="w-full cursor-pointer"
        style={{ accentColor: color }}
      />
    </div>
  );
}
