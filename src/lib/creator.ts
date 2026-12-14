/**
 * Creator identity & capability gate for the favorites feature.
 *
 * The app has no login/authentication system yet (Supabase runs on the public
 * anon key; there is no auth UI or session), so the "creator" (site owner) is
 * identified by configuration, per the project's config-based approach:
 *
 *   NEXT_PUBLIC_CREATOR_EMAIL      - owner email (default bemcabinsystems@gmail.com)
 *   NEXT_PUBLIC_CREATOR_PASSPHRASE - passphrase that proves creator access
 *
 * The creator unlocks their browser once by visiting:
 *   /?creator_unlock=<passphrase>
 * which stores a session marker in localStorage. Regular users and
 * unauthenticated visitors never obtain a session, so the favorite toggle is
 * hidden from them and the favorites store refuses to write.
 *
 * SECURITY NOTE: all of this runs in the browser and NEXT_PUBLIC_* values ship
 * in the client bundle, so the gate is friction/deterrence, NOT real
 * authorization. True enforcement requires a server (e.g., Supabase Auth plus
 * a favorites table with Row Level Security keyed on auth.uid() mapped to the
 * creator email). Because favorites are stored only in localStorage today
 * (no API route or database table exists for them), the write guard in
 * use-favorites.ts IS the data-layer boundary.
 */
export const CREATOR_EMAIL =
  process.env.NEXT_PUBLIC_CREATOR_EMAIL?.trim() || "bemcabinsystems@gmail.com";

const CREATOR_PASSPHRASE =
  process.env.NEXT_PUBLIC_CREATOR_PASSPHRASE?.trim() || "bem-creator-unlock";

const CREATOR_SESSION_KEY = "bem:creator-session";

type CreatorSession = {
  email: string;
  checkedAt: number;
};

function readSession(): CreatorSession | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(CREATOR_SESSION_KEY);

    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);

    if (
      typeof parsed === "object" &&
      parsed !== null &&
      typeof (parsed as CreatorSession).email === "string"
    ) {
      return parsed as CreatorSession;
    }

    return null;
  } catch {
    return null;
  }
}

/** True only when the current browser holds a valid creator session. */
export function isCreatorSession(): boolean {
  return readSession()?.email === CREATOR_EMAIL;
}

/** Attempts to open a creator session with the configured passphrase. */
export function tryUnlockCreator(passphrase: string): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  if (passphrase.trim() !== CREATOR_PASSPHRASE) {
    return false;
  }

  try {
    const session: CreatorSession = {
      email: CREATOR_EMAIL,
      checkedAt: Date.now(),
    };

    window.localStorage.setItem(CREATOR_SESSION_KEY, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

/** Reads ?creator_unlock=<passphrase> from the URL and opens a session. */
export function unlockCreatorFromUrl(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const passphrase = new URLSearchParams(window.location.search).get(
      "creator_unlock",
    );
    return passphrase ? tryUnlockCreator(passphrase) : false;
  } catch {
    return false;
  }
}

/** Ends the creator session in this browser. */
export function lockCreator(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(CREATOR_SESSION_KEY);
  } catch {
    // Ignore storage failures; the session simply persists for this visit.
  }
}