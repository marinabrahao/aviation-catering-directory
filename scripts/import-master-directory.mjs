import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(SCRIPT_DIR, "..");
const MASTER_PATH = join(PROJECT_ROOT, "master-directory.txt");
const ENV_PATH = join(PROJECT_ROOT, ".env.local");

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

const REGION_MAP = new Map([
  ["north america", "North America"],
  ["caribbean, central & south america", "Caribbean & South America"],
  ["caribbean & south america", "Caribbean & South America"],
  ["europe", "Europe"],
  ["middle east & africa", "Middle East & Africa"],
  ["asia-pacific", "Asia-Pacific"],
  ["asia pacific", "Asia-Pacific"],
]);

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(\+?\d[\d\s().-]{6,}\d)/;
const URL_TEST_RE =
  /https?:\/\/|(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+\.[a-z]{2,}/i;

const STATION_PREFIXES = [
  "note",
  "warning",
  "warnings",
  "blacklist",
  "advisory",
  "recommendation",
  "restaurants:",
  "restaurants & cafes",
  "restaurant option",
  "restaurant options",
  "restaurants mentioned",
  "hotels:",
  "hotels & restaurants",
  "hotel option",
  "gourmet / provisioning",
  "raffles hotel",
  "cpcs",
  "steakhouses",
  "provisioning",
  "important",
  "cold-chain",
  "contact card",
  "local handler",
  "local private chef",
  "local restaurant",
  "requested",
  "additional",
  "direct provider",
  "vip catering",
  "vvip",
  "catering/hotel",
  "fiji water",
  "kid-friendly",
  "dry cleaning",
  "ordering via handler",
  "experience also asked",
  "contact info also asked",
  "highflight",
  "firsthand insight",
  "restaurant pickup",
  "hotel and catering",
  "four seasons dubai",
  "additional eggd",
  "additional catering",
  "additional restaurant",
  "asked for options",
  "none named",
  "private chef",
  "hotel option",
  "kbed option",
  "5-star",
  "london bakeries",
  "rome hotels",
  "white plains",
  "navegantes (sbnf)",
  "guangzhou (zggg):",
  "viola, on air, and high flying",
  "hobart:",
];

function clean(value) {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function norm(value) {
  return clean(value).toLowerCase();
}

export function normalizeName(value) {
  return norm(value)
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(and|or|the)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function startsWithStationPrefix(value) {
  const lower = clean(value).toLowerCase();
  return STATION_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

function isStationEntry(text) {
  if (startsWithStationPrefix(text)) {
    return true;
  }

  return (
    /^\(/.test(text) &&
    /(requested|no specific vendor|asked about|options|insight|recommendations|none named|direct provider)/i.test(
      text,
    )
  );
}

function isPermissionError(error) {
  return /permission denied|row-level security|insufficient privilege|not authorized/i.test(
    error?.message ?? "",
  );
}

const COUNTRY_HINTS = [
  [/^(anchorage|austin|baltimore|boston|broomfield|chicago|dallas|denver|detroit|heber city|honolulu|houston|idaho|las vegas|los angeles|maui|miami|milwaukee|morgantown|nantucket|new orleans|new york|san francisco|seattle|wilmington|williston)/i, "United States"],
  [/^(calgary|kitchener|montreal)/i, "Canada"],
  [/^(san luis potosí|cabo san lucas|mexico city)/i, "Mexico"],
  [/^costa rica/i, "Costa Rica"],
  [/^bogotá/i, "Colombia"],
  [/^brazil/i, "Brazil"],
  [/^buenos aires/i, "Argentina"],
  [/^dominic/i, "Dominican Republic"],
  [/^lima/i, "Peru"],
  [/^nassau/i, "Bahamas"],
  [/^panama city/i, "Panama"],
  [/^quito/i, "Ecuador"],
  [/^san cristóbal/i, "Ecuador"],
  [/^santiago/i, "Chile"],
  [/^são paulo/i, "Brazil"],
  [/^st\. kitts/i, "Saint Kitts and Nevis"],
  [/^st\. thomas/i, "U.S. Virgin Islands"],
  [/^tortola/i, "British Virgin Islands"],
  [/^trinidad/i, "Trinidad and Tobago"],
  [/^antigua/i, "Antigua and Barbuda"],
  [/^barbados/i, "Barbados / Sint Maarten"],
  [/^london area/i, "United Kingdom"],
  [/^milan area/i, "Italy"],
  [/^naples/i, "Italy"],
  [/^paris/i, "France"],
  [/^corsica/i, "France"],
  [/^dundee/i, "United Kingdom"],
  [/^cyprus/i, "Cyprus"],
  [/^tbilisi/i, "Georgia"],
  [/^teesside/i, "United Kingdom"],
  [/^luxembourg/i, "Luxembourg"],
  [/^bahrain/i, "Bahrain"],
  [/^jordan/i, "Jordan"],
  [/^kenya/i, "Kenya"],
  [/^seychelles/i, "Seychelles"],
  [/^hong kong/i, "Hong Kong"],
  [/^maldives/i, "Maldives"],
  [/^singapore/i, "Singapore"],
];

const COUNTRY_NAMES = [
  ["united states", "United States"], ["usa", "United States"],
  ["canada", "Canada"], ["mexico", "Mexico"], ["costa rica", "Costa Rica"],
  ["colombia", "Colombia"], ["brazil", "Brazil"], ["argentina", "Argentina"],
  ["dominican republic", "Dominican Republic"], ["peru", "Peru"],
  ["bahamas", "Bahamas"], ["panama", "Panama"], ["ecuador", "Ecuador"],
  ["chile", "Chile"], ["trinidad and tobago", "Trinidad and Tobago"],
  ["antigua and barbuda", "Antigua and Barbuda"], ["barbados", "Barbados"],
  ["sint maarten", "Sint Maarten"], ["saint kitts and nevis", "Saint Kitts and Nevis"],
  ["u.s. virgin islands", "U.S. Virgin Islands"], ["usvi", "U.S. Virgin Islands"],
  ["british virgin islands", "British Virgin Islands"], ["bvi", "British Virgin Islands"],
  ["netherlands", "Netherlands"], ["belgium", "Belgium"], ["greece", "Greece"],
  ["italy", "Italy"], ["spain", "Spain"], ["switzerland", "Switzerland"],
  ["united kingdom", "United Kingdom"], ["uk", "United Kingdom"], ["scotland", "United Kingdom"],
  ["norway", "Norway"], ["germany", "Germany"], ["turkey", "Turkey"],
  ["france", "France"], ["hungary", "Hungary"], ["moldova", "Moldova"],
  ["denmark", "Denmark"], ["cyprus", "Cyprus"], ["ireland", "Ireland"],
  ["croatia", "Croatia"], ["poland", "Poland"], ["finland", "Finland"],
  ["iceland", "Iceland"], ["czech republic", "Czech Republic"], ["austria", "Austria"],
  ["albania", "Albania"], ["montenegro", "Montenegro"], ["côte d’ivoire", "Côte d’Ivoire"],
  ["uae", "UAE"], ["united arab emirates", "UAE"], ["ethiopia", "Ethiopia"],
  ["bahrain", "Bahrain"], ["azerbaijan", "Azerbaijan"], ["congo", "Congo"],
  ["egypt", "Egypt"], ["south africa", "South Africa"], ["morocco", "Morocco"],
  ["senegal", "Senegal"], ["qatar", "Qatar"], ["botswana", "Botswana"],
  ["saudi arabia", "Saudi Arabia"], ["jordan", "Jordan"], ["kenya", "Kenya"],
  ["nigeria", "Nigeria"], ["angola", "Angola"], ["seychelles", "Seychelles"],
  ["israel", "Israel"], ["kazakhstan", "Kazakhstan"], ["indonesia", "Indonesia"],
  ["india", "India"], ["thailand", "Thailand"], ["china", "China"],
  ["australia", "Australia"], ["vietnam", "Vietnam"], ["hong kong", "Hong Kong"],
  ["malaysia", "Malaysia"], ["maldives", "Maldives"], ["singapore", "Singapore"],
  ["uzbekistan", "Uzbekistan"], ["japan", "Japan"], ["south korea", "South Korea"],
  ["mongolia", "Mongolia"], ["mx", "Mexico"],
];

function inferCountry(place) {
  const value = clean(place);

  for (const [pattern, country] of COUNTRY_HINTS) {
    if (pattern.test(value)) {
      return country;
    }
  }

  const lower = value.toLowerCase();
  const found = [];

  for (const [name, country] of COUNTRY_NAMES) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    if (new RegExp(`\\b${escaped}\\b`, "i").test(lower)) {
      found.push(country);
    }
  }

  return [...new Set(found)].join(" / ");
}


const CODE_STOP = new Set([
  "USVI",
  "BVI",
  "UAE",
  "UK",
  "USA",
  "MX",
  "DC",
  "PDF",
  "VIP",
  "FBO",
]);

function parseCityHeader(rawLine) {
  const text = clean(rawLine).replace(/^-\s+/, "");
  const codes = new Set();

  for (const match of text.matchAll(/\(([^)]*)\)/g)) {
    for (const token of match[1].split(/[^A-Z0-9]+/)) {
      if (/^[A-Z]{3,4}$/.test(token)) {
        codes.add(token);
      }
    }
  }

  for (const token of text.match(/\b[A-Z]{3,4}\b/g) ?? []) {
    if (!CODE_STOP.has(token)) {
      codes.add(token);
    }
  }

  const place = clean(text.replace(/\([^)]*\)/g, " "))
    .replace(/\s*[—–]\s*/g, " — ")
    .replace(/\s+([,;])/g, "$1")
    .trim();
  const codeList = [...codes];

  return {
    city: place || "Unknown",
    country: inferCountry(place),
    icao: codeList.filter((code) => code.length === 4),
    iata: codeList.filter((code) => code.length === 3),
  };
}


function parseRegion(line) {
  const cleaned = clean(line)
    .replace(/^[#*=:\-\s]+/, "")
    .replace(/[#*=:\-\s]+$/, "")
    .toLowerCase();

  return REGION_MAP.get(cleaned) ?? null;
}

const PREFIX_COUNTRY = new Map([
  ["tokyo", "Japan"],
  ["seoul", "South Korea"],
  ["guangzhou", "China"],
  ["sydney", "Australia"],
  ["cairns", "Australia"],
  ["hobart", "Australia"],
  ["bangalore", "India"],
]);

function resolveLocation(cityInfo, cityPrefix) {
  if (!cityPrefix) {
    return { city: cityInfo.city, country: cityInfo.country };
  }

  const city = clean(cityPrefix.replace(/\([^)]*\)/g, ""));

  return {
    city,
    country: PREFIX_COUNTRY.get(norm(city)) || cityInfo.country,
  };
}

function parseEntry(raw) {
  const text = clean(raw);

  if (!text) {
    return null;
  }

  const isStation = isStationEntry(text);
  const dashIndex = text.search(/\s+—\s+/);
  const head = dashIndex >= 0 ? text.slice(0, dashIndex).trim() : text;
  const notesPart = dashIndex >= 0 ? text.slice(dashIndex + 3).trim() : "";
  const emails = [
    ...head.matchAll(new RegExp(EMAIL_RE.source, "gi")),
  ].map((match) => match[0]);
  const headNoEmail = head.replace(new RegExp(EMAIL_RE.source, "gi"), " ");
  const urls = [
    ...headNoEmail.matchAll(
      /https?:\/\/[^\s,;)]+|(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s,;)]*)?/gi,
    ),
  ].map((match) => match[0].replace(/[.,;)]+$/, ""));
  const phoneMatch = head.match(PHONE_RE);
  const phone =
    phoneMatch && phoneMatch[0].replace(/\D/g, "").length >= 7
      ? phoneMatch[0]
      : "";
  const whatsappMatch = head.match(/WhatsApp:\s*([+\d\s().-]{7,})/i);
  const email = emails[0] ?? "";
  const website = urls[0] ?? "";
  const extraUrls = urls.slice(1);
  const extraNotes = [];

  if (whatsappMatch) {
    extraNotes.push(`WhatsApp: ${clean(whatsappMatch[1])}`);
  }

  let namePart = head.replace(/\(([^)]*)\)/g, (full, inner) => {
    const hasContact =
      EMAIL_RE.test(inner) ||
      PHONE_RE.test(inner) ||
      URL_TEST_RE.test(inner);
    const noteLike =
      /\b(note|pdf|shared|contact card|asked about|requested|option|menu|packaging|works directly|via|next to)\b/i.test(
        inner,
      );

    if (hasContact) {
      const extra = clean(
        inner
          .replace(new RegExp(EMAIL_RE.source, "gi"), " ")
          .replace(new RegExp(PHONE_RE.source, "g"), " ")
          .replace(
            /https?:\/\/[^\s,;)]+|(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s,;)]*)?/gi,
            " ",
          )
          .replace(/[,;]/g, " "),
      );

      if (extra) {
        extraNotes.push(extra);
      }

      return " ";
    }

    if (noteLike) {
      extraNotes.push(clean(inner));
      return " ";
    }

    return full;
  });

  if (email) {
    namePart = namePart.replace(email, " ");
  }

  if (phone) {
    namePart = namePart.replace(phone, " ");
  }

  if (website) {
    namePart = namePart.replace(website, " ");
  }

  for (const url of extraUrls) {
    namePart = namePart.replace(url, " ");
  }

  namePart = clean(namePart)
    .replace(/[|;,\-—\s]+$/g, "")
    .replace(/\(\s*\)/g, "")
    .trim();

  let cityPrefix = "";
  const prefixMatch = namePart.match(
    /^([A-Za-z .'\/&-]+(?:\([A-Z]{3,4}\))?):\s+(.+)$/,
  );

  if (prefixMatch) {
    const candidate = clean(prefixMatch[1].replace(/\([^)]*\)/g, ""));

    if (PREFIX_COUNTRY.has(norm(candidate))) {
      cityPrefix = candidate;
      namePart = clean(prefixMatch[2]);
    }
  }

  if (!namePart) {
    namePart = clean(head);
  }

  return {
    kind: isStation ? "station" : "supplier",
    name: namePart,
    phone: clean(phone),
    email: clean(email),
    website: clean(website),
    notes: clean(
      [
        notesPart,
        ...extraNotes,
        extraUrls.length ? `Also: ${extraUrls.join(" / ")}` : "",
      ]
        .filter(Boolean)
        .join(" "),
    ),
    cityPrefix,
    raw: text,
  };
}


