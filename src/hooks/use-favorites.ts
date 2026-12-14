"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import {
  isCreatorSession,
  unlockCreatorFromUrl,
} from "@/lib/creator";

const FAVORITES_STORAGE_KEY = "bem:favorites";
const FAVORITES_CHANGE_EVENT = "bem:favorites-changed";

function readFavorites(): Set<string> {
  if (typeof window === "undefined") {
    return new Set();
  }

  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);

    if (!raw) {
      return new Set();
    }

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return new Set();
    }

    return new Set(
      parsed.filter((id): id is string => typeof id === "string"),
    );
  } catch {
    return new Set();
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(FAVORITES_CHANGE_EVENT, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(FAVORITES_CHANGE_EVENT, callback);
  };
}

function getSnapshot(): string {
  if (typeof window === "undefined") {
    return "[]";
  }

  try {
    return window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerSnapshot(): string {
  return "[]";
}

export function useFavorites() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    // Allow the creator to unlock favorites via /?creator_unlock=<passphrase>.
    // After unlocking, notify subscribers so the UI re-renders with the
    // creator-only favorite toggle visible.
    if (unlockCreatorFromUrl()) {
      window.dispatchEvent(new Event(FAVORITES_CHANGE_EVENT));
    }
  }, []);

  const favorites = useMemo(() => {
    try {
      const parsed: unknown = JSON.parse(raw);

      if (!Array.isArray(parsed)) {
        return new Set<string>();
      }

      return new Set(
        parsed.filter((id): id is string => typeof id === "string"),
      );
    } catch {
      return new Set<string>();
    }
  }, [raw]);

  const toggleFavorite = useCallback((id: string) => {
    // Creator-only mutation guard. This is the ONLY code path that writes the
    // favorites store, so enforcement lives here — never relying solely on
    // hiding the button. Non-creator attempts are ignored cleanly.
    if (!isCreatorSession()) {
      return false;
    }

    const next = readFavorites();

    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }

    try {
      window.localStorage.setItem(
        FAVORITES_STORAGE_KEY,
        JSON.stringify(Array.from(next)),
      );
    } catch {
      return false;
    }

    window.dispatchEvent(new Event(FAVORITES_CHANGE_EVENT));
    return true;
  }, []);

  return { favorites, toggleFavorite };
}
