"use client";

import { ChevronDown, LoaderCircle, X } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { sanitizeDirectoryText } from "@/lib/sanitize";
import {
  normalizeIataCodes,
  normalizeIcaoCodes,
  normalizeRegion,
  REGION_OPTIONS,
} from "@/lib/suppliers";
import { supabase } from "@/lib/supabase";
import type { Supplier } from "@/lib/types";

type SupplierFormModalProps = {
  supplier: Supplier | null;
  onClose: () => void;
  onSaved: (supplier: Supplier | null, mode: "created" | "updated") => void;
};

type FormValues = {
  name: string;
  icao: string;
  iata: string;
  city: string;
  country: string;
  region: string;
  phone: string;
  email: string;
  website: string;
  noteContent: string;
};

const EMPTY_VALUES: FormValues = {
  name: "",
  icao: "",
  iata: "",
  city: "",
  country: "",
  region: "",
  phone: "",
  email: "",
  website: "",
  noteContent: "",
};

const inputClass =
  "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink outline-none transition placeholder:text-muted/50 focus:border-bronze/40 focus:ring-4 focus:ring-bronze/10";

const textareaClass =
  "min-h-[104px] w-full resize-y rounded-xl border border-line bg-white px-3.5 py-3 text-[15px] leading-relaxed text-ink outline-none transition placeholder:text-muted/50 focus:border-bronze/40 focus:ring-4 focus:ring-bronze/10";

function valuesFromSupplier(supplier: Supplier | null): FormValues {
  if (!supplier) {
    return { ...EMPTY_VALUES };
  }

  return {
    name: supplier.name ?? "",
    icao: normalizeIcaoCodes(supplier.icao_codes).join(", "),
    iata: normalizeIataCodes(supplier.iata_codes).join(", "),
    city: supplier.city ?? "",
    country: supplier.country ?? "",
    region: normalizeRegion(supplier.region),
    phone: supplier.phone ?? "",
    email: supplier.email ?? "",
    website: supplier.website ?? "",
    noteContent: supplier.note_content ?? "",
  };
}