export function parseDirectory(text) {
  const suppliers = new Map();
  const stationNotes = new Map();
  let region = "";
  let cityInfo = null;
  let pending = null;

  function flush() {
    if (!pending) {
      return;
    }

    const entry = parseEntry(pending);
    pending = null;

    if (!entry || !cityInfo) {
      return;
    }

    const location = resolveLocation(cityInfo, entry.cityPrefix);

    if (entry.kind === "station") {
      const key = `${norm(location.city)}|${norm(location.country)}`;

      if (!stationNotes.has(key)) {
        stationNotes.set(key, {
          name: `${location.city} — Station Note`,
          entry_type: "station_note",
          region: cityInfo.region,
          city: location.city,
          country: location.country,
          icao_codes: cityInfo.icao,
          iata_codes: cityInfo.iata,
          phone: "",
          email: "",
          website: "",
          note_content: "",
          is_featured: false,
        });
      }

      const station = stationNotes.get(key);
      station.note_content = [station.note_content, entry.raw]
        .filter(Boolean)
        .join("\n\n");
      return;
    }

    const key = `${normalizeName(entry.name)}|${norm(location.city)}`;

    if (!suppliers.has(key)) {
      suppliers.set(key, {
        name: entry.name,
        entry_type: "supplier",
        region: cityInfo.region,
        city: location.city,
        country: location.country,
        icao_codes: cityInfo.icao,
        iata_codes: cityInfo.iata,
        phone: entry.phone,
        email: entry.email,
        website: entry.website,
        note_content: entry.notes,
        is_featured: false,
      });
      return;
    }

    const supplier = suppliers.get(key);
    supplier.phone ||= entry.phone;
    supplier.email ||= entry.email;
    supplier.website ||= entry.website;
    supplier.note_content = [supplier.note_content, entry.notes]
      .filter(Boolean)
      .join(" ");
  }

  for (const rawLine of text.split(/\r?\n/)) {
    if (!rawLine.trim()) {
      flush();
      continue;
    }

    const indent = rawLine.match(/^\s*/)[0].length;
    const line = rawLine.trim();

    if (indent === 0 && !line.startsWith("-")) {
      const parsedRegion = parseRegion(line);

      if (parsedRegion) {
        flush();
        region = parsedRegion;
        cityInfo = null;
        continue;
      }
    }

    if (indent === 0 && line.startsWith("- ")) {
      flush();
      cityInfo = { region, ...parseCityHeader(line) };
      continue;
    }

    if (indent > 0 && line.startsWith("- ")) {
      flush();
      pending = line.replace(/^-\s+/, "");
      continue;
    }

    if (pending) {
      pending = `${pending} ${line}`;
    }
  }

  flush();

  return {
    suppliers: [...suppliers.values()],
    stationNotes: [...stationNotes.values()],
  };
}


const CITY_STOP = new Set([
  "area",
  "the",
  "and",
  "city",
  "airport",
  "general",
  "region",
  "international",
  "terminal",
  "air",
  "fbo",
]);

function cityTokens(value) {
  return new Set(
    norm(value)
      .replace(/[^a-z0-9]+/g, " ")
      .split(/\s+/)
      .filter((token) => token.length > 1 && !CITY_STOP.has(token)),
  );
}

function cityOverlap(left, right) {
  const a = cityTokens(left);
  const b = cityTokens(right);

  for (const token of a) {
    if (b.has(token)) {
      return true;
    }
  }

  return false;
}

const NAME_STOP = new Set([
  "the",
  "and",
  "or",
  "of",
  "for",
  "at",
  "in",
  "on",
  "by",
  "hotel",
  "restaurant",
  "catering",
  "airport",
  "co",
  "inc",
  "llc",
  "group",
]);

function nameTokens(value) {
  return new Set(
    normalizeName(value)
      .split(" ")
      .filter((token) => token.length > 1 && !NAME_STOP.has(token)),
  );
}

function nameOverlap(left, right) {
  const a = nameTokens(left);
  const b = nameTokens(right);
  let score = 0;

  for (const token of a) {
    if (b.has(token)) {
      score += 1;
    }
  }

  return score;
}

