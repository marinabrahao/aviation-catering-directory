// One-time script: add Cascais (LPCS/CAT) station entry and link Lisbon
// (LPPT/LIS) airport codes onto existing Lisbon rows. Uses @supabase/supabase-js
// and .env.local (public anon key).
//
// Note on permissions: the anon key can INSERT but UPDATE may be denied by
// the database grants. If updates fail, the script prints the exact SQL to
// run once in the Supabase SQL editor, after which you can re-run this script.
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

const CASCAIS_ENTRY = {
  name: "Cascais / Tires Aerodrome — Station Note",
  city: "Cascais",
  country: "Portugal",
  region: "Europe",
  icao_codes: ["LPCS", "LPPT"],
  iata_codes: ["CAT", "LIS"],
  entry_type: "station_note",
  note_content:
    "Cascais Municipal Aerodrome (LPCS / CAT). Lisbon-area private aviation caterers (José Bengalo, Four Seasons Lisbon) and local Estoril/Cascais hotel & restaurant catering options serve LPCS and LPPT.",
};

function uniqueList(values) {
  return [
    ...new Set(
      (Array.isArray(values) ? values : [])
        .map((value) => String(value).trim().toUpperCase())
        .filter(Boolean),
    ),
  ];
}

// ---- 1. Cascais station entry ----
const { data: cascaisExisting, error: cascaisError } = await supabase
  .from("suppliers")
  .select("id,name,city")
  .ilike("city", "%Cascais%");

if (cascaisError) {
  console.error("Could not check for existing Cascais rows:", cascaisError.message);
  process.exit(1);
}

if (cascaisExisting.length === 0) {
  const { data: inserted, error: insertError } = await supabase
    .from("suppliers")
    .insert(CASCAIS_ENTRY)
    .select();

  if (insertError) {
    console.error("Cascais insert failed:", insertError.message);
    process.exit(1);
  }

  console.log(
    "INSERTED Cascais station entry:",
    JSON.stringify(
      inserted.map((row) => ({
        id: row.id,
        name: row.name,
        city: row.city,
        icao_codes: row.icao_codes,
        iata_codes: row.iata_codes,
      })),
      null,
      2,
    ),
  );
} else {
  console.log(
    "Cascais entry already exists — no insert. Existing rows:",
    cascaisExisting.map((row) => `${row.name} [${row.city}]`).join("; "),
  );
}

// ---- 2. Link Lisbon rows to LPCS/LPPT and CAT/LIS ----
const { data: lisbonRows, error: lisbonError } = await supabase
  .from("suppliers")
  .select("id,name,city,icao_codes,iata_codes")
  .ilike("city", "Lisbon%");

if (lisbonError) {
  console.error("Could not load Lisbon rows:", lisbonError.message);
  process.exit(1);
}

console.log(`\nFound ${lisbonRows.length} Lisbon row(s).`);

let updated = 0;
let denied = false;

for (const row of lisbonRows) {
  const existingIcao = uniqueList(row.icao_codes ?? []);
  const existingIata = uniqueList(row.iata_codes ?? []);
  const icao = uniqueList([...existingIcao, "LPCS", "LPPT"]);
  const iata = uniqueList([...existingIata, "CAT", "LIS"]);

  if (
    JSON.stringify(icao) === JSON.stringify(existingIcao) &&
    JSON.stringify(iata) === JSON.stringify(existingIata)
  ) {
    console.log(`SKIP (already linked): ${row.name} [${row.city}]`);
    continue;
  }

  const { error: updateError } = await supabase
    .from("suppliers")
    .update({ icao_codes: icao, iata_codes: iata })
    .eq("id", row.id);

  if (updateError) {
    denied = true;
    console.error(
      `UPDATE DENIED for ${row.name} [${row.city}]: ${updateError.message}`,
    );
  } else {
    updated += 1;
    console.log(
      `UPDATED: ${row.name} [${row.city}] icao=${icao.join(",")} iata=${iata.join(",")}`,
    );
  }
}

console.log(`\nLisbon rows updated: ${updated}/${lisbonRows.length}`);

if (denied) {
  console.log(
    "\nUPDATE is restricted for the anon key. Run this in the Supabase SQL editor, then re-run this script:",
  );
  console.log("  grant update on table public.suppliers to anon;");
  console.log(
    "If Row Level Security is enabled on suppliers, also add an update policy:",
  );
  console.log(
    '  drop policy if exists "Public update access for suppliers" on public.suppliers;',
  );
  console.log(
    '  create policy "Public update access for suppliers" on public.suppliers for update to anon using (true) with check (true);',
  );
}