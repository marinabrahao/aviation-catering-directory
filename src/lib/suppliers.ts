import { sortReviews } from "@/lib/reviews";
import { sanitizeDirectoryText } from "@/lib/sanitize";
import { supabase } from "@/lib/supabase";
import type { Review, Supplier } from "@/lib/types";

export const REGION_OPTIONS = [
  { value: "all", label: "All" },
  { value: "North America", label: "North America" },
  { value: "Caribbean & South America", label: "Caribbean & South America" },
  { value: "Europe", label: "Europe" },
  { value: "Middle East & Africa", label: "Middle East & Africa" },
  { value: "Asia-Pacific", label: "Asia-Pacific" },
] as const;

export type RegionFilter = (typeof REGION_OPTIONS)[number]["value"];

function normalizeCodeList(
  value: string[] | string | null | undefined,
): string[] {
  const raw: string[] = [];

  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === "string") {
        raw.push(...item.split(/[,;·|\s]+/));
      }
    }
  } else if (typeof value === "string") {
    raw.push(...value.split(/[,;·|\s]+/));
  }

  return Array.from(
    new Set(
      raw
        .map((code) => code.trim().toUpperCase())
        .filter((code) => code.length > 0),
    ),
  );
}

export function normalizeIcaoCodes(value: Supplier["icao_codes"]): string[] {
  return normalizeCodeList(value);
}

export function normalizeIataCodes(value: Supplier["iata_codes"]): string[] {
  return normalizeCodeList(value);
}

export function normalizeRegion(value: string | null | undefined): string {
  const region = String(value ?? "").trim().toLowerCase();

  if (!region) {
    return "";
  }

  if (region.includes("north america")) {
    return "North America";
  }

  if (region.includes("caribbean") || region.includes("south america")) {
    return "Caribbean & South America";
  }

  if (region.includes("europe")) {
    return "Europe";
  }

  if (region.includes("middle east") || region.includes("africa")) {
    return "Middle East & Africa";
  }

  if (region.includes("asia") || region.includes("pacific")) {
    return "Asia-Pacific";
  }

  return "";
}

export function getSupplierReviews(supplier: Supplier): Review[] {
  if (!Array.isArray(supplier.reviews)) {
    return [];
  }

  return sortReviews(
    supplier.reviews.filter(
      (review): review is Review =>
        Boolean(review) &&
        typeof review === "object" &&
        typeof (review as Review).comment === "string" &&
        (review as Review).comment.trim().length > 0,
    ),
  );
}

export function getReviewCount(supplier: Supplier): number {
  if (Array.isArray(supplier.reviews)) {
    return getSupplierReviews(supplier).length;
  }

  const direct =
    supplier.review_count ?? supplier.reviews_count ?? supplier.notes_count;

  if (typeof direct === "number" && Number.isFinite(direct)) {
    return Math.max(0, Math.trunc(direct));
  }

  if (Array.isArray(supplier.notes)) {
    return supplier.notes.length;
  }

  return 0;
}

export function getLatestReview(supplier: Supplier): Review | null {
  return getSupplierReviews(supplier)[0] ?? null;
}

export function getSupplierNoteText(supplier: Supplier): string {
  const parts: string[] = [];

  if (
    typeof supplier.note_content === "string" &&
    supplier.note_content.trim()
  ) {
    parts.push(supplier.note_content.trim());
  }

  if (typeof supplier.notes === "string" && supplier.notes.trim()) {
    parts.push(supplier.notes.trim());
  }

  if (
    typeof supplier.operational_note === "string" &&
    supplier.operational_note.trim()
  ) {
    parts.push(supplier.operational_note.trim());
  }

  return parts.join(" ");
}

export function sortSuppliers(suppliers: Supplier[]): Supplier[] {
  return [...suppliers].sort((a, b) => {
    const featuredDifference =
      Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured));

    if (featuredDifference !== 0) {
      return featuredDifference;
    }

    return (a.name ?? "").localeCompare(b.name ?? "", "en", {
      sensitivity: "base",
    });
  });
}

function normalizePhoneDigits(value: string | null | undefined): string {
  return String(value ?? "").replace(/\D/g, "");
}

function stripLeadingCountryCode(digits: string): string {
  return digits.length > 10 && digits.startsWith("1")
    ? digits.slice(1)
    : digits;
}

export function matchesSupplierSearch(
  supplier: Supplier,
  query: string,
): boolean {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return true;
  }

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const phoneDigits = stripLeadingCountryCode(
    normalizePhoneDigits(supplier.phone),
  );

  const haystack = [
    supplier.name,
    supplier.city,
    supplier.country,
    supplier.region,
    supplier.email,
    getSupplierNoteText(supplier),
    ...getSupplierReviews(supplier).map((review) => review.comment),
    ...normalizeIcaoCodes(supplier.icao_codes),
    ...normalizeIataCodes(supplier.iata_codes),
  ]
    .filter(
      (value): value is string =>
        typeof value === "string" && value.length > 0,
    )
    .join(" ")
    .toLowerCase();

  return tokens.every((token) => {
    if (haystack.includes(token)) {
      return true;
    }

    const tokenDigits = stripLeadingCountryCode(normalizePhoneDigits(token));
    return tokenDigits.length >= 3 && phoneDigits.includes(tokenDigits);
  });
}