export function findSupplierMatch(entry, existing, existingByName) {
  const name = normalizeName(entry.name);
  const exactCity = existing.find(
    (row) =>
      normalizeName(row.name) === name &&
      norm(row.city) === norm(entry.city),
  );

  if (exactCity) {
    return exactCity;
  }

  const exact = existingByName.get(name) ?? [];

  if (exact.length === 1) {
    return exact[0];
  }

  if (exact.length > 1) {
    return exact.find((row) => cityOverlap(row.city, entry.city)) ?? exact[0];
  }

  let best = null;

  for (const [existingName, rows] of existingByName) {
    if (existingName.length < 5) {
      continue;
    }

    if (!name.includes(existingName) && !existingName.includes(name)) {
      continue;
    }

    const row = rows.find((candidate) =>
      cityOverlap(candidate.city, entry.city),
    );

    if (!row) {
      continue;
    }

    if (!best || existingName.length > best.length) {
      best = { row, length: existingName.length };
    }
  }

  if (best) {
    return best.row;
  }

  let bestOverlap = 0;
  let bestRow = null;

  for (const row of existing) {
    if (!cityOverlap(row.city, entry.city)) {
      continue;
    }

    const score = nameOverlap(row.name, entry.name);

    if (score >= 2 && score > bestOverlap) {
      bestOverlap = score;
      bestRow = row;
    }
  }

  return bestRow;
}

