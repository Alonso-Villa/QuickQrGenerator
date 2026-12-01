"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface ModalProps {
  open: boolean;
  /** Called on Escape or backdrop click. */
  onDismiss: () => void;
  title: ReactNode;
  children: ReactNode;
  actions: ReactNode;
  className?: string;
}

/** Accessible modal built on the native <dialog> element. */
export function Modal({ open, onDismiss, title, children, actions, className = "" }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
      className={`m-auto max-h-[90svh] w-[min(92vw,28rem)] rounded-3xl bg-background-grey p-0 text-dark-blue shadow-2xl ${className}`}
    >
      <div className="flex flex-col gap-4 p-6">
        <h2 className="text-xl font-bold">{title}</h2>
        <div className="overflow-y-auto">{children}</div>
        <div className="flex justify-end gap-2">{actions}</div>
      </div>
    </dialog>
  );
}
