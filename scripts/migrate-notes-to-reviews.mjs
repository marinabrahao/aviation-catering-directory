import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(SCRIPT_DIR, "..");
const ENV_PATH = join(PROJECT_ROOT, ".env.local");
const ANONYMOUS_AUTHOR = "Anonymous Crew";
const BATCH_SIZE = 50;

const env = readFileSync(ENV_PATH, "utf8");
const supabaseUrl = env
  .match(/NEXT_PUBLIC_SUPABASE_URL=(.+)/)?.[1]
  ?.trim();
const supabaseKey = env
  .match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.+)/)?.[1]
  ?.trim();

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase credentials in .env.local.");
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false },
});

const dryRun = process.argv.includes("--dry-run");

function cleanComment(value) {
  return String(value ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function dedupeKey(supplierId, comment) {
  return `${String(supplierId)}::${comment
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()}`;
}

function inferRating(comment) {
  const text = cleanComment(comment);

  if (
    /^\s*(warning|blacklist)\b/i.test(text) ||
    /\b(blacklist|avoid|negative review|do not use|don't use|not recommended|bad experience|beware)\b/i.test(
      text,
    )
  ) {
    return 1;
  }

  if (
    /\b(amazing|best|excellent|perfect|fantastic|outstanding|great experience|great service|passengers loved|super great|praised|strong reviews|highly recommend|100% recommend|recommend(?:ed)?)\b/i.test(
      text,
    )
  ) {
    return 5;
  }

  return null;
}

function isPermissionError(error) {
  return /permission denied|row-level security|insufficient privilege|not authorized/i.test(
    error?.message ?? "",
  );
}

const { data: suppliers, error: suppliersError } = await supabase
  .from("suppliers")
  .select("id,name,city,country,note_content,entry_type")
  .eq("entry_type", "supplier")
  .order("name", { ascending: true });

if (suppliersError) {
  throw new Error(`Could not read suppliers: ${suppliersError.message}`);
}

const supplierNotes = (suppliers ?? []).filter(
  (supplier) =>
    typeof supplier.note_content === "string" &&
    supplier.note_content.trim().length > 0,
);

const { data: existingReviews, error: existingError } = await supabase
  .from("reviews")
  .select("supplier_id,author_name,comment")
  .eq("author_name", ANONYMOUS_AUTHOR);

if (existingError) {
  throw new Error(
    `Could not read existing reviews. Run supabase/reviews.sql first: ${existingError.message}`,
  );
}

const existingKeys = new Set(
  (existingReviews ?? []).map((review) =>
    dedupeKey(review.supplier_id, review.comment),
  ),
);

const rows = [];
const skippedForDedupe = [];
const ratingCounts = { "1 star": 0, "5 stars": 0, neutral: 0 };

for (const supplier of supplierNotes) {
  const comment = cleanComment(supplier.note_content);

  if (!comment) {
    continue;
  }

  const key = dedupeKey(supplier.id, comment);

  if (existingKeys.has(key)) {
    skippedForDedupe.push(supplier.name);
    continue;
  }

  const rating = inferRating(comment);

  if (rating === 1) {
    ratingCounts["1 star"] += 1;
  } else if (rating === 5) {
    ratingCounts["5 stars"] += 1;
  } else {
    ratingCounts.neutral += 1;
  }

  rows.push({
    supplier_id: supplier.id,
    author_name: ANONYMOUS_AUTHOR,
    comment,
    rating,
  });
}

console.log(
  JSON.stringify(
    {
      supplier_notes_found: supplierNotes.length,
      existing_anonymous_comments: existingReviews?.length ?? 0,
      skipped_for_dedupe: skippedForDedupe.length,
      planned_inserts: rows.length,
      ratings: ratingCounts,
      sample: rows.slice(0, 3).map((row) => ({
        supplier_id: row.supplier_id,
        author_name: row.author_name,
        rating: row.rating,
        comment_preview: row.comment.slice(0, 120),
      })),
      dry_run: dryRun,
    },
    null,
    2,
  ),
);

if (dryRun) {
  console.log("Dry run only — no database writes performed.");
  process.exit(0);
}

let inserted = 0;

for (let index = 0; index < rows.length; index += BATCH_SIZE) {
  const batch = rows.slice(index, index + BATCH_SIZE);
  const { error } = await supabase.from("reviews").insert(batch);

  if (error) {
    if (isPermissionError(error)) {
      console.error(
        "INSERT permission denied for public.reviews. Run supabase/reviews.sql in the Supabase SQL editor, then re-run this script.",
      );
    }

    throw new Error(
      `Review insert failed (batch ${Math.floor(index / BATCH_SIZE) + 1}): ${error.message}`,
    );
  }

  inserted += batch.length;
  console.log(`Inserted ${inserted}/${rows.length} anonymous crew comments.`);
}

const { count: finalCount, error: finalError } = await supabase
  .from("reviews")
  .select("*", { count: "exact", head: true });

if (finalError) {
  console.warn(`Could not read final review count: ${finalError.message}`);
}

console.log(
  JSON.stringify(
    {
      inserted,
      skipped_for_dedupe: skippedForDedupe.length,
      total_reviews: finalCount ?? null,
      ratings: ratingCounts,
    },
    null,
    2,
  ),
);

process.exit(0);
