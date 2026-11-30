// components/modals/RapidoDesktopModal.tsx
import React from "react";

interface RapidoDesktopModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RapidoDesktopModal({
  isOpen,
  onClose,
}: RapidoDesktopModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-5 "
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rapido-modal-title"
        className="w-full max-w-md bv-card p-6"
      >
        <h2 id="rapido-modal-title" className="text-xl font-semibold text-ink">
          Rapido is Mobile-Only
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          Rapido does not provide a desktop web booking application. Please open
          the Rapido app on your smartphone, or book an auto/cab with Uber on the
          web.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              window.open(
                "https://m.uber.com",
                "_blank",
                "noopener,noreferrer"
              );
              onClose();
            }}
            className="rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600"
          >
            Open Uber Web
          </button>
        </div>
      </div>
    </div>
  );
}