const CONTACT_FIELDS = ["phone", "email", "website", "whatsapp"] as const;

export function hasSupplierContactInfo(supplier: Supplier): boolean {
  return CONTACT_FIELDS.some((field) => {
    const value = supplier[field as keyof Supplier];
    return typeof value === "string" && value.trim().length > 0;
  });
}

export function isPlaceholderSupplierTitle(supplier: Supplier): boolean {
  const title = typeof supplier.name === "string" ? supplier.name.trim() : "";
  return /(station|logistics|fbo|advisory|customs)\s*note\s*$/i.test(title);
}

export function isValidSupplier(supplier: Supplier): boolean {
  const name = typeof supplier.name === "string" ? supplier.name.trim() : "";

  if (!name) {
    return false;
  }

  // A row stays visible when it has actionable contact details OR real crew
  // note content. Contactless-but-real entries (e.g., the Lisbon hotel/caterer
  // rows and the Cascais aerodrome station note, which carry crew notes but no
  // phone/email) must remain searchable — dropping them is what made "lisbon"
  // return zero results. Truly empty shells (no contact AND no note text) are
  // still filtered out.
  return (
    hasSupplierContactInfo(supplier) ||
    getSupplierNoteText(supplier).trim().length > 0
  );
}

export async function fetchSuppliers(): Promise<Supplier[]> {
  if (!supabase) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
    );
  }

  // Supabase caps a single .select() at 1,000 rows, so fetch every page with
  // .range() batches to guarantee no suppliers or reviews are ever cut off.
  const PAGE_SIZE = 1000;
  const allSuppliers: Supplier[] = [];
  const allReviews: Review[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .order("is_featured", { ascending: false, nullsFirst: false })
      .order("name", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      throw new Error(error.message);
    }

    const page = (data ?? []) as Supplier[];
    allSuppliers.push(...page);

    if (page.length < PAGE_SIZE) {
      break;
    }
  }

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("reviews")
      .select("id,supplier_id,author_name,comment,rating,created_at")
      .order("created_at", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      console.warn(`Could not load community reviews: ${error.message}`);
      break;
    }

    const page = (data ?? []) as Review[];
    allReviews.push(...page);

    if (page.length < PAGE_SIZE) {
      break;
    }
  }

  const reviewsBySupplier = new Map<string, Review[]>();

  for (const review of allReviews) {
    const key = String(review.supplier_id);
    const current = reviewsBySupplier.get(key) ?? [];
    current.push(review);
    reviewsBySupplier.set(key, current);
  }

  return sortSuppliers(
    allSuppliers
      .map((supplier) => ({
        ...supplier,
        note_content:
          typeof supplier.note_content === "string"
            ? sanitizeDirectoryText(supplier.note_content)
            : supplier.note_content,
        reviews: sortReviews(
          reviewsBySupplier.get(String(supplier.id)) ?? [],
        ).map((review) => ({
          ...review,
          comment: sanitizeDirectoryText(review.comment),
        })),
      }))
      .filter(isValidSupplier),
  );
}

export function getSupplierSubtitle(supplier: Supplier): string {
  return [supplier.city, supplier.country, supplier.phone]
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter((value) => value.length > 0)
    .join(" · ");
}

export function getWebsiteHref(website: string): string {
  const trimmed = website.trim();

  if (!trimmed) {
    return "";
  }

  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function getPhoneHref(phone: string): string {
  const normalized = phone.trim().replace(/[^\d+]/g, "");
  return `tel:${normalized || phone.trim()}`;
}

export function formatSupplierContact(supplier: Supplier): string {
  const icaoCodes = normalizeIcaoCodes(supplier.icao_codes);
  const iataCodes = normalizeIataCodes(supplier.iata_codes);
  const location = [supplier.city, supplier.country]
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter((value) => value.length > 0)
    .join(" · ");

  const lines = [
    supplier.name,
    icaoCodes.length > 0 ? `ICAO: ${icaoCodes.join(" · ")}` : "",
    iataCodes.length > 0 ? `IATA: ${iataCodes.join(" · ")}` : "",
    location,
    supplier.phone ? `Phone: ${supplier.phone.trim()}` : "",
    supplier.email ? `Email: ${supplier.email.trim()}` : "",
    supplier.website ? `Website: ${getWebsiteHref(supplier.website)}` : "",
  ];

  return lines.filter((line) => line.length > 0).join("\n");
}

export function isPermissionError(message: string): boolean {
  return /permission denied|row-level security|insufficient privilege|not authorized/i.test(
    message,
  );
}
