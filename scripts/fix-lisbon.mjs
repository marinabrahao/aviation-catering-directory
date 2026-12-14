// One-time script: ensure Lisbon (LPPT / LIS) rows exist in Supabase with the
// full Cascais-linked code set (LPPT + LPCS / LIS + CAT).
// Uses @supabase/supabase-js and .env.local (public anon key).
//
// NOTE: the anon key can INSERT but UPDATE may be denied by database grants.
// If an update is denied, the script prints the exact SQL to run once in the
// Supabase SQL editor, then re-run this script to finish the repair.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = readFileSync(".env.local", "utf8");
const supabaseUrl = env.match(/NEXT_PUBLIC_SUPABASE_URL=(.+)/)?.[1]?.trim();
const supabaseKey = env.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.+)/)?.[1]?.trim();

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase credentials in .env.local.");
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false },
});

const SELECT_FIELDS =
  "id,name,city,country,region,icao_codes,iata_codes,entry_type,note_content,phone,email,website";

const CANONICAL_ROWS = [
  {
    name: "José Bengalo",
    city: "Lisbon",
    country: "Portugal",
    region: "Europe",
    icao_codes: ["LPPT", "LPCS"],
    iata_codes: ["LIS", "CAT"],
    entry_type: "supplier",
    note_content:
      "Praised by corporate aviation crews for reliable inflight catering in Lisbon (LPPT) and Cascais (LPCS).",
  },
  {
    name: "Four Seasons Hotel Ritz Lisbon",
    city: "Lisbon",
    country: "Portugal",
    region: "Europe",
    icao_codes: ["LPPT", "LPCS"],
    iata_codes: ["LIS", "CAT"],
    entry_type: "supplier",
    note_content:
      "Recommended hotel dining option for private aviation catering out of Lisbon (LPPT).",
  },
];

function hasCodes(row, canonical) {
  const icao = (row.icao_codes ?? []).map(String).map((v) => v.toUpperCase());
  const iata = (row.iata_codes ?? []).map(String).map((v) => v.toUpperCase());
  return (
    icao.includes("LPPT") &&
    icao.includes("LPCS") &&
    iata.includes("LIS") &&
    iata.includes("CAT")
  );
}

function matchesCanonical(row, canonical) {
  const n = String(row.name ?? "").toLowerCase();
  const w = canonical.name.toLowerCase();

  if (w.includes("bengalo") && n.includes("bengalo")) {
    return true;
  }

  if (w.includes("four seasons") && n.includes("four seasons")) {
    return true;
  }

  return n === w || n.includes(w) || w.includes(n);
}

// --- Step 1: find any rows for Lisbon / José Bengalo / Four Seasons (Lisbon) ---
const { data: cityRows, error: cityError } = await supabase
  .from("suppliers")
  .select(SELECT_FIELDS)
  .ilike("city", "%Lisbon%");

if (cityError) {
  throw new Error(`Could not query Lisbon rows: ${cityError.message}`);
}

console.log(
  `Found ${(cityRows ?? []).length} existing row(s) matching city "Lisbon".`,
);

let inserted = 0;
let updated = 0;
let denied = false;

for (const canonical of CANONICAL_ROWS) {
  const match = (cityRows ?? []).find((row) =>
    matchesCanonical(row, canonical),
  );

  if (!match) {
    // --- Step 2: missing -> insert ---
    const { data: insertedRows, error: insertError } = await supabase
      .from("suppliers")
      .insert(canonical)
      .select();

    if (insertError) {
      console.error(
        `INSERT failed for ${canonical.name}: ${insertError.message}`,
      );
      process.exitCode = 1;
      continue;
    }

    inserted += 1;
    console.log(
      `INSERTED ${canonical.name}:`,
      JSON.stringify(insertedRows, null, 2),
    );
    continue;
  }

  // --- Step 3: existing -> update to canonical values (preserve contact/notes) ---
  const needsName = String(match.name ?? "") !== canonical.name;
  const needsCodes = !hasCodes(match, canonical);
  const needsFields =
    String(match.city ?? "") !== canonical.city ||
    String(match.country ?? "") !== canonical.country ||
    String(match.region ?? "") !== canonical.region ||
    String(match.entry_type ?? "") !== canonical.entry_type;

  if (!needsName && !needsCodes && !needsFields) {
    console.log(`UP-TO-DATE (no change needed): ${match.name} [${match.city}]`);
    continue;
  }

  const { error: updateError } = await supabase
    .from("suppliers")
    .update({
      name: canonical.name,
      city: canonical.city,
      country: canonical.country,
      region: canonical.region,
      icao_codes: canonical.icao_codes,
      iata_codes: canonical.iata_codes,
      entry_type: canonical.entry_type,
    })
    .eq("id", match.id);

  if (updateError) {
    denied = true;
    console.error(
      `UPDATE DENIED for ${match.name} [${match.city}] (id ${match.id}): ${updateError.message}`,
    );
    continue;
  }

  updated += 1;
  console.log(`UPDATED ${match.name} -> ${canonical.name} [${canonical.city}]`);
}

// --- Step 4: print the exact rows as they are now in Supabase ---
const { data: finalRows, error: finalError } = await supabase
  .from("suppliers")
  .select(SELECT_FIELDS)
  .ilike("city", "%Lisbon%");

if (finalError) {
  throw new Error(`Could not read final rows: ${finalError.message}`);
}

console.log("\n=== EXACT ROWS IN SUPABASE (Lisbon) ===");
console.log(JSON.stringify(finalRows, null, 2));
console.log(
  `\nSummary: inserted=${inserted} updated=${updated} total Lisbon rows=${(finalRows ?? []).length}`,
);

if (denied) {
  console.log(
    "\nUPDATE was restricted for the anon key. Run this in the Supabase SQL editor, then re-run `node scripts/fix-lisbon.mjs`:",
  );
  console.log("  grant update on table public.suppliers to anon;");
  console.log(
    '  drop policy if exists "Public update access for suppliers" on public.suppliers;',
  );
  console.log(
    '  create policy "Public update access for suppliers" on public.suppliers for update to anon using (true) with check (true);',
  );
}