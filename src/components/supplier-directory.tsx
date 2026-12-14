"use client";

import { Check, Plus, Search, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BemFooter } from "@/components/bem-footer";
import { BemHeader } from "@/components/bem-header";
import {
  EmptyState,
  ErrorState,
  LoadingGrid,
  NoResults,
} from "@/components/directory-states";
import { ListingClaimModal } from "@/components/listing-claim-modal";
import { ReviewsDrawer } from "@/components/reviews-drawer";
import { SupplierCard } from "@/components/supplier-card";
import { SupplierFormModal } from "@/components/supplier-form-modal";
import { useFavorites } from "@/hooks/use-favorites";
import { copyToClipboard } from "@/lib/clipboard";
import { isCreatorSession } from "@/lib/creator";
import { supabase } from "@/lib/supabase";
import {
  fetchSuppliers,
  formatSupplierContact,
  getSupplierReviews,
  isValidSupplier,
  matchesSupplierSearch,
  normalizeRegion,
  REGION_OPTIONS,
  sortSuppliers,
  type RegionFilter,
} from "@/lib/suppliers";
import type { Review, Supplier } from "@/lib/types";

type LoadStatus = "loading" | "ready" | "error";

type ReviewsDrawerState = {
  supplier: Supplier;
  mode: "list" | "add";
};

export function SupplierDirectory() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState<RegionFilter>("all");
  const { favorites, toggleFavorite } = useFavorites();
  const [toast, setToast] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [reviewsDrawer, setReviewsDrawer] =
    useState<ReviewsDrawerState | null>(null);
  const [claimSupplier, setClaimSupplier] = useState<Supplier | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastLoggedSearch = useRef<string | null>(null);

  const loadSuppliers = useCallback(async () => {
    try {
      const rows = await fetchSuppliers();
      setSuppliers(rows);
      setError(null);
      setStatus("ready");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Something went wrong while loading suppliers.",
      );
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchSuppliers()
      .then((rows) => {
        if (cancelled) {
          return;
        }

        setSuppliers(rows);
        setError(null);
        setStatus("ready");
      })
      .catch((loadError: unknown) => {
        if (cancelled) {
          return;
        }

        setError(
          loadError instanceof Error
            ? loadError.message
            : "Something went wrong while loading suppliers.",
        );
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const retryLoad = useCallback(() => {
    setStatus("loading");
    setError(null);
    void loadSuppliers();
  }, [loadSuppliers]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);

    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }

    toastTimer.current = setTimeout(() => setToast(null), 2000);
  }, []);

  const handleCopy = useCallback(
    async (supplier: Supplier) => {
      try {
        await copyToClipboard(formatSupplierContact(supplier));
        showToast("Copied!");
      } catch {
        showToast("Couldn’t copy");
      }
    },
    [showToast],
  );

  const handleCopyEmail = useCallback(
    async (email: string) => {
      try {
        await copyToClipboard(email);
        showToast("Email copied");
      } catch {
        showToast("Couldn’t copy");
      }
    },
    [showToast],
  );

  const openAddForm = useCallback(() => {
    setFormOpen(true);
  }, []);

  const closeForm = useCallback(() => {
    setFormOpen(false);
  }, []);

  const openReviews = useCallback(
    (supplier: Supplier, mode: "list" | "add" = "list") => {
      setReviewsDrawer({ supplier, mode });
    },
    [],
  );

  const closeReviews = useCallback(() => {
    setReviewsDrawer(null);
  }, []);

  const openClaim = useCallback((supplier: Supplier) => {
    setReviewsDrawer(null);
    setClaimSupplier(supplier);
  }, []);

  const closeClaim = useCallback(() => {
    setClaimSupplier(null);
  }, []);

  const handleSaved = useCallback(
    (saved: Supplier | null) => {
      if (!saved) {
        void loadSuppliers();
      } else {
        setSuppliers((current) => {
          const existing = current.find(
            (supplier) => String(supplier.id) === String(saved.id),
          );
          const remaining = current.filter(
            (supplier) => String(supplier.id) !== String(saved.id),
          );

          const candidate = {
            ...saved,
            reviews: saved.reviews ?? existing?.reviews ?? [],
          };

          return sortSuppliers([
            ...remaining,
            ...(isValidSupplier(candidate) ? [candidate] : []),
          ]);
        });
        setError(null);
        setStatus("ready");
      }

      showToast("Supplier added");
    },
    [loadSuppliers, showToast],
  );

  const handleReviewAdded = useCallback(
    (supplierId: string, review: Review) => {
      setSuppliers((current) =>
        current.map((supplier) => {
          if (String(supplier.id) !== supplierId) {
            return supplier;
          }

          return {
            ...supplier,
            reviews: [review, ...getSupplierReviews(supplier)],
          };
        }),
      );

      setReviewsDrawer((current) => {
        if (!current || String(current.supplier.id) !== supplierId) {
          return current;
        }

        return {
          ...current,
          supplier: {
            ...current.supplier,
            reviews: [review, ...getSupplierReviews(current.supplier)],
          },
        };
      });

      showToast("Comment posted");
    },
    [showToast],
  );

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((supplier) => {
      const matchesRegion =
        regionFilter === "all" ||
        normalizeRegion(supplier.region) === regionFilter;

      return matchesRegion && matchesSupplierSearch(supplier, search);
    });
  }, [regionFilter, search, suppliers]);

  const isSearching = search.trim().length > 0;

  const isDefaultView = search.trim() === "" && regionFilter === "all";

  // Favorites are creator-only: non-creators never see the toggle, and the
  // store itself refuses writes without a creator session (use-favorites.ts).
  const canFavorite = isCreatorSession();

  // Silent, debounced search logging (analytics only — zero UI impact).
  // Logs complete queries 1.5s after typing stops, never individual keystrokes.
  useEffect(() => {
    const client = supabase;

    if (!client || status !== "ready") {
      return;
    }

    const trimmedQuery = search.trim();

    if (trimmedQuery.length < 2) {
      return;
    }

    const logKey = `${trimmedQuery.toLowerCase()}::${regionFilter}`;

    // Skip logging the exact same query + region twice in a row (session).
    if (lastLoggedSearch.current === logKey) {
      return;
    }

    const timeout = window.setTimeout(() => {
      if (lastLoggedSearch.current === logKey) {
        return;
      }

      lastLoggedSearch.current = logKey;

      // Fire-and-forget: no .select() so PostgREST returns minimal;
      // wrapped silently so blocked analytics never surface errors.
      void (async () => {
        try {
          await client.from("search_logs").insert({
            query: trimmedQuery,
            results_count: filteredSuppliers.length,
            region: regionFilter,
          });
        } catch {
          // Silent: analytics must never affect the directory.
        }
      })();
    }, 1500);

    return () => window.clearTimeout(timeout);
  }, [search, regionFilter, filteredSuppliers.length, status]);

  const clearFilters = useCallback(() => {
    setSearch("");
    setRegionFilter("all");
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <BemHeader title="Catering Suppliers" />

      <main className="mx-auto w-full max-w-[1568px] flex-1 px-5 pb-16 pt-8 sm:px-8 sm:pt-10 lg:px-[68px]">
        <div className="flex min-h-14 items-center justify-between gap-4">
          <p className="text-[15px] text-muted sm:text-[17px]">
            <span className="tabular-nums">{filteredSuppliers.length}</span> of{" "}
            <span className="tabular-nums">{suppliers.length}</span> suppliers
            <span className="mx-1.5 text-muted/50">·</span>
            live community database
          </p>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full border border-line bg-white px-4 text-[15px] font-semibold text-ink shadow-[0_1px_3px_rgba(30,30,30,0.05)] transition hover:border-[#d8d1c4] hover:bg-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30 sm:h-14 sm:px-5 sm:text-[16px]"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-bem-warm text-white shadow-sm">
              <Plus className="h-[15px] w-[15px]" strokeWidth={2.2} />
            </span>
            Add
          </button>
        </div>

        <div className="relative mt-6">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted/80 sm:left-6"
            strokeWidth={1.8}
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search ICAO, city or supplier"
            aria-label="Search ICAO, city or supplier"
            className="h-14 w-full rounded-full border border-line bg-white pl-11 pr-12 text-[16px] text-ink shadow-[0_1px_2px_rgba(30,30,30,0.02)] outline-none transition placeholder:text-muted/60 focus:border-bronze/40 focus:ring-4 focus:ring-bronze/10 sm:h-[68px] sm:pl-14 sm:text-[18px]"
          />
          {isSearching ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-sand hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30 sm:right-5"
            >
              <X className="h-4 w-4" strokeWidth={1.8} />
            </button>
          ) : null}
        </div>

        <div
          className="mt-4 flex items-center gap-2 flex-nowrap overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-label="Filter suppliers by region"
        >
          {REGION_OPTIONS.map((option) => {
            const isActive = regionFilter === option.value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setRegionFilter(option.value)}
                aria-pressed={isActive}
                className={`inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-full border px-4 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30 ${
                  isActive
                    ? "border-transparent bg-bem-cool text-white shadow-[0_2px_8px_-4px_rgba(74,124,126,0.5)]"
                    : "border-line bg-white text-muted hover:border-[#d8d1c4] hover:bg-sand hover:text-ink"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <section
          className="mt-6"
          aria-live="polite"
          aria-busy={status === "loading"}
        >
          {status === "loading" ? <LoadingGrid /> : null}

          {status === "error" ? (
            <ErrorState
              message={error ?? "Something went wrong while loading suppliers."}
              onRetry={retryLoad}
            />
          ) : null}

          {status === "ready" && isDefaultView ? (
            <div className="min-h-[380px] flex flex-col items-center justify-center pointer-events-none select-none">
              <Image
                src="/bem-logo-solutions.svg"
                alt=""
                aria-hidden="true"
                width={800}
                height={457}
                className="h-auto w-56 opacity-20 md:w-72"
              />
            </div>
          ) : null}

          {status === "ready" && !isDefaultView && suppliers.length === 0 ? (
            <EmptyState onAdd={openAddForm} />
          ) : null}

          {status === "ready" &&
          !isDefaultView &&
          suppliers.length > 0 &&
          filteredSuppliers.length === 0 ? (
            <NoResults
              query={search.trim()}
              regionLabel={
                regionFilter === "all" ? "" : regionFilter
              }
              onClear={clearFilters}
            />
          ) : null}

          {status === "ready" &&
          !isDefaultView &&
          filteredSuppliers.length > 0 ? (
            <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
              {filteredSuppliers.map((supplier) => (
                <SupplierCard
                  key={String(supplier.id)}
                  supplier={supplier}
                  isFavorite={favorites.has(String(supplier.id))}
                  canFavorite={canFavorite}
                  onToggleFavorite={toggleFavorite}
                  onCopy={handleCopy}
                  onCopyEmail={handleCopyEmail}
                  onOpenReviews={openReviews}
                  onOpenClaim={openClaim}
                />
              ))}
            </div>
          ) : null}
        </section>
      </main>

      <BemFooter />

      {formOpen ? (
        <SupplierFormModal onClose={closeForm} onSaved={handleSaved} />
      ) : null}

      {reviewsDrawer ? (
        <ReviewsDrawer
          supplier={reviewsDrawer.supplier}
          initialMode={reviewsDrawer.mode}
          onClose={closeReviews}
          onReviewAdded={handleReviewAdded}
          onOpenClaim={openClaim}
        />
      ) : null}

      {claimSupplier ? (
        <ListingClaimModal supplier={claimSupplier} onClose={closeClaim} />
      ) : null}

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="toast-in fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full bg-bem-cool px-5 py-3 text-sm font-medium text-white shadow-[0_16px_40px_-12px_rgba(30,30,30,0.5)]"
        >
          <Check className="h-4 w-4 text-[#F4A259]" strokeWidth={2.2} />
          {toast}
        </div>
      ) : null}

      </div>
  );
}

