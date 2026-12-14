# Bem Cabin Solutions

Executive aviation cabin operations and crew management. The app brings flight and manifest overview, a live catering supplier directory, cabin SOPs, and flight readiness into one calm, crew-first workspace.

> Juntos somos bem melhores. Together we are much better.

## Stack

- Next.js 16 App Router (React) + TypeScript
- Tailwind CSS v4 with Bem design tokens in `src/app/globals.css`
- `lucide-react` outline icons
- Supabase for the live supplier directory

The project is built on the existing Next.js App Router project. Tailwind CSS v4 and lucide-react are used throughout.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Live community catering supplier directory (Supabase) — open to all visitors, no login |
| `/dashboard` | Flight & Manifest overview with interactive PAX / CREW counters and quick navigation |
| `/catering` | Live community catering supplier directory (Supabase) |
| `/sops` | Cabin SOP library scaffold |
| `/flight-prep` | Interactive flight readiness checklist |

## Brand assets

- Full lockup with `CABIN SYSTEMS` caption: `public/bem-logo.png`
- Caption-free header wordmark: `public/bem-logo-mark.png`
- App icon: `public/bem-icon.png` (512px) and `public/bem-icon-192.png` (192px)
- App Router favicon: `src/app/icon.png`
- Apple touch icon: `src/app/apple-icon.png`
- PWA manifest: `src/app/manifest.ts`

The official wordmark sits in the top-right header pill and links back to `/dashboard`.

## Design system

- Canvas: `#F7F5F0`; cards: `#FFFFFF`; borders: `#E6E1D6`
- Ink: `#1E1E1E`; muted: `#6E6A63`; bronze: `#8C6D46`; sand: `#EFECE6`
- Warm gradient: `linear-gradient(135deg, #E85D75 0%, #F4A259 100%)`
- Cool gradient: `linear-gradient(135deg, #52487E 0%, #4A7C7E 100%)`
- Headings: Plus Jakarta Sans; editorial callouts: Lora

The color tokens, font variables, and `.bg-bem-warm`, `.bg-bem-cool`, `.bg-bem-warm-soft`, and `.bg-bem-cool-soft` utilities live in `src/app/globals.css`.

## Catering directory / Supabase

The directory reads from the `suppliers` table in Supabase.

1. Add your project credentials to `.env.local`:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```

2. If the app shows `permission denied for table suppliers`, run `supabase/grants.sql` in the Supabase SQL editor.
3. The Add / Edit forms need the INSERT / UPDATE grants and policies at the bottom of `supabase/grants.sql`. If the directory is readable but edits fail, run that file again to add the UPDATE grant.
4. After enabling UPDATE, re-run `node scripts/import-master-directory.mjs` to apply pending supplier updates, station-note renames, and advisory reclassifications.
5. Run `supabase/reviews.sql` to create/confirm the community reviews table, its indexes, and the anon SELECT / INSERT policies.
6. Migrate existing supplier notes into anonymous community comments:

   ```bash
   node scripts/migrate-notes-to-reviews.mjs --dry-run
   node scripts/migrate-notes-to-reviews.mjs
   ```

   The migration reads suppliers with `entry_type = 'supplier'` and non-empty `note_content`, excludes station notes, inserts `Anonymous Crew` comments, infers a 5-star rating for clear praise and a 1-star rating for blacklist/avoid warnings, leaves neutral notes unrated, and skips identical anonymous comments on re-runs.

Favorites are stored in `localStorage` under `bem:favorites`.

### Re-importing the master directory

`master-directory.txt` contains the directory text (5 regions, 160 city/area headers, 354 bullets). The importer parses 347 entries: 283 suppliers + 64 station notes. To preview or refresh Supabase:

```bash
node scripts/import-master-directory.mjs --dry-run
node scripts/import-master-directory.mjs
```

The script uses `@supabase/supabase-js`, splits 4-letter ICAO and 3-letter IATA codes, stores all note text in `note_content`, creates `{City} — Station Note` records for airport advisories, and deduplicates by normalized name + city with a city-scoped token-overlap fallback for combined bullets. Existing rows are updated without changing their `is_featured` flag.

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run lint
npm run build
```

## GDPR / listing requests

- `src/lib/sanitize.ts` removes personal crew attributions and neutralizes accusatory language in supplier notes and review comments on read. New supplier notes and new crew comments are sanitized before they are written.
- Run the one-time sanitizer:

  ```bash
  node scripts/sanitize-directory.mjs
  ```

  It scans all suppliers and reviews, writes `supabase/sanitize-directory.generated.sql`, and attempts live writes. The current anon role does not have UPDATE on `suppliers` or `reviews`, so the live write is blocked with `42501`. Run the generated SQL in the Supabase SQL editor, or add `SUPABASE_SERVICE_ROLE_KEY` to `.env.local` and re-run the script.
- Run `supabase/gdpr.sql` once to add the `request_type`, `business_email`, `message`, and `supplier_name` columns plus the anon INSERT policy to `supplier_updates` before using the claim/removal flow.
- Every supplier card and the reviews drawer include a `Claim or remove listing` link. The footer includes the Auta Cabin Systems badge and a `Privacy & Directory Terms` modal covering public business data, moderated crew comments, and UK/EU GDPR Article 17 erasure requests.

## Notes

- There is no login or authentication flow. `/` opens the supplier directory directly, and every community feature (search, region filters, crew comments, adding a supplier, and claim/removal requests) works for anonymous visitors without an account.
- The Cabin SOPs page is a branded library scaffold. The Flight Prep page includes an interactive readiness checklist.
- The supplier directory retains the existing Supabase search, region filters, favorites, add/edit modal, and copy-to-clipboard actions.
- Each supplier card shows its latest community comment below the contact details and above the action pills. The card links to the reviews drawer, where all comments are listed and crew can post an anonymous or named comment with an optional rating. Comments are also included in directory search.


## Favorites (creator-only)

The "mark as favorite" star on supplier cards is restricted to the site creator.`n
There is no login system yet, so the creator is identified by configuration in `src/lib/creator.ts`: `NEXT_PUBLIC_CREATOR_EMAIL` (default `bemcabinsystems@gmail.com`) and `NEXT_PUBLIC_CREATOR_PASSPHRASE` (default `bem-creator-unlock`). Unlock once per browser by visiting `/?creator_unlock=<passphrase>`. Non-creators never see the star button, and the favorites store (localStorage) refuses writes without a creator session. Favorites have no server endpoint/table today - real multi-user enforcement requires Supabase Auth plus a favorites table with RLS.
