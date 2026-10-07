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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rapido-modal-title"
        className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0d1a2b] p-6 shadow-2xl"
      >
        <h2 id="rapido-modal-title" className="text-xl font-semibold text-white">
          Rapido is Mobile-Only
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Rapido does not provide a desktop web booking application. Please open
          the Rapido app on your smartphone, or book an auto/cab with Uber on the
          web.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/[0.06]"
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
            className="rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-[#07111f] transition hover:bg-amber-300"
          >
            Open Uber Web
          </button>
        </div>
      </div>
    </div>
  );
}
