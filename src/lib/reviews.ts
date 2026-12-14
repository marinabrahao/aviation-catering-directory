import { sanitizeDirectoryText } from "@/lib/sanitize";
import { supabase } from "@/lib/supabase";
import type { Review } from "@/lib/types";

export const ANONYMOUS_AUTHOR = "Anonymous Crew";

export function getReviewAuthorName(review: Review): string {
  const name =
    typeof review.author_name === "string" ? review.author_name.trim() : "";

  return name || ANONYMOUS_AUTHOR;
}

export function isWarningComment(comment: string): boolean {
  return /^\s*(warning|blacklist)\b/i.test(comment.trim());
}

export function formatReviewDate(value?: string | null): string {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function sortReviews(reviews: Review[]): Review[] {
  return [...reviews].sort((left, right) => {
    const leftTime = left.created_at ? new Date(left.created_at).getTime() : 0;
    const rightTime = right.created_at
      ? new Date(right.created_at).getTime()
      : 0;

    return rightTime - leftTime;
  });
}

export type CreateReviewInput = {
  supplierId: string | number;
  authorName?: string;
  comment: string;
  rating?: number | null;
};

export async function createReview(
  input: CreateReviewInput,
): Promise<Review> {
  if (!supabase) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
    );
  }

  const comment = sanitizeDirectoryText(input.comment.trim());

  if (!comment) {
    throw new Error("Write a comment before posting.");
  }

  const authorName = input.authorName?.trim() || ANONYMOUS_AUTHOR;
  const rating =
    typeof input.rating === "number" &&
    input.rating >= 1 &&
    input.rating <= 5
      ? Math.round(input.rating)
      : null;

  const { data, error } = await supabase
    .from("reviews")
    .insert({
      supplier_id: input.supplierId,
      author_name: authorName,
      comment,
      rating,
    })
    .select("id,supplier_id,author_name,comment,rating,created_at")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as Review;
}
