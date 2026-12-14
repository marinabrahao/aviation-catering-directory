"use client";

import { ShieldCheck, X } from "lucide-react";
import { useEffect, useState } from "react";

export function FooterLegal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs text-stone-400 transition hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
      >
        Privacy &amp; Directory Terms
      </button>

      {open ? (
        <div
          className="overlay-in fixed inset-0 z-50 flex items-end justify-center bg-ink/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
          role="presentation"
          onMouseDown={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="privacy-modal-title"
            className="dialog-in flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-[#EAE5DC] bg-paper shadow-[0_30px_90px_-30px_rgba(30,30,30,0.55)] sm:max-w-xl sm:rounded-3xl"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#EAE5DC] bg-[#FAF8F5] px-5 py-5 sm:px-7">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-bronze">
                  Auta Cabin Systems
                </p>
                <h2
                  id="privacy-modal-title"
                  className="mt-1 text-[21px] font-semibold tracking-[-0.02em] text-ink"
                >
                  Privacy &amp; Directory Terms
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close privacy and terms"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
              >
                <X className="h-5 w-5" strokeWidth={1.7} />
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-6 sm:px-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-bem-cool text-white shadow-sm">
                <ShieldCheck className="h-5 w-5" strokeWidth={1.7} />
              </div>

              <div className="mt-5 space-y-4 text-sm leading-relaxed text-muted">
                <p>
                  The directory compiles publicly available business contact
                  information and community-contributed operational tips for
                  corporate aviation crews.
                </p>
                <p>
                  User-submitted comments reflect individual crew experiences
                  and are moderated upon report.
                </p>
                <p>
                  Any business or individual can request immediate data
                  correction or removal via the &lsquo;Claim or remove
                  listing&rsquo; button on any card (UK/EU GDPR Article 17 /
                  Right to Erasure compliant).
                </p>
              </div>

              <div className="mt-6 flex justify-end border-t border-[#EAE5DC] pt-4">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-full bg-bem-warm px-5 text-sm font-semibold text-white transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral/40"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
