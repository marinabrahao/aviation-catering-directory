// scripts/sync-all-updates.mjs
// Synchronizes master-directory.txt (every supplier + station note) into the
// live Supabase `suppliers` table, then applies the canonical Lisbon
// (LPPT/LPCS, LIS/CAT) and Cascais (LPCS/CAT) overrides.
// - Updates rows whose city/country/region/codes/contacts/notes are out of
//   date or missing.
// - Inserts entries that are missing.
// - Applies GDPR sanitization (sanitizeDirectoryText) to every note written,
//   so no personal crew names or accusatory labels enter the database.
// - Supports --dry-run to preview without writing.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import {
  parseDirectory,
  findSupplierMatch,
  findStationMatch,
  normalizeName,
} from "./import-master-directory.mjs";
import { sanitizeDirectoryText } from "./sanitize-text.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(SCRIPT_DIR, "..");
const MASTER_PATH = join(PROJECT_ROOT, "master-directory.txt");
const ENV_PATH = join(PROJECT_ROOT, ".env.local");

const env = readFileSync(ENV_PATH, "utf8");
const supabaseUrl = env.match(/NEXT_PUBLIC_SUPABASE_URL=(.+)/)?.[1]?.trim();
const supabaseKey = env.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.+)/)?.[1]?.trim();

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase credentials in .env.local.");
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false },
});

// Optional service-role writer (same pattern as sanitize-directory.mjs):
// if SUPABASE_SERVICE_ROLE_KEY is present in .env.local, writes bypass the
// anon UPDATE grant — otherwise the anon client is used for everything.
const serviceKey = env.match(/SUPABASE_SERVICE_ROLE_KEY=(.+)/)?.[1]?.trim();
const writer =
  serviceKey
    ? createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
    : supabase;

console.log(
  `Writer client: ${serviceKey ? "service role" : "anon (UPDATE may be denied)"}`,
);

const dryRun = process.argv.includes("--dry-run");
const PAGE_SIZE = 1000;

// Canonical Lisbon / Cascais entries (user-approved specs).
const CANONICALS = [
  {
    matchName: "bengalo",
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
    matchName: "four seasons",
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
  {
    matchName: "cascais",
    name: "Cascais / Tires Aerodrome — Station Note",
    city: "Cascais",
    country: "Portugal",
    region: "Europe",
    icao_codes: ["LPCS", "LPPT"],
    iata_codes: ["CAT", "LIS"],
    entry_type: "station_note",
    note_content:
      "Cascais Municipal Aerodrome (LPCS / CAT). Lisbon-area private aviation caterers (José Bengalo, Four Seasons Lisbon) and local Estoril/Cascais hotel & restaurant catering options serve LPCS and LPPT.",
  },
];

async function fetchAllSuppliers() {
  const rows = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      throw new Error(error.message);
    }

    const page = data ?? [];
    rows.push(...page);

    if (page.length < PAGE_SIZE) {
      break;
    }
  }

  return rows;
}

function arraysEqual(left, right) {
  return JSON.stringify(left ?? []) === JSON.stringify(right ?? []);
}

// Never clear non-empty crew notes; prefer the (sanitized) incoming note,
// fall back to the existing note when the incoming one is empty, and avoid
// duplicating text that is already present.
function noteFor(existingNote, incomingNote) {
  const current = sanitizeDirectoryText(existingNote ?? "");
  const incoming = sanitizeDirectoryText(incomingNote ?? "");

  if (incoming.length === 0) {
    return current;
  }

  if (current.length === 0) {
    return incoming;
  }

  // If the incoming note is already covered by the existing note, keep it
  // (this also keeps re-runs idempotent).
  if (current.includes(incoming.slice(0, 40))) {
    return current;
  }

  return incoming;
}

function buildPayloadDiff(row, payload) {
  const fields = [];

  const candidates = [
    ["name", row.name, payload.name],
    ["entry_type", row.entry_type, payload.entry_type],
    ["city", row.city, payload.city],
    ["country", row.country, payload.country],
    ["region", row.region, payload.region],
    ["phone", row.phone, payload.phone],
    ["email", row.email, payload.email],
    ["website", row.website, payload.website],
  ];

  for (const [key, before, after] of candidates) {
    if (String(before ?? "").trim() !== String(after ?? "").trim()) {
      fields.push({
        key,
        before: String(before ?? ""),
        after: String(after ?? ""),
      });
    }
  }

  const noteBefore = sanitizeDirectoryText(row.note_content ?? "");
  const noteAfter = noteFor(row.note_content, payload.note_content);

  if (noteBefore !== noteAfter) {
    fields.push({ key: "note_content", before: noteBefore, after: noteAfter });
  }

  if (!arraysEqual(row.icao_codes, payload.icao_codes)) {
    fields.push({
      key: "icao_codes",
      before: JSON.stringify(row.icao_codes ?? []),
      after: JSON.stringify(payload.icao_codes ?? []),
    });
  }

  if (!arraysEqual(row.iata_codes, payload.iata_codes)) {
    fields.push({
      key: "iata_codes",
      before: JSON.stringify(row.iata_codes ?? []),
      after: JSON.stringify(payload.iata_codes ?? []),
    });
  }

  return fields;
}