export function findStationMatch(entry, existing) {
  const station = existing.find(
    (row) =>
      row.entry_type === "station_note" &&
      cityOverlap(row.city, entry.city),
  );

  if (station) {
    return station;
  }

  return (
    existing.find((row) => {
      if (row.entry_type === "station_note") {
        return false;
      }

      if ([row.phone, row.email, row.website].some((value) => clean(value))) {
        return false;
      }

      if (!cityOverlap(row.city, entry.city)) {
        return false;
      }

      return /(warning|blacklist|note|advisory|recommendation|local handler|handler)/i.test(
        `${row.name ?? ""} ${row.note_content ?? ""}`,
      );
    }) ?? null
  );
}

function arraysEqual(left, right) {
  return JSON.stringify(left ?? []) === JSON.stringify(right ?? []);
}

function needsUpdate(row, payload) {
  return (
    clean(row.name) !== clean(payload.name) ||
    clean(row.entry_type) !== clean(payload.entry_type) ||
    clean(row.city) !== clean(payload.city) ||
    clean(row.country) !== clean(payload.country) ||
    clean(row.region) !== clean(payload.region) ||
    clean(row.phone) !== clean(payload.phone) ||
    clean(row.email) !== clean(payload.email) ||
    clean(row.website) !== clean(payload.website) ||
    clean(row.note_content) !== clean(payload.note_content) ||
    !arraysEqual(row.icao_codes, payload.icao_codes) ||
    !arraysEqual(row.iata_codes, payload.iata_codes)
  );
}

