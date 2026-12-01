"use client";

/* eslint-disable @next/next/no-img-element -- static export serves images as-is */
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { futura } from "@/app/fonts";
import { TRANSPARENT } from "@/lib/constants";
import { strings, type Strings } from "@/lib/i18n";
import type { QrCardOptions } from "@/lib/qr-render";
import { ColorPickerDialog } from "./color-picker-dialog";
import { QrPreview } from "./qr-preview";
import { PoweredBy, SiteFooter, SiteHeader } from "./site-chrome";
import { StripeSupport } from "./stripe-support";
import { CircleXIcon, DownloadIcon, ImagePlusIcon, XIcon } from "./ui/icons";
import { Modal } from "./ui/modal";
import { RoundedButton } from "./ui/rounded-button";
import { Slider } from "./ui/slider";
import { StepHeading } from "./ui/step-heading";
import { Switch } from "./ui/switch";
import { TextField } from "./ui/text-field";
import { useQrEditor, type EditorState, type QrEditorActions } from "./use-qr-editor";

type ColorTarget = "qr_color" | "background";

export function QrGenerator() {
  const { state, draft, layout, actions } = useQrEditor();
  const t = strings[state.lang];
  const [resetOpen, setResetOpen] = useState(false);
  const [colorTarget, setColorTarget] = useState<ColorTarget | null>(null);

  const hasCode = state.data.length > 0;

  const openReset = () => {
    actions.requestReset();
    setResetOpen(true);
  };

  const openColorPicker = (target: ColorTarget) => {
    actions.pickerOpened(target);
    setColorTarget(target);
  };

  const pickerInitial =
    colorTarget === "background"
      ? state.background === TRANSPARENT
        ? "#FFFFFF"
        : state.background
      : state.color;

  return (
    <div className="relative flex min-h-svh flex-col">
      <SiteHeader
        t={t}
        showBrand={hasCode}
        onToggleLanguage={actions.toggleLanguage}
        onStartOver={openReset}
      />

      <main className="flex-1">
        {hasCode ? (
          <Editor state={state} t={t} qrSize={layout === "large" ? 400 : 300} actions={actions} onPickColor={openColorPicker} />
        ) : (
          <InputStep t={t} draft={draft} actions={actions} />
        )}
      </main>

      <SiteFooter t={t} onTrack={actions.outbound} />

      <Modal
        open={resetOpen}
        onDismiss={() => setResetOpen(false)}
        title={<span className="text-light-blue">{t.resetTitle}</span>}
        actions={
          <>
            <button
              type="button"
              className="rounded-full px-4 py-2 font-bold text-light-blue hover:bg-light-blue/10"
              onClick={() => {
                actions.confirmReset();
                setResetOpen(false);
              }}
            >
              {t.ok}
            </button>
            <button
              type="button"
              className="rounded-full px-4 py-2 text-red-600 hover:bg-red-600/10"
              onClick={() => setResetOpen(false)}
            >
              {t.cancel}
            </button>
          </>
        }
      >
        <p>{t.resetMessage}</p>
      </Modal>

      <ColorPickerDialog
        open={colorTarget != null}
        initialColor={pickerInitial}
        t={t}
        onClose={(color) => {
          if (colorTarget) actions.pickedColor(colorTarget, color);
          setColorTarget(null);
        }}
      />
    </div>
  );
}

// ---- Step 1 ---------------------------------------------------------------------

function InputStep({ t, draft, actions }: { t: Strings; draft: string; actions: QrEditorActions }) {
  const submittedWith = useRef<"keyboard" | "button">("keyboard");

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    actions.submit(draft, submittedWith.current);
    submittedWith.current = "keyboard";
  };

  return (
    <section className="flex min-h-svh flex-col items-center justify-center px-5 py-24 text-center">
      <img
        src="/images/quickqr-logo.webp"
        alt=""
        width={300}
        height={297}
        fetchPriority="high"
        className="size-[100px] wide:size-[150px]"
      />
      <h1 className="text-[25px] font-bold wide:text-[35px]">
        QuickQR<span className="sr-only"> – Free QR Code Generator</span>
      </h1>

      <div className="mt-[60px] wide:mt-[50px]">
        <StepHeading label={t.step(1)} text={t.step1} />
      </div>

      <form
        onSubmit={onSubmit}
        className="mt-[30px] flex flex-col items-center gap-0 wide:flex-row wide:gap-[15px]"
      >
        <TextField
          label={t.dataLabel}
          hint={t.dataPlaceholder}
          value={draft}
          onChange={(event) => actions.changeDraft(event.currentTarget.value)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          className="mt-4 wide:mt-0"
        />
        <RoundedButton
          type="submit"
          className="my-4"
          onClick={() => {
            submittedWith.current = "button";
          }}
        >
          {t.generate}
        </RoundedButton>
      </form>

      <div className="mt-[50px]">
        <PoweredBy label={t.poweredBy} destination="powered_by_tagline" onTrack={actions.outbound} />
      </div>
    </section>
  );
}

// ---- Steps 2 & 3 ----------------------------------------------------------------

interface EditorProps {
  state: EditorState;
  t: Strings;
  qrSize: number;
  actions: QrEditorActions;
  onPickColor: (target: ColorTarget) => void;
}

function Editor({ state, t, qrSize, actions, onPickColor }: EditorProps) {
  const fileInput = useRef<HTMLInputElement>(null);

  // The file dialog's "cancel" event isn't exposed as a React prop.
  const { pickedImage } = actions;
  useEffect(() => {
    const input = fileInput.current;
    if (!input) return;
    const onCancel = () => void pickedImage(null);
    input.addEventListener("cancel", onCancel);
    return () => input.removeEventListener("cancel", onCancel);
  }, [pickedImage]);

  const options: QrCardOptions = useMemo(
    () => ({
      data: state.data,
      color: state.color,
      background: state.background,
      rounded: state.rounded,
      outline: state.outline,
      outlineWidth: state.outlineWidth,
      caption: state.caption,
      captionSize: state.captionSize,
      image: state.image?.element ?? null,
      qrSize,
      fontFamily: futura.style.fontFamily,
    }),
    [state.data, state.color, state.background, state.rounded, state.outline, state.outlineWidth, state.caption, state.captionSize, state.image, qrSize],
  );

  const panelBackground = state.background === TRANSPARENT ? "transparent" : state.background;

  return (
    <section className="flex flex-col items-center px-5 pt-[100px] pb-[30px] wide:px-[100px] wide:pt-[150px] wide:pb-[50px]">
      <StepHeading label={t.step(2)} text={t.step2} />

      <div className="mt-[30px] flex w-full flex-col items-center gap-10 wide:flex-row wide:items-start wide:justify-evenly wide:p-5">
        {/* Preview */}
        <div className="flex max-w-full flex-col items-center gap-[30px]">
          <QrPreview options={options} label={`QR code: ${state.data}`} />
          <p className="text-xl font-bold" style={{ color: state.color, opacity: 0.5 }}>
            {t.preview}
          </p>
        </div>

        {/* Tools */}
        <div
          className="flex w-full max-w-[340px] flex-col items-center rounded-[20px] p-[30px] shadow-sm ring-1 ring-black/5"
          style={{ backgroundColor: panelBackground }}
        >
          <RoundedButton color={state.color} minWidth={250} className="my-4" onClick={() => onPickColor("qr_color")}>
            {t.qrColor}
          </RoundedButton>

          <div className="flex items-center gap-1">
            <RoundedButton
              color={state.background}
              textColor={state.color}
              minWidth={200}
              className="my-4"
              onClick={() => onPickColor("background")}
            >
              {t.backgroundColor}
            </RoundedButton>
            <button
              type="button"
              onClick={actions.clearBackground}
              title={t.deleteBackground}
              aria-label={t.deleteBackground}
              className="rounded-full p-2 text-red-600 transition hover:bg-red-600/10"
            >
              <CircleXIcon />
            </button>
          </div>

          <hr className="my-2 w-full border-gray-300" />
          <div className="w-full">
            <Switch label={t.roundedCorners} checked={state.rounded} onChange={actions.setRounded} activeColor={state.color} />
          </div>

          <hr className="my-2 w-full border-gray-300" />
          <div className="w-full">
            <Switch label={t.outline} checked={state.outline} onChange={actions.setOutline} activeColor={state.color} />
          </div>
          <div className="mt-[15px] w-full">
            <Slider
              label={t.outlineSize}
              value={state.outlineWidth}
              min={1}
              max={20}
              color={state.color}
              onChange={actions.setOutlineWidth}
              onCommit={actions.commitOutlineWidth}
            />
          </div>

          <hr className="my-4 w-full border-gray-300" />

          {/* Centre image */}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0] ?? null;
              event.currentTarget.value = "";
              void actions.pickedImage(file);
            }}
          />
          {state.image ? (
            <div className="relative p-2.5">
              <button
                type="button"
                onClick={() => {
                  actions.imagePickerOpened();
                  fileInput.current?.click();
                }}
                className="block overflow-hidden rounded-[20px] bg-white shadow-md"
              >
                <img src={state.image.url} alt="" className="size-[250px] max-w-full object-cover" />
              </button>
              <button
                type="button"
                onClick={actions.removeImage}
                title={t.removeImage}
                aria-label={t.removeImage}
                className="absolute top-0 right-0 rounded-full bg-red-600 p-1.5 text-white shadow"
              >
                <XIcon size={15} strokeWidth={3} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                actions.imagePickerOpened();
                fileInput.current?.click();
              }}
              className="flex size-[250px] max-w-full flex-col items-center justify-center gap-2 rounded-[20px] p-2.5 text-white shadow-md transition hover:brightness-110"
              style={{ backgroundColor: `color-mix(in srgb, ${state.color} 50%, transparent)` }}
            >
              <ImagePlusIcon size={30} />
              <span>{t.addImage}</span>
            </button>
          )}

          <hr className="my-4 w-full border-gray-300" />

          <TextField
            label={t.captionLabel}
            hint={t.captionPlaceholder}
            width={250}
            value={state.caption}
            onChange={(event) => actions.setCaption(event.currentTarget.value)}
            autoComplete="off"
          />
          <div className="mt-[15px] w-full">
            <Slider
              label={t.textSize}
              value={state.captionSize}
              min={10}
              max={50}
              color={state.color}
              onChange={actions.setCaptionSize}
              onCommit={actions.commitCaptionSize}
            />
          </div>
        </div>
      </div>

      <div className="mt-[60px]">
        <StepHeading label={t.step(3)} text={t.step3} />
      </div>

      <RoundedButton className="mt-[30px] mb-4 inline-flex items-center justify-center gap-2" onClick={() => void actions.download(options)}>
        <DownloadIcon size={20} />
        {t.download}
      </RoundedButton>

      <StripeSupport t={t} onPressed={actions.supportPressed} onReady={actions.supportReady} />

      <div className="py-[50px]">
        <PoweredBy label={t.poweredByFooter} destination="powered_by_footer" onTrack={actions.outbound} />
      </div>
    </section>
  );
}
