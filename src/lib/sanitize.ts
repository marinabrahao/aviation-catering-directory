const SERVICE =
  "Crew advisory: Confirm current serviceability, direct kitchen preparation, pricing, and delivery terms prior to ordering.";
const BROKER =
  "Crew advisory: Confirm direct kitchen preparation vs. third-party brokerage, verify pricing, and confirm delivery terms prior to ordering.";
const STATUS =
  "Crew advisory: Verify current operating status, serviceability, and delivery terms prior to ordering.";
const FEEDBACK =
  "Crew feedback: Mixed experiences reported; confirm order specs and delivery timing in advance.";
const DIRECT =
  "Crew advisory: Confirm current serviceability and delivery terms directly with the operator.";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function sanitizeDirectoryText(
  input: string | null | undefined,
): string {
  let text = String(input ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!text) {
    return text;
  }

  text = text.replace(
    /\bContact card shared by\s+[^(\n]+(?:\([^)]*\))?/gi,
    "Contact card available.",
  );
  text = text.replace(/\bNoted by\s+[^.\n]+/gi, "");
  text = text.replace(
    /\b(?:one|a)\s+(?:chat\s+)?member\s+(?:reported|noted|shared|said|says|mentioned|recommended)\b/gi,
    "Crew feedback",
  );
  text = text.replace(
    /\b(?:noted|shared|reported|recommended|mentioned|confirmed|suggested)\s+by\s+[A-Z][\w'-]+(?:\s+[A-Z][\w'-]+){0,3}/g,
    "Crew feedback",
  );
  text = text.replace(
    /\b(?:per|according to)\s+[A-Z][\w'-]+(?:\s+[A-Z][\w'-]+){0,3}/g,
    "Crew feedback",
  );
  text = text.replace(
    /\b(?:FA|flight attendant|crew member|captain|pilot|chat member|member)\s+(?:named\s+)?[A-Z][\w'-]+/g,
    "a crew member",
  );
  text = text.replace(/\b(?:chat|group)\s+member[s]?\b/gi, "crew feedback");
  text = text.replace(
    /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2}\s+(?:noted|shared|reported|recommended|mentioned|confirmed|suggested|said|says)\b/g,
    "Crew feedback",
  );

  text = text.replace(
    /\bBlacklist alert[.!]?\s*Negative review\s*\([^)]*\)\s*(out of [^.]+)\.?\s*Avoid[.!]?/gi,
    (_, location: string) =>
      `Crew feedback: Mixed experiences reported ${location.trim()}; confirm order specs and delivery timing in advance.`,
  );
  text = text.replace(
    /\bBlacklist alert[.!]?\s*(?:Advised against|Strongly warned against|Avoid(?: if possible)?|Flagged as brokers;?\s*avoid)[.!]?/gi,
    (match: string) => (/broker/i.test(match) ? BROKER : SERVICE),
  );
  text = text.replace(
    /\bQuestion raised over whether it is a\s+(?:scam\s*\/\s*ghost company|scam|ghost company)\.?/gi,
    BROKER,
  );
  text = text.replace(/\bscam\s*\/\s*ghost company\b/gi, BROKER);
  text = text.replace(/\bBlacklist alert\b[.!]?/gi, SERVICE);
  text = text.replace(/\bstrongly blacklisted for[^.\n]*\.?/gi, BROKER);
  text = text.replace(/\bblacklisted\b/gi, SERVICE);
  text = text.replace(/\bblacklist\b/gi, SERVICE);
  text = text.replace(/\b(?:scam|fraud)(?:mer|ulent)?\b/gi, BROKER);
  text = text.replace(/\bghost company\b/gi, BROKER);
  text = text.replace(/\b(?:closed\s*\/\s*)?bankrupt(?:cy)?\b[^.\n]*\.?/gi, STATUS);
  text = text.replace(/\bnegative review\s*(?:\([^)]*\))?/gi, FEEDBACK);
  text = text.replace(
    /\b(?:that was bad|aren'?t great(?: to be honest)?|not great(?: to be honest)?|bad experience|terrible|awful|worst)\b/gi,
    FEEDBACK,
  );
  text = text.replace(/\bAir Seychelles flagged for ghosting\.?/gi, DIRECT);
  text = text.replace(
    /\b(?:being\s+)?ghost(?:ed|ing)(?:\s+by\s+[^.,;\n]+)?/gi,
    DIRECT,
  );
  text = text.replace(
    /\b(?:strongly warned against|advised against)\b[.!]?/gi,
    SERVICE,
  );
  text = text.replace(/\bavoid if possible\b[.!]?/gi, SERVICE);
  text = text.replace(
    /(^|[.!?]\s+)avoid[.!]?(?=\s|$)/gi,
    `$1${SERVICE}`,
  );
  text = text.replace(/\bflagged as brokers;?\s*avoid[.!]?/gi, BROKER);
  text = text.replace(
    /\b(?:do not use|don't use|not recommended)\b/gi,
    SERVICE,
  );

  text = text.replace(/Crew feedback:?\s*Crew advisory:/gi, "Crew advisory:");
  text = text.replace(/\s+([.,;!?])/g, "$1");
  text = text.replace(/([.!?])\s*([.!?])+/g, "$1");
  text = text.replace(/(^|\n)\s*[.,;:]+/g, "$1");
  text = text.replace(/\n{3,}/g, "\n\n");
  text = text.replace(/[ \t]+/g, " ");

  if (text.includes(BROKER)) {
    text = text.replace(new RegExp(escapeRegExp(SERVICE), "g"), "");
  }

  return text
    .replace(/^[\s.,;:!?-]+/, "")
    .replace(/\n[ \t]+/g, "\n")
    .trim();
}
