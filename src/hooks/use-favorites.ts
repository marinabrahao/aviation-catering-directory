"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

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
      return;
    }

    window.dispatchEvent(new Event(FAVORITES_CHANGE_EVENT));
  }, []);

  return { favorites, toggleFavorite };
}
