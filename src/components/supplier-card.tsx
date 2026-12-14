"use client";

import {
  Copy,
  NotebookText,
  Plus,
  Star,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { getReviewAuthorName, isWarningComment } from "@/lib/reviews";
import {
  getPhoneHref,
  getSupplierNoteText,
  getSupplierReviews,
  getSupplierSubtitle,
  getWebsiteHref,
  normalizeIataCodes,
  normalizeIcaoCodes,
} from "@/lib/suppliers";
import type { Supplier } from "@/lib/types";

type SupplierCardProps = {
  supplier: Supplier;
  isFavorite: boolean;
  canFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onCopy: (supplier: Supplier) => void;
  onCopyEmail: (email: string) => void;
  onOpenReviews: (supplier: Supplier, mode: "list" | "add") => void;
  onOpenClaim: (supplier: Supplier) => void;
};

const outlineButtonClass =
  "inline-flex h-12 items-center justify-center rounded-full border border-line bg-white px-5 text-[15px] font-medium text-ink transition hover:border-bronze/30 hover:bg-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30 focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:px-6";

const solidButtonClass =
  "inline-flex h-12 items-center justify-center rounded-full bg-bem-warm px-5 text-[15px] font-medium text-white shadow-[0_8px_18px_-12px_rgba(232,93,117,0.9)] transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:px-6";

export function SupplierCard({
  supplier,
  isFavorite,
  canFavorite,
  onToggleFavorite,
  onCopy,
  onCopyEmail,
  onOpenReviews,
  onOpenClaim,
}: SupplierCardProps) {
  const icaoCodes = normalizeIcaoCodes(supplier.icao_codes);
  const iataCodes = normalizeIataCodes(supplier.iata_codes);
  const subtitle = getSupplierSubtitle(supplier);
  const reviews = getSupplierReviews(supplier);
  const latestReview = reviews[0] ?? null;
  const reviewCount = reviews.length;
  const latestWarning = latestReview
    ? isWarningComment(latestReview.comment)
    : false;
  const noteLabel = `${reviewCount} community ${
    reviewCount === 1 ? "note" : "notes"
  }`;
  const noteText = getSupplierNoteText(supplier);
  const hasNoteText = noteText.trim().length > 0;
  const [emailOpen, setEmailOpen] = useState(false);
  const emailRowId = `email-row-${String(supplier.id)}`;
  const supplierEmail = supplier.email;

  return (
    <article className="flex min-h-[228px] flex-col rounded-2xl border border-line bg-card p-5 shadow-[0_1px_2px_rgba(30,30,30,0.025)] transition-shadow duration-200 hover:shadow-[0_18px_40px_-28px_rgba(30,30,30,0.3)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="min-h-[20px] pr-2 text-[10.5px] font-semibold uppercase leading-5 tracking-[0.18em] text-gold sm:text-[11px]">
          {icaoCodes.length > 0 ? (
            <span title="ICAO codes">{icaoCodes.join(" · ")}</span>
          ) : null}
          {icaoCodes.length > 0 && iataCodes.length > 0 ? (
            <span className="mx-1.5 text-gold/50">·</span>
          ) : null}
          {iataCodes.length > 0 ? (
            <span title="IATA codes">{iataCodes.join(" · ")}</span>
          ) : null}
          {icaoCodes.length === 0 && iataCodes.length === 0 ? (
            <span className="sr-only">No airport codes listed</span>
          ) : null}
        </p>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => onOpenReviews(supplier, "list")}
            className="inline-flex h-8 items-center gap-1 rounded-full px-1.5 text-[12.5px] font-medium text-muted transition hover:bg-sand hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
            title={noteLabel}
            aria-label={noteLabel}
          >
            <NotebookText
              className="h-[18px] w-[18px]"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            {reviewCount > 0 ? (
              <span className="tabular-nums">{reviewCount}</span>
            ) : null}
          </button>

          {canFavorite ? (
            <button
              type="button"
              onClick={() => onToggleFavorite(String(supplier.id))}
              aria-label={
                isFavorite
                  ? `Remove ${supplier.name} from saved suppliers`
                  : `Save ${supplier.name}`
              }
              aria-pressed={isFavorite}
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-sand hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
            >
              <Star
                className={`h-[19px] w-[19px] transition ${
                  isFavorite ? "fill-coral text-coral" : ""
                }`}
                strokeWidth={1.6}
              />
            </button>
          ) : null}
        </div>
      </div>

      <h2 className="mt-1 text-pretty text-[19px] font-semibold leading-[1.35] tracking-[-0.01em] text-ink sm:text-[21px]">
        {supplier.name}
      </h2>

      {subtitle ? (
        <p className="mt-1.5 text-pretty text-[14.5px] leading-relaxed text-muted sm:text-[15.5px]">
          {subtitle}
        </p>
      ) : null}

      {latestReview || hasNoteText ? (
        <div
          className={`mt-4 rounded-xl border px-3.5 py-2.5 text-sm ${
            latestWarning
              ? "border-[#E8C9B6] bg-[#FBF1E8]"
              : "border-[#EAE5DC] bg-[#FAF8F5]"
          }`}
        >
          {latestReview ? (
            <>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                    latestWarning
                      ? "bg-[#F1D6C6] text-[#8A4B25]"
                      : "bg-[#EFECE6] text-bronze"
                  }`}
                >
                  <UserRound className="h-3 w-3" strokeWidth={1.8} />
                  {getReviewAuthorName(latestReview)}
                </span>
                {latestWarning ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A15C2B]">
                    <TriangleAlert className="h-3 w-3" strokeWidth={1.9} />
                    Warning
                  </span>
                ) : null}
              </div>

              <p
                className={`mt-1.5 line-clamp-4 whitespace-pre-line text-sm leading-relaxed ${
                  latestWarning ? "text-[#8A4B25]" : "text-muted"
                }`}
              >
                {latestReview.comment}
              </p>

              <div
                className={`mt-2 flex flex-wrap items-center justify-between gap-2 border-t pt-2 ${
                  latestWarning ? "border-[#E8C9B6]" : "border-[#EAE5DC]/80"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onOpenReviews(supplier, "add")}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-bronze transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
                >
                  <Plus className="h-3 w-3" strokeWidth={2.2} />
                  Add comment
                </button>
                <button
                  type="button"
                  onClick={() => onOpenReviews(supplier, "list")}
                  className="text-[11px] font-medium text-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
                >
                  View all ({reviewCount})
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted">
                {noteText}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[#EAE5DC]/80 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenReviews(supplier, "add")}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-bronze transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
                >
                  <Plus className="h-3 w-3" strokeWidth={2.2} />
                  Add comment
                </button>
              </div>
            </>
          )}
        </div>
      ) : null}

      <div className="mt-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-3 pt-5">
        <div className="flex flex-wrap items-center gap-2.5">
          {supplier.phone ? (
            <a href={getPhoneHref(supplier.phone)} className={outlineButtonClass}>
              Call
            </a>
          ) : null}

          {supplier.email ? (
            <button
              type="button"
              onClick={() => setEmailOpen((open) => !open)}
              aria-expanded={emailOpen}
              aria-controls={emailRowId}
              className={solidButtonClass}
            >
              Email order
            </button>
          ) : null}

          {supplier.website ? (
            <a
              href={getWebsiteHref(supplier.website)}
              target="_blank"
              rel="noopener noreferrer"
              className={outlineButtonClass}
            >
              Website
            </a>
          ) : null}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onCopy(supplier)}
            className="rounded-full px-2 py-1.5 text-[15px] font-medium text-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
          >
            Copy
          </button>
        </div>
      </div>

      {emailOpen && supplierEmail ? (
        <div
          id={emailRowId}
          className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl border border-line bg-cream px-3.5 py-2.5 pl-4"
        >
          <span className="min-w-0 flex-1 break-all font-mono text-[13px] leading-relaxed text-ink">
            {supplierEmail}
          </span>
          <button
            type="button"
            onClick={() => onCopyEmail(supplierEmail)}
            aria-label={`Copy ${supplierEmail}`}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[13px] font-medium text-ink transition hover:border-bronze/30 hover:bg-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
          >
            <Copy className="h-3.5 w-3.5" strokeWidth={1.8} />
            Copy
          </button>
        </div>
      ) : null}

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={() => onOpenClaim(supplier)}
          className="text-xs text-stone-400 transition hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
        >
          Claim or remove listing
        </button>
      </div>
    </article>
  );
}
