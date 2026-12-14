"use client";

import {
  Database,
  Plus,
  RefreshCw,
  Search,
  UtensilsCrossed,
} from "lucide-react";
import { isPermissionError } from "@/lib/suppliers";

export function LoadingGrid() {
  return (
    <div
      className="grid grid-cols-1 gap-4 md:grid-cols-2"
      aria-hidden="true"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="min-h-[228px] animate-pulse rounded-2xl border border-line bg-white p-6"
        >
          <div className="flex items-start justify-between">
            <div className="h-3 w-40 rounded-full bg-sand" />
            <div className="flex gap-2">
              <div className="h-6 w-6 rounded-full bg-sand" />
              <div className="h-6 w-6 rounded-full bg-sand" />
            </div>
          </div>
          <div className="mt-4 h-5 w-2/3 rounded-full bg-[#e9e4da]" />
          <div className="mt-3 h-4 w-1/2 rounded-full bg-[#f2eee7]" />
          <div className="mt-9 flex gap-2.5">
            <div className="h-12 w-24 rounded-full bg-[#f2eee7]" />
            <div className="h-12 w-32 rounded-full bg-[#f2eee7]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-line bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(30,30,30,0.025)] sm:py-20">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-bem-warm-soft text-bronze">
        <UtensilsCrossed className="h-7 w-7" strokeWidth={1.6} />
      </div>
      <h2 className="mt-6 text-[24px] font-semibold tracking-[-0.02em] text-ink">
        No suppliers yet
      </h2>
      <p className="mt-2 max-w-md text-[15.5px] leading-relaxed text-muted">
        The community database is empty. Add the first catering supplier so
        your crew has a trusted contact at every stop.
      </p>
      <button
        type="button"
        onClick={onAdd}
        className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-bem-warm px-6 text-[15px] font-semibold text-white shadow-[0_10px_22px_-14px_rgba(232,93,117,0.9)] transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
      >
        <Plus className="h-[18px] w-[18px]" strokeWidth={2} />
        Add first supplier
      </button>
      <p className="mt-4 text-xs text-muted/80">
        New entries are saved to your Supabase suppliers table.
      </p>
    </div>
  );
}

export function NoResults({
  query,
  regionLabel = "",
  onClear,
}: {
  query: string;
  regionLabel?: string;
  onClear: () => void;
}) {
  const hasQuery = query.trim().length > 0;
  const hasRegion = regionLabel.trim().length > 0;

  const heading =
    hasQuery && hasRegion
      ? `No matches for “${query}” in ${regionLabel}`
      : hasQuery
        ? `No matches for “${query}”`
        : hasRegion
          ? `No suppliers in ${regionLabel}`
          : "No suppliers match your filters";

  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-white/60 px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-muted shadow-[0_1px_2px_rgba(30,30,30,0.04)]">
        <Search className="h-6 w-6" strokeWidth={1.6} />
      </div>
      <h2 className="mt-5 max-w-2xl text-balance text-[22px] font-semibold tracking-[-0.02em] text-ink">
        {heading}
      </h2>
      <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted">
        Try a different supplier, airport code, city, country, phone, email, or
        note search.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-6 inline-flex h-11 items-center justify-center rounded-full border border-line bg-white px-5 text-[14px] font-medium text-ink transition hover:border-bronze/30 hover:bg-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
      >
        Clear filters
      </button>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const permissionIssue = isPermissionError(message);
  const configurationIssue = /not configured|NEXT_PUBLIC_SUPABASE/i.test(
    message,
  );

  return (
    <div className="flex flex-col items-center rounded-2xl border border-line bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(30,30,30,0.025)]">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-bem-warm-soft text-bronze">
        <Database className="h-6 w-6" strokeWidth={1.6} />
      </div>
      <h2 className="mt-5 text-[22px] font-semibold tracking-[-0.02em] text-ink">
        Couldn&rsquo;t load the directory
      </h2>
      <p className="mt-2 max-w-xl break-words text-[14.5px] leading-relaxed text-muted">
        {message}
      </p>

      {permissionIssue ? (
        <div className="mt-5 w-full max-w-xl rounded-xl border border-line bg-cream px-4 py-3 text-left">
          <p className="text-[13px] font-semibold text-ink">
            Supabase needs read access
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Run this in the Supabase SQL editor, then retry:
          </p>
          <code className="mt-2 block overflow-x-auto rounded-lg bg-white px-3 py-2 font-mono text-[11px] text-ink">
            grant select on public.suppliers to anon;
          </code>
          <p className="mt-2 text-[11px] leading-relaxed text-muted/80">
            See <span className="font-mono">supabase/grants.sql</span> for the
            full snippet.
          </p>
        </div>
      ) : null}

      {configurationIssue ? (
        <div className="mt-5 w-full max-w-xl rounded-xl border border-line bg-cream px-4 py-3 text-left text-xs leading-relaxed text-muted">
          Add <span className="font-mono">NEXT_PUBLIC_SUPABASE_URL</span> and{" "}
          <span className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</span> to{" "}
          <span className="font-mono">.env.local</span>, then restart the dev
          server.
        </div>
      ) : null}

      <button
        type="button"
        onClick={onRetry}
        className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-bem-warm px-6 text-[15px] font-semibold text-white shadow-[0_10px_22px_-14px_rgba(232,93,117,0.9)] transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
      >
        <RefreshCw className="h-4 w-4" strokeWidth={2} />
        Try again
      </button>
    </div>
  );
}

