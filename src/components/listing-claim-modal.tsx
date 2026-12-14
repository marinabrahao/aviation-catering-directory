"use client";

import { Check, LoaderCircle, ShieldCheck, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { getSupplierSubtitle } from "@/lib/suppliers";
import {
  buildListingRequestsPayload,
  submitListingRequestToNetlify,
} from "@/lib/listing-requests";
import { supabase } from "@/lib/supabase";
import type { Supplier } from "@/lib/types";

type RequestType = "claim" | "removal";

type ListingClaimModalProps = {
  supplier: Supplier;
  onClose: () => void;
};

const inputClass =
  "h-11 w-full rounded-xl border border-[#EAE5DC] bg-white px-3.5 text-[14px] text-ink outline-none transition placeholder:text-muted/50 focus:border-bronze/40 focus:ring-4 focus:ring-bronze/10";

const textareaClass =
  "min-h-[112px] w-full resize-y rounded-xl border border-[#EAE5DC] bg-white px-3.5 py-3 text-[14px] leading-relaxed text-ink outline-none transition placeholder:text-muted/50 focus:border-bronze/40 focus:ring-4 focus:ring-bronze/10";

export function ListingClaimModal({
  supplier,
  onClose,
}: ListingClaimModalProps) {
  const [requestType, setRequestType] = useState<RequestType>("claim");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError(null);

    try {
      if (supabase) {
        const { error: insertError } = await supabase
          .from("supplier_updates")
          .insert({
            supplier_id: supplier.id,
            supplier_name: supplier.name,
            request_type: requestType,
            business_email: email.trim(),
            message: message.trim(),
            status: "pending",
          });

        if (insertError) {
          console.warn(
            "[listing-request] Could not save to Supabase:",
            insertError.message,
          );
        }
      }

      const payload = buildListingRequestsPayload(
        supplier,
        requestType,
        email,
        message,
      );

      const delivered = await submitListingRequestToNetlify(payload);

      if (!delivered) {
        throw new Error(
          "The request could not be delivered. Please try again, or email bemacabinsystems@gmail.com directly.",
        );
      }

      setSuccess(true);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The request could not be submitted. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="overlay-in fixed inset-0 z-50 flex items-end justify-center bg-ink/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="claim-modal-title"
        className="dialog-in flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-[#EAE5DC] bg-paper shadow-[0_30px_90px_-30px_rgba(30,30,30,0.55)] sm:max-w-lg sm:rounded-3xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#EAE5DC] bg-[#FAF8F5] px-5 py-5 sm:px-7">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-bronze">
              Listing request
            </p>
            <h2
              id="claim-modal-title"
              className="mt-1 text-[21px] font-semibold tracking-[-0.02em] text-ink"
            >
              Claim or remove listing
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {supplier.name}
              {getSupplierSubtitle(supplier)
                ? ` · ${getSupplierSubtitle(supplier)}`
                : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close claim request"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
          >
            <X className="h-5 w-5" strokeWidth={1.7} />
          </button>
        </div>

        {success ? (
          <div className="px-5 py-10 text-center sm:px-7">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-bem-cool-soft text-teal">
              <Check className="h-7 w-7" strokeWidth={2} />
            </div>
            <h3 className="mt-5 text-[20px] font-semibold text-ink">
              Request received
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
              Thank you. We will review your request and contact you at{" "}
              <span className="font-medium text-ink">{email.trim()}</span>.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-bem-warm px-5 text-sm font-semibold text-white transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral/40"
            >
              Close
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7"
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setRequestType("claim")}
                aria-pressed={requestType === "claim"}
                className={`rounded-2xl border p-4 text-left transition ${
                  requestType === "claim"
                    ? "border-bronze/40 bg-[#FAF8F5] shadow-sm"
                    : "border-[#EAE5DC] bg-white hover:bg-[#FAF8F5]"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">
                    Claim &amp; Verify Business
                  </span>
                  {requestType === "claim" ? (
                    <Check className="h-4 w-4 text-bronze" strokeWidth={2} />
                  ) : null}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted">
                  Request verification and update access for this listing.
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRequestType("removal")}
                aria-pressed={requestType === "removal"}
                className={`rounded-2xl border p-4 text-left transition ${
                  requestType === "removal"
                    ? "border-bronze/40 bg-[#FAF8F5] shadow-sm"
                    : "border-[#EAE5DC] bg-white hover:bg-[#FAF8F5]"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">
                    Request Removal / Opt-Out
                  </span>
                  {requestType === "removal" ? (
                    <Check className="h-4 w-4 text-bronze" strokeWidth={2} />
                  ) : null}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted">
                  Ask us to remove or suppress this listing.
                </span>
              </button>
            </div>
            <div className="mt-5 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-bronze">
                  Business email
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@business.com"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-bronze">
                  Message
                </span>
                <textarea
                  required
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Tell us your role, business details, and what you would like us to update or remove."
                  rows={4}
                  className={textareaClass}
                />
              </label>
            </div>

            {error ? (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-coral/20 bg-bem-warm-soft px-3 py-2 text-xs leading-relaxed text-bronze"
              >
                {error}
              </p>
            ) : null}

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#FAF8F5] px-3 py-2.5 text-[11px] leading-relaxed text-muted">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-bronze"
                strokeWidth={1.8}
              />
              Requests are used only to process your claim or removal. Your
              request will be reviewed before any change is made.
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-bem-warm px-5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral/40"
              >
                {saving ? (
                  <LoaderCircle
                    className="h-4 w-4 animate-spin"
                    strokeWidth={2}
                  />
                ) : null}
                Send request
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
