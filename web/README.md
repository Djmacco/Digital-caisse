# Digi-Caisse Web PWA

This is the standalone browser/PWA deployment for Digi-Caisse. It mounts the same Caisse and Encours float ledgers, fixed calculation rules, Excel import/export, local browser storage, and Supabase sync engine used by the desktop app. On phones, the two ledgers and Excel import/export are available in a compact bottom navigation bar. Receipt generation, voice assistant, and editable formula screens are intentionally not part of this focused edition.

## Local development

Run these commands from this `web` directory:

```powershell
npm install
npm run dev
```

Create `web/.env.local` with the public Supabase settings:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

Never put a Supabase service-role key or Fapshi secret in this file.

## Vercel deployment

Import the repository into Vercel and set **Root Directory** to `web`. Vercel will use `npm run build` and `dist`. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as project environment variables, then deploy. Set the resulting HTTPS web URL in the desktop `.env` as `VITE_MOBILE_VIEWER_URL` and rebuild the desktop to refresh its QR code. The web app can be installed from the browser menu on supported phones.

Apply the repository Supabase migrations in timestamp order, including `202611140001_active_subscription_data_access.sql` and `202611180001_mobile_realtime_publication.sql`. The last migration enables row-change broadcasts. Sign in to the same account in web and desktop; while both are online, web edits are sent to Supabase and the desktop receives them through Realtime then runs its existing conflict-aware sync. Desktop-originated synchronized changes are also received by the web app. Browser data entry still saves to browser local storage first and queues sync if offline.

The calculation implementation is shared with desktop. `TOTAL`, `SOLDE`, and `SOLDES` are recalculated from source transaction values; the cloud stores source values only. Excel import adds rows and preserves dates from the workbook; Excel export uses the existing workbook generator.

## Build

```powershell
npm run build
```