const isMain =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
const dryRun = process.argv.includes("--dry-run");
const masterText = readFileSync(MASTER_PATH, "utf8");
const parsed = parseDirectory(masterText);
const parsedSuppliers = parsed.suppliers.length;
const parsedStationNotes = parsed.stationNotes.length;

console.log(
  `Parsed ${parsedSuppliers + parsedStationNotes} entries: ${parsedSuppliers} suppliers, ${parsedStationNotes} station notes.`,
);

if (parsedSuppliers + parsedStationNotes === 0) {
  throw new Error("No entries parsed from master-directory.txt.");
}

console.log(
  "First parsed supplier:",
  JSON.stringify(parsed.suppliers[0], null, 2),
);
console.log(
  "First parsed station note:",
  JSON.stringify(parsed.stationNotes[0], null, 2),
);

const { data: existing, error: existingError } = await supabase
  .from("suppliers")
  .select(
    "id,name,icao_codes,iata_codes,city,country,region,phone,email,website,note_content,entry_type,is_featured",
  );

if (existingError) {
  throw new Error(`Could not read suppliers: ${existingError.message}`);
}

console.log(`Existing Supabase rows: ${existing.length}`);

const existingByName = new Map();

for (const row of existing) {
  const key = normalizeName(row.name);

  if (!existingByName.has(key)) {
    existingByName.set(key, []);
  }

  existingByName.get(key).push(row);
}

const updates = [];
const inserts = [];
let unchanged = 0;

for (const supplier of parsed.suppliers) {
  const match = findSupplierMatch(supplier, existing, existingByName);

  if (!match) {
    inserts.push(supplier);
  } else if (needsUpdate(match, supplier)) {
    updates.push({ row: match, payload: supplier, kind: "supplier" });
  } else {
    unchanged += 1;
  }
}

for (const station of parsed.stationNotes) {
  const match = findStationMatch(station, existing);

  if (!match) {
    inserts.push(station);
  } else if (needsUpdate(match, station)) {
    updates.push({
      row: match,
      payload: station,
      kind: "station_note",
      reclassify: match.entry_type !== "station_note",
    });
  } else {
    unchanged += 1;
  }
}

const planned = {
  inserts: {
    suppliers: inserts.filter((entry) => entry.entry_type === "supplier")
      .length,
    station_notes: inserts.filter(
      (entry) => entry.entry_type === "station_note",
    ).length,
  },
  updates: {
    suppliers: updates.filter((entry) => entry.kind === "supplier").length,
    station_notes: updates.filter((entry) => entry.kind === "station_note")
      .length,
    reclassifications: updates.filter((entry) => entry.reclassify).length,
  },
  unchanged,
};

console.log("Import plan:", JSON.stringify(planned, null, 2));

if (dryRun) {
  console.log(
    "Planned inserts:",
    JSON.stringify(
      inserts.map(({ name, city, entry_type }) => ({
        name,
        city,
        entry_type,
      })),
      null,
      2,
    ),
  );
  console.log("Dry run only — no database writes performed.");
  process.exit(0);
}


let canUpdate = false;
let updatedSuppliers = 0;
let updatedStationNotes = 0;
let reclassified = 0;
let updateFailures = 0;

