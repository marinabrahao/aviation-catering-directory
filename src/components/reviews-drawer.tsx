"use client";

import {
  LoaderCircle,
  Plus,
  Star,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ANONYMOUS_AUTHOR,
  createReview,
  formatReviewDate,
  getReviewAuthorName,
  isWarningComment,
} from "@/lib/reviews";
import { getSupplierReviews, getSupplierSubtitle } from "@/lib/suppliers";
import type { Review, Supplier } from "@/lib/types";

type ReviewsDrawerProps = {
  supplier: Supplier;
  initialMode: "list" | "add";
  onClose: () => void;
  onReviewAdded: (supplierId: string, review: Review) => void;
  onOpenClaim: (supplier: Supplier) => void;
};

const inputClass =
  "h-10 w-full rounded-xl border border-line bg-white px-3 text-[14px] text-ink outline-none transition placeholder:text-muted/50 focus:border-bronze/40 focus:ring-4 focus:ring-bronze/10";

const textareaClass =
  "min-h-[88px] w-full resize-y rounded-xl border border-line bg-white px-3 py-2.5 text-[14px] leading-relaxed text-ink outline-none transition placeholder:text-muted/50 focus:border-bronze/40 focus:ring-4 focus:ring-bronze/10";

export function ReviewsDrawer({
  supplier,
  initialMode,
  onClose,
  onReviewAdded,
  onOpenClaim,
}: ReviewsDrawerProps) {
  const reviews = getSupplierReviews(supplier);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const commentRef = useRef<HTMLTextAreaElement>(null);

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

  useEffect(() => {
    if (initialMode !== "add") {
      return;
    }

    const timer = setTimeout(() => {
      commentRef.current?.focus();
      commentRef.current?.scrollIntoView({
        block: "center",
        behavior: "smooth",
      });
    }, 120);

    return () => clearTimeout(timer);
  }, [initialMode]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedComment = comment.trim();

    if (!trimmedComment) {
      setError("Write a comment before posting.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const review = await createReview({
        supplierId: supplier.id,
        authorName: name,
        comment: trimmedComment,
        rating,
      });

      onReviewAdded(String(supplier.id), review);
      setName("");
      setComment("");
      setRating(null);
      setSuccess("Comment posted. Thank you for helping the crew.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong while posting the comment.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="overlay-in fixed inset-0 z-50 flex justify-end bg-ink/35 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reviews-drawer-title"
        className="drawer-in flex h-full w-full max-w-md flex-col overflow-hidden border-l border-line bg-paper shadow-[-20px_0_60px_-30px_rgba(30,30,30,0.4)] sm:rounded-l-3xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="h-1 w-full bg-bem-warm" />

        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-6">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-bronze">
              Community notes
            </p>
            <h2
              id="reviews-drawer-title"
              className="mt-1 truncate text-[20px] font-semibold tracking-[-0.02em] text-ink"
            >
              {supplier.name}
            </h2>
            <p className="mt-0.5 truncate text-xs text-muted">
              {getSupplierSubtitle(supplier) || "Catering supplier"}
            </p>
            <button
              type="button"
              onClick={() => onOpenClaim(supplier)}
              className="mt-2 text-xs text-stone-400 transition hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
            >
              Claim or remove listing
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reviews"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-sand hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
          >
            <X className="h-5 w-5" strokeWidth={1.7} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <section className="border-b border-line bg-white/60 px-5 py-5 sm:px-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-bronze">
                  Add a crew comment
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Add your name or tail number, or leave blank to post as Anonymous Crew.
                </p>
              </div>
              <span className="inline-flex max-w-[55%] items-center gap-1 truncate rounded-full bg-sand px-2.5 py-1 text-[10px] font-semibold text-bronze">
                <UserRound className="h-3 w-3 shrink-0" strokeWidth={1.8} />
                <span className="truncate">
                  {name.trim() || ANONYMOUS_AUTHOR}
                </span>
              </span>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Name or tail number (optional)"
                maxLength={80}
                aria-label="Name or tail number (optional)"
                className={inputClass}
              />
              <textarea
                ref={commentRef}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Share crew feedback, a warning, delivery tip, or note..."
                maxLength={2000}
                rows={3}
                required
                aria-label="Crew comment"
                className={textareaClass}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  className="flex items-center gap-0.5"
                  role="group"
                  aria-label="Optional rating"
                >
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() =>
                        setRating((current) =>
                          current === value ? null : value,
                        )
                      }
                      aria-label={`${value} star${value === 1 ? "" : "s"}`}
                      aria-pressed={rating === value}
                      className="rounded p-0.5 transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          rating !== null && value <= rating
                            ? "fill-amber text-amber"
                            : "text-line"
                        }`}
                        strokeWidth={1.6}
                      />
                    </button>
                  ))}
                  <span className="ml-1 text-[11px] text-muted/70">
                    {rating ? `${rating}/5` : "Optional rating"}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={saving || !comment.trim()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-bem-warm px-4 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral/40"
                >
                  {saving ? (
                    <LoaderCircle
                      className="h-3.5 w-3.5 animate-spin"
                      strokeWidth={2}
                    />
                  ) : (
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                  )}
                  Post comment
                </button>
              </div>

              {error ? (
                <p
                  role="alert"
                  className="rounded-xl border border-coral/20 bg-bem-warm-soft px-3 py-2 text-xs leading-relaxed text-bronze"
                >
                  {error}
                </p>
              ) : null}

              {success ? (
                <p
                  role="status"
                  className="rounded-xl border border-teal/20 bg-bem-cool-soft px-3 py-2 text-xs leading-relaxed text-teal"
                >
                  {success}
                </p>
              ) : null}
            </form>
          </section>

          <section className="px-5 py-5 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-bronze">
                All comments
              </p>
              <span className="rounded-full bg-sand px-2.5 py-1 text-[10px] font-semibold text-bronze tabular-nums">
                {reviews.length}
              </span>
            </div>

            {reviews.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-line bg-white/60 px-4 py-8 text-center">
                <UserRound
                  className="mx-auto h-6 w-6 text-muted/60"
                  strokeWidth={1.6}
                />
                <p className="mt-2 text-sm font-medium text-ink">
                  No crew notes yet
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Be the first to add context for this supplier.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {reviews.map((review) => (
                  <ReviewItem key={String(review.id)} review={review} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function ReviewItem({ review }: { review: Review }) {
  const warning = isWarningComment(review.comment);
  const rating = review.rating;

  return (
    <article
      className={`rounded-2xl border px-4 py-3.5 ${
        warning
          ? "border-[#E8C9B6] bg-[#FBF1E8]"
          : "border-line bg-white"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
              warning
                ? "bg-[#F1D6C6] text-[#8A4B25]"
                : "bg-sand text-bronze"
            }`}
          >
            <UserRound className="h-3 w-3" strokeWidth={1.8} />
            {getReviewAuthorName(review)}
          </span>
          {warning ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A15C2B]">
              <TriangleAlert className="h-3 w-3" strokeWidth={1.9} />
              Warning
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {typeof rating === "number" ? (
            <span
              className="inline-flex items-center gap-0.5"
              aria-label={`${rating} out of 5`}
            >
              {Array.from({ length: 5 }).map((_, index) => (
                <Star
                  key={index}
                  className={`h-3 w-3 ${
                    index < rating
                      ? warning
                        ? "fill-coral text-coral"
                        : "fill-amber text-amber"
                      : "text-line"
                  }`}
                  strokeWidth={1.6}
                />
              ))}
            </span>
          ) : null}
          <span className="text-[10px] text-muted/60">
            {formatReviewDate(review.created_at)}
          </span>
        </div>
      </div>

      <p
        className={`mt-2 whitespace-pre-line text-sm leading-relaxed ${
          warning ? "text-[#8A4B25]" : "text-muted"
        }`}
      >
        {review.comment}
      </p>
    </article>
  );
}