// ---- Main ----
const masterText = readFileSync(MASTER_PATH, "utf8");
const parsed = parseDirectory(masterText);
console.log(
  `Parsed ${parsed.suppliers.length} suppliers and ${parsed.stationNotes.length} station notes from master-directory.txt.`,
);

const existing = await fetchAllSuppliers();
const existingByName = new Map();
for (const row of existing) {
  const key = normalizeName(row.name);
  if (!existingByName.has(key)) existingByName.set(key, []);
  existingByName.get(key).push(row);
}
console.log(
  `Fetched ${existing.length} existing rows (paginated, ${PAGE_SIZE}/page).`,
);

const updates = [];
const inserts = [];
const skippedLisbon = [];
let unchanged = 0;

const isLisbonRow = (entry) =>
  String(entry.city ?? "").toLowerCase().trim().startsWith("lisbon");

for (const entry of parsed.suppliers) {
  if (isLisbonRow(entry)) {
    // Lisbon entries are driven by the canonical specs below (they also carry
    // the LPCS/CAT codes that the master header does not).
    skippedLisbon.push(entry.name);
    continue;
  }

  const payload = {
    ...entry,
    note_content: sanitizeDirectoryText(entry.note_content ?? ""),
  };
  const match = findSupplierMatch(entry, existing, existingByName);

  if (!match) {
    inserts.push({ type: "supplier", payload });
    continue;
  }

  const fields = buildPayloadDiff(match, payload);

  if (fields.length === 0) {
    unchanged += 1;
  } else {
    updates.push({
      id: match.id,
      name: match.name,
      city: match.city,
      type: "supplier",
      fields,
      payload,
    });
  }
}

for (const station of parsed.stationNotes) {
  const payload = {
    ...station,
    note_content: sanitizeDirectoryText(station.note_content ?? ""),
  };
  const match = findStationMatch(station, existing);

  if (!match) {
    inserts.push({ type: "station_note", payload });
    continue;
  }

  const fields = buildPayloadDiff(match, payload);

  if (fields.length === 0) {
    unchanged += 1;
  } else {
    updates.push({
      id: match.id,
      name: match.name,
      city: match.city,
      type: "station_note",
      fields,
      payload,
    });
  }
}

console.log(
  `\nPlan: ${updates.length} updates, ${inserts.length} inserts, ${unchanged} unchanged (${skippedLisbon.length} Lisbon entries handled by canonical specs).`,
);

async function executeWrites() {
  if (dryRun) {
    console.log("\n--- DRY RUN: planned updates ---");
    for (const u of updates) {
      console.log(`U ${u.type}: ${u.name} [${u.city}] (id ${u.id})`);
      for (const f of u.fields) {
        console.log(`    ${f.key}: "${f.before}" -> "${f.after}"`);
      }
    }
    console.log("\n--- DRY RUN: planned inserts ---");
    for (const ins of inserts) {
      console.log(
        `I ${ins.type}: ${ins.payload.name} [${ins.payload.city}] codes=${JSON.stringify(ins.payload.icao_codes)}/${JSON.stringify(ins.payload.iata_codes)} note="${(ins.payload.note_content ?? "").slice(0, 90)}"`,
      );
    }
    return;
  }

  for (const u of updates) {
    const updatePayload = {
      name: u.payload.name,
      entry_type: u.payload.entry_type,
      region: u.payload.region,
      city: u.payload.city,
      country: u.payload.country,
      phone: u.payload.phone ?? "",
      email: u.payload.email ?? "",
      website: u.payload.website ?? "",
      note_content: u.payload.note_content ?? "",
      icao_codes: u.payload.icao_codes ?? [],
      iata_codes: u.payload.iata_codes ?? [],
    };

    const { error } = await writer
      .from("suppliers")
      .update(updatePayload)
      .eq("id", u.id);

    if (error) {
      console.error(`UPDATE FAILED for ${u.name} [${u.city}]: ${error.message}`);
      throw new Error(error.message);
    }

    console.log(
      `UPDATED ${u.type}: ${updatePayload.name} [${updatePayload.city}] (id ${u.id})`,
    );
    for (const f of u.fields) {
      console.log(`    ${f.key}: "${f.before}" -> "${f.after}"`);
    }
  }

  for (const ins of inserts) {
    const { data, error } = await writer
      .from("suppliers")
      .insert(ins.payload)
      .select();

    if (error) {
      console.error(`INSERT FAILED for ${ins.payload.name}: ${error.message}`);
      throw new Error(error.message);
    }

    console.log(
      `INSERTED ${ins.type}: ${data?.[0]?.name} [${data?.[0]?.city}] (id ${data?.[0]?.id})`,
    );
  }
}