if (updates.length > 0) {
  const testRow = existing[0];
  const { error: testError } = await supabase
    .from("suppliers")
    .update({ name: testRow.name })
    .eq("id", testRow.id);

  if (testError) {
    if (isPermissionError(testError)) {
      console.log(
        "UPDATE permission is denied. Existing rows will not be changed.",
      );
      console.log("Run supabase/grants.sql, then re-run this script.");
    } else {
      throw new Error(`Update permission test failed: ${testError.message}`);
    }
  } else {
    canUpdate = true;
  }
}

if (canUpdate) {
  for (const update of updates) {
    const updatePayload = { ...update.payload };
    delete updatePayload.is_featured;
    const { error } = await supabase
      .from("suppliers")
      .update(updatePayload)
      .eq("id", update.row.id);

    if (error) {
      updateFailures += 1;
      console.error(
        `Update failed for ${update.payload.name} / ${update.payload.city}: ${error.message}`,
      );

      if (isPermissionError(error)) {
        canUpdate = false;
        break;
      }

      continue;
    }

    if (update.kind === "supplier") {
      updatedSuppliers += 1;
    } else {
      updatedStationNotes += 1;

      if (update.reclassify) {
        reclassified += 1;
      }
    }
  }
}

let insertedSuppliers = 0;
let insertedStationNotes = 0;
const batchSize = 50;

for (let index = 0; index < inserts.length; index += batchSize) {
  const batch = inserts.slice(index, index + batchSize);
  const { error } = await supabase.from("suppliers").insert(batch);

  if (error) {
    throw new Error(
      `Insert failed (batch ${Math.floor(index / batchSize) + 1}): ${error.message}`,
    );
  }

  for (const entry of batch) {
    if (entry.entry_type === "station_note") {
      insertedStationNotes += 1;
    } else {
      insertedSuppliers += 1;
    }
  }

  console.log(
    `Inserted ${insertedSuppliers + insertedStationNotes}/${inserts.length}`,
  );
}

const { data: finalRows, error: finalError } = await supabase
  .from("suppliers")
  .select("id,entry_type");

if (finalError) {
  throw new Error(`Could not read final rows: ${finalError.message}`);
}

const finalSuppliers = finalRows.filter(
  (row) => row.entry_type === "supplier",
).length;
const finalStationNotes = finalRows.filter(
  (row) => row.entry_type === "station_note",
).length;
const matchedSuppliers = parsedSuppliers - planned.inserts.suppliers;
const matchedStationNotes =
  parsedStationNotes - planned.inserts.station_notes;

const summary = {
  parsed: {
    suppliers: parsedSuppliers,
    station_notes: parsedStationNotes,
    total: parsedSuppliers + parsedStationNotes,
  },
  matched: {
    suppliers: matchedSuppliers,
    station_notes: matchedStationNotes,
    total: matchedSuppliers + matchedStationNotes,
  },
  existing_before: existing.length,
  inserted: {
    suppliers: insertedSuppliers,
    station_notes: insertedStationNotes,
    total: insertedSuppliers + insertedStationNotes,
  },
  updated: {
    suppliers: updatedSuppliers,
    station_notes: updatedStationNotes,
    reclassified,
    failures: updateFailures,
  },
  unchanged,
  update_permission: canUpdate
    ? "granted"
    : updates.length > 0
      ? "denied"
      : "not needed",
  final_table: {
    total: finalRows.length,
    suppliers: finalSuppliers,
    station_notes: finalStationNotes,
  },
};

console.log(`Inserted suppliers: ${insertedSuppliers}`);
console.log(`Inserted station notes: ${insertedStationNotes}`);
console.log(`Matched existing suppliers: ${matchedSuppliers}`);
console.log(`Matched existing station notes: ${matchedStationNotes}`);
console.log(JSON.stringify(summary, null, 2));

if (
  canUpdate &&
  (finalSuppliers !== parsedSuppliers ||
    finalStationNotes !== parsedStationNotes)
) {
  console.warn(
    `Final composition ${finalSuppliers} suppliers / ${finalStationNotes} station notes does not match parsed ${parsedSuppliers} / ${parsedStationNotes}.`,
  );
}

if (!canUpdate && updates.length > 0) {
  console.log(
    "Existing rows were not updated because UPDATE is denied. Run supabase/grants.sql, then re-run this script to apply the station-note renames/reclassifications.",
  );
}
}