function toNullable(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function SupplierFormModal({
  supplier,
  onClose,
  onSaved,
}: SupplierFormModalProps) {
  const [values, setValues] = useState<FormValues>(() =>
    valuesFromSupplier(supplier),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const isEditing = Boolean(supplier);
  const isStationNote = supplier?.entry_type === "station_note";
  const formTitle = isEditing
    ? isStationNote
      ? "Edit station note"
      : "Edit supplier"
    : "Add a supplier";
  const formDescription = isEditing
    ? isStationNote
      ? "Update the airport advisory and crew note."
      : "Keep the crew’s contact details up to date."
    : "Share a trusted catering contact with the crew.";

  function updateField<K extends keyof FormValues>(
    key: K,
    value: FormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = values.name.trim();

    if (!name) {
      setError("Supplier name is required.");
      return;
    }

    if (!supabase) {
      setError(
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
      );
      return;
    }

    setSaving(true);
    setError(null);

    const payload = {
      name,
      icao_codes: normalizeIcaoCodes(values.icao),
      iata_codes: normalizeIataCodes(values.iata),
      city: toNullable(values.city),
      country: toNullable(values.country),
      region: values.region || null,
      phone: toNullable(values.phone),
      email: toNullable(values.email),
      website: toNullable(values.website),
      note_content: sanitizeDirectoryText(values.noteContent.trim()),
      entry_type: supplier?.entry_type ?? "supplier",
    };

    try {
      const request = supplier
        ? supabase
            .from("suppliers")
            .update(payload)
            .eq("id", supplier.id)
            .select()
            .single()
        : supabase.from("suppliers").insert(payload).select().single();

      const { data, error: saveError } = await request;

      if (saveError) {
        setError(saveError.message);
        return;
      }

      onSaved(
        (data as Supplier | null) ?? null,
        supplier ? "updated" : "created",
      );
      onClose();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong while saving.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="overlay-in fixed inset-0 z-50 flex items-end justify-center bg-ink/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="supplier-form-title"
        className="dialog-in flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-paper shadow-[0_30px_90px_-30px_rgba(30,30,30,0.55)] sm:max-w-2xl sm:rounded-3xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5 sm:px-8 sm:py-6">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-bronze">
              Bem Cabin Systems
            </p>
            <h2
              id="supplier-form-title"
              className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-ink"
            >
              {formTitle}
            </h2>
            <p className="mt-1 text-sm text-muted">{formDescription}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-sand hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
          >
            <X className="h-5 w-5" strokeWidth={1.7} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 sm:px-8 sm:py-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Supplier name" required className="sm:col-span-2">
                <input
                  autoFocus
                  required
                  maxLength={120}
                  value={values.name}
                  onChange={(event) =>
                    updateField("name", event.target.value)
                  }
                  placeholder="La Boujee Housewife"
                  className={inputClass}
                />
              </Field>

              <Field
                label="ICAO codes"
                hint="4-letter codes; separate with commas."
              >
                <input
                  value={values.icao}
                  onChange={(event) =>
                    updateField("icao", event.target.value)
                  }
                  placeholder="KTEB, EGGW, PANC"
                  className={inputClass}
                />
              </Field>

              <Field
                label="IATA codes"
                hint="3-letter codes; separate with commas."
              >
                <input
                  value={values.iata}
                  onChange={(event) =>
                    updateField("iata", event.target.value)
                  }
                  placeholder="TEB, LTN, DXB"
                  className={inputClass}
                />
              </Field>

              <Field label="City">
                <input
                  value={values.city}
                  onChange={(event) =>
                    updateField("city", event.target.value)
                  }
                  placeholder="Austin, TX"
                  className={inputClass}
                />
              </Field>

              <Field label="Country">
                <input
                  value={values.country}
                  onChange={(event) =>
                    updateField("country", event.target.value)
                  }
                  placeholder="United States"
                  className={inputClass}
                />
              </Field>

              <Field label="Region" hint="Used by the directory tabs.">
                <div className="relative">
                  <select
                    value={values.region}
                    onChange={(event) =>
                      updateField("region", event.target.value)
                    }
                    className={`${inputClass} appearance-none pr-9`}
                  >
                    <option value="">Unassigned</option>
                    {REGION_OPTIONS.filter(
                      (option) => option.value !== "all",
                    ).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    strokeWidth={1.8}
                  />
                </div>
              </Field>

              <Field label="Phone">
                <input
                  type="tel"
                  value={values.phone}
                  onChange={(event) =>
                    updateField("phone", event.target.value)
                  }
                  placeholder="(512) 484-5330"
                  className={inputClass}
                />
              </Field>

              <Field label="Email">
                <input
                  type="email"
                  value={values.email}
                  onChange={(event) =>
                    updateField("email", event.target.value)
                  }
                  placeholder="orders@supplier.com"
                  className={inputClass}
                />
              </Field>

              <Field label="Website">
                <input
                  value={values.website}
                  onChange={(event) =>
                    updateField("website", event.target.value)
                  }
                  placeholder="https://supplier.com"
                  className={inputClass}
                />
              </Field>

              <Field
                label="Crew note / station advisory"
                hint="Crew feedback, delivery notes, or airport tips."
                className="sm:col-span-2"
              >
                <textarea
                  value={values.noteContent}
                  onChange={(event) =>
                    updateField("noteContent", event.target.value)
                  }
                  placeholder="Crew feedback, warnings, blacklist alerts, or airport tips..."
                  rows={4}
                  className={textareaClass}
                />
              </Field>
            </div>

            {error ? (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-coral/20 bg-bem-warm-soft px-4 py-3 text-sm text-bronze"
              >
                <p className="font-medium">Couldn&rsquo;t save the entry</p>
                <p className="mt-1 break-words text-[13px] leading-relaxed">
                  {error}
                </p>
                {/permission denied|row-level security|insufficient privilege/i.test(
                  error,
                ) ? (
                  <p className="mt-2 text-[12px] leading-relaxed text-bronze/80">
                    The Supabase anon role may need INSERT / UPDATE privileges
                    on <code className="font-mono">public.suppliers</code>.
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-line bg-white/60 px-6 py-4 sm:px-8">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 items-center justify-center rounded-full border border-line bg-white px-5 text-[14px] font-medium text-ink transition hover:border-bronze/30 hover:bg-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/30"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-bem-warm px-5 text-[14px] font-semibold text-white shadow-[0_8px_18px_-12px_rgba(232,93,117,0.9)] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral/40 focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
            >
              {saving ? (
                <LoaderCircle className="h-4 w-4 animate-spin" strokeWidth={2} />
              ) : null}
              {isEditing ? "Save changes" : "Add supplier"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  hint,
  required,
  className,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="mb-1.5 flex items-center gap-1 text-[13px] font-medium text-muted">
        {label}
        {required ? <span className="text-coral">*</span> : null}
      </span>
      {children}
      {hint ? (
        <span className="mt-1 block text-xs text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