// ---- Canonical Lisbon / Cascais overrides ----
async function applyCanonicals() {
  for (const spec of CANONICALS) {
    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .or(`name.ilike.%${spec.matchName}%,city.ilike.%${spec.matchName}%`);

    if (error) {
      throw new Error(error.message);
    }

    // Only rows in the Lisbon / Cascais area may be claimed by a canonical
    // spec — a bare name match must never capture same-name businesses in
    // other cities (e.g. "Four Seasons" rows in Egypt, China, Maldives, Baku).
    const matches = (data ?? []).filter((row) => {
      const city = String(row.city ?? "").toLowerCase();
      const name = String(row.name ?? "").toLowerCase();
      const inLisbonArea =
        city.includes("lisbon") || city.includes("cascais");
      return inLisbonArea && name.includes(spec.matchName);
    });

    const payload = {
      name: spec.name,
      city: spec.city,
      country: spec.country,
      region: spec.region,
      icao_codes: spec.icao_codes,
      iata_codes: spec.iata_codes,
      entry_type: spec.entry_type,
      note_content: noteFor(matches[0]?.note_content, spec.note_content),
    };

    if (matches.length === 0) {
      if (dryRun) {
        console.log(`CANONICAL (dry) would insert: ${spec.name} [${spec.city}]`);
        continue;
      }

      const { data: inserted, error: insErr } = await writer
        .from("suppliers")
        .insert({ ...payload, is_featured: false })
        .select();

      if (insErr) {
        throw new Error(`Canonical insert ${spec.name}: ${insErr.message}`);
      }

      console.log(`CANONICAL INSERTED: ${inserted?.[0]?.name} (id ${inserted?.[0]?.id})`);
      continue;
    }

    for (const row of matches) {
      const fields = buildPayloadDiff(row, payload);

      if (fields.length === 0) {
        console.log(`CANONICAL OK (no change): ${row.name} [${row.city}]`);
        continue;
      }

      if (dryRun) {
        console.log(`CANONICAL (dry) would update: ${row.name} -> ${payload.name}`);
        for (const f of fields) {
          console.log(`    ${f.key}: "${f.before}" -> "${f.after}"`);
        }
        continue;
      }

      const { error: upErr } = await writer
        .from("suppliers")
        .update(payload)
        .eq("id", row.id);

      if (upErr) {
        throw new Error(`Canonical update ${payload.name}: ${upErr.message}`);
      }

      console.log(`CANONICAL UPDATED: ${row.name} -> ${payload.name} (id ${row.id})`);
    }
  }
}

// ---- Final summary ----
async function printSummary() {
  const finalRows = await fetchAllSuppliers();

  const byRegion = {};
  const byType = { supplier: 0, station_note: 0 };
  const emptyCity = [];
  const emptyRegion = [];

  for (const row of finalRows) {
    const region = String(row.region ?? "").trim() || "(blank)";
    byRegion[region] = (byRegion[region] ?? 0) + 1;
    byType[row.entry_type === "station_note" ? "station_note" : "supplier"] += 1;

    if (!String(row.city ?? "").trim()) {
      emptyCity.push(row.name);
    }

    if (!String(row.region ?? "").trim()) {
      emptyRegion.push(row.name);
    }
  }

  const { count: reviewCount } = await supabase
    .from("reviews")
    .select("*", { count: "exact", head: true });

  console.log("\n========== SYNC SUMMARY ==========");
  console.log("Suppliers rows by region:");
  for (const [region, count] of Object.entries(byRegion).sort()) {
    console.log(`  ${region}: ${count}`);
  }
  console.log(
    `By entry_type: supplier=${byType.supplier}, station_note=${byType.station_note}`,
  );
  console.log(`Reviews table total rows: ${reviewCount}`);

  if (emptyCity.length) {
    console.warn(`WARNING rows with empty city: ${emptyCity.join(", ")}`);
  }

  if (emptyRegion.length) {
    console.warn(`WARNING rows with empty region: ${emptyRegion.join(", ")}`);
  }
}

// ---- Run ----
await executeWrites();
await applyCanonicals();

if (!dryRun) {
  const { count } = await supabase
    .from("suppliers")
    .select("*", { count: "exact", head: true });
  console.log(`\nSuppliers table now has ${count} rows.`);
}

await printSummary();