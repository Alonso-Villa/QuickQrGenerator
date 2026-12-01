"use client";

import { useState } from "react";

import type { Strings } from "@/lib/i18n";
import { Modal } from "./ui/modal";

// Material Design palette (shades 50–900), as offered by flutter_colorpicker's MaterialPicker.
const MATERIAL_SWATCHES: Record<string, string[]> = {
  red: ["#FFEBEE", "#FFCDD2", "#EF9A9A", "#E57373", "#EF5350", "#F44336", "#E53935", "#D32F2F", "#C62828", "#B71C1C"],
  pink: ["#FCE4EC", "#F8BBD0", "#F48FB1", "#F06292", "#EC407A", "#E91E63", "#D81B60", "#C2185B", "#AD1457", "#880E4F"],
  purple: ["#F3E5F5", "#E1BEE7", "#CE93D8", "#BA68C8", "#AB47BC", "#9C27B0", "#8E24AA", "#7B1FA2", "#6A1B9A", "#4A148C"],
  deepPurple: ["#EDE7F6", "#D1C4E9", "#B39DDB", "#9575CD", "#7E57C2", "#673AB7", "#5E35B1", "#512DA8", "#4527A0", "#311B92"],
  indigo: ["#E8EAF6", "#C5CAE9", "#9FA8DA", "#7986CB", "#5C6BC0", "#3F51B5", "#3949AB", "#303F9F", "#283593", "#1A237E"],
  blue: ["#E3F2FD", "#BBDEFB", "#90CAF9", "#64B5F6", "#42A5F5", "#2196F3", "#1E88E5", "#1976D2", "#1565C0", "#0D47A1"],
  lightBlue: ["#E1F5FE", "#B3E5FC", "#81D4FA", "#4FC3F7", "#29B6F6", "#03A9F4", "#039BE5", "#0288D1", "#0277BD", "#01579B"],
  cyan: ["#E0F7FA", "#B2EBF2", "#80DEEA", "#4DD0E1", "#26C6DA", "#00BCD4", "#00ACC1", "#0097A7", "#00838F", "#006064"],
  teal: ["#E0F2F1", "#B2DFDB", "#80CBC4", "#4DB6AC", "#26A69A", "#009688", "#00897B", "#00796B", "#00695C", "#004D40"],
  green: ["#E8F5E9", "#C8E6C9", "#A5D6A7", "#81C784", "#66BB6A", "#4CAF50", "#43A047", "#388E3C", "#2E7D32", "#1B5E20"],
  lightGreen: ["#F1F8E9", "#DCEDC8", "#C5E1A5", "#AED581", "#9CCC65", "#8BC34A", "#7CB342", "#689F38", "#558B2F", "#33691E"],
  lime: ["#F9FBE7", "#F0F4C3", "#E6EE9C", "#DCE775", "#D4E157", "#CDDC39", "#C0CA33", "#AFB42B", "#9E9D24", "#827717"],
  yellow: ["#FFFDE7", "#FFF9C4", "#FFF59D", "#FFF176", "#FFEE58", "#FFEB3B", "#FDD835", "#FBC02D", "#F9A825", "#F57F17"],
  amber: ["#FFF8E1", "#FFECB3", "#FFE082", "#FFD54F", "#FFCA28", "#FFC107", "#FFB300", "#FFA000", "#FF8F00", "#FF6F00"],
  orange: ["#FFF3E0", "#FFE0B2", "#FFCC80", "#FFB74D", "#FFA726", "#FF9800", "#FB8C00", "#F57C00", "#EF6C00", "#E65100"],
  deepOrange: ["#FBE9E7", "#FFCCBC", "#FFAB91", "#FF8A65", "#FF7043", "#FF5722", "#F4511E", "#E64A19", "#D84315", "#BF360C"],
  brown: ["#EFEBE9", "#D7CCC8", "#BCAAA4", "#A1887F", "#8D6E63", "#795548", "#6D4C41", "#5D4037", "#4E342E", "#3E2723"],
  grey: ["#FAFAFA", "#F5F5F5", "#EEEEEE", "#E0E0E0", "#BDBDBD", "#9E9E9E", "#757575", "#616161", "#424242", "#212121"],
  blueGrey: ["#ECEFF1", "#CFD8DC", "#B0BEC5", "#90A4AE", "#78909C", "#607D8B", "#546E7A", "#455A64", "#37474F", "#263238"],
  neutral: ["#FFFFFF", "#000000", "#032137", "#0282C7", "#1FD1B9"],
};
const SHADE_LABELS = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900"];

function findSwatch(color: string): string {
  const upper = color.toUpperCase();
  for (const [name, shades] of Object.entries(MATERIAL_SWATCHES)) {
    if (shades.includes(upper)) return name;
  }
  return "neutral";
}

function isLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 186;
}

interface ColorPickerDialogProps {
  open: boolean;
  initialColor: string;
  t: Strings;
  /** Resolves with the chosen colour, or null when dismissed. */
  onClose: (color: string | null) => void;
}

export function ColorPickerDialog({ open, initialColor, t, onClose }: ColorPickerDialogProps) {
  return (
    <Modal
      open={open}
      onDismiss={() => onClose(null)}
      title={t.chooseColor}
      actions={null}
      className="w-[min(94vw,32rem)]"
    >
      {/* Remount per opening so the picker starts from the current colour. */}
      {open && <PickerBody initialColor={initialColor} t={t} onSelect={onClose} />}
    </Modal>
  );
}

function PickerBody({
  initialColor,
  t,
  onSelect,
}: {
  initialColor: string;
  t: Strings;
  onSelect: (color: string) => void;
}) {
  const [selected, setSelected] = useState(initialColor.toUpperCase());
  const [swatch, setSwatch] = useState(() => findSwatch(initialColor));
  const shades = MATERIAL_SWATCHES[swatch];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-4">
        {/* Primary colours */}
        <div role="radiogroup" aria-label={t.chooseColor} className="grid grid-cols-4 content-start gap-2 sm:grid-cols-5">
          {Object.entries(MATERIAL_SWATCHES).map(([name, values]) => {
            const main = name === "neutral" ? "#032137" : values[5];
            return (
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={swatch === name}
                aria-label={name}
                title={name}
                onClick={() => {
                  setSwatch(name);
                  setSelected(name === "neutral" ? values[0] : values[5]);
                }}
                className={`size-9 rounded-full border border-black/10 transition hover:scale-110 ${
                  swatch === name ? "ring-2 ring-dark-blue ring-offset-2" : ""
                }`}
                style={{
                  background:
                    name === "neutral"
                      ? "conic-gradient(#000 0 25%, #fff 0 50%, #032137 0 75%, #0282C7 0)"
                      : main,
                }}
              />
            );
          })}
        </div>

        {/* Shades of the selected primary */}
        <div className="flex min-w-[96px] flex-col gap-1">
          {shades.map((shade, index) => (
            <button
              key={shade}
              type="button"
              onClick={() => setSelected(shade)}
              aria-pressed={selected === shade}
              className={`flex h-7 items-center justify-between rounded-md px-2 text-xs transition hover:scale-[1.03] ${
                selected === shade ? "ring-2 ring-dark-blue ring-offset-1" : ""
              }`}
              style={{ backgroundColor: shade, color: isLight(shade) ? "#032137" : "#FFFFFF" }}
            >
              <span>{swatch === "neutral" ? "" : SHADE_LABELS[index]}</span>
              <span className="font-mono">{shade}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          {t.customColor}
          <input
            type="color"
            value={selected.toLowerCase()}
            onChange={(event) => setSelected(event.currentTarget.value.toUpperCase())}
            className="h-9 w-12 cursor-pointer rounded border border-black/10 bg-transparent"
          />
        </label>
        <span
          className="ml-auto inline-block size-9 rounded-full border border-black/10"
          style={{ backgroundColor: selected }}
          aria-hidden="true"
        />
        <span className="font-mono text-sm">{selected}</span>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onSelect(selected)}
          className="rounded-full bg-dark-blue px-6 py-2 text-white shadow transition hover:brightness-110"
        >
          {t.select}
        </button>
      </div>
    </div>
  );
}
