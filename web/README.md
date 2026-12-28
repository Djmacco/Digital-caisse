# Digi-Caisse Web PWA

This is the standalone browser/PWA deployment for Digi-Caisse. It mounts the same application as the desktop build, with a phone-first layout and bottom navigation on small screens. It includes Caisse, Encours float, receipt preview/printing, Excel import/export, settings, subscription payment through Fapshi, local browser storage, and Supabase synchronization. The web client contains no NotchPay integration.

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

Import the repository into Vercel and set **Root Directory** to the repository root (`.`). The root `vercel.json` runs `npm run build:web` and publishes `web/dist`. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as Vercel project environment variables, then deploy. Set the resulting HTTPS web URL in the desktop `.env` as `VITE_MOBILE_VIEWER_URL` and rebuild the desktop to refresh its QR code. The web app can be installed from the browser menu on supported phones.

Apply the repository Supabase migrations in timestamp order, including `202611140001_active_subscription_data_access.sql` and `202611180001_mobile_realtime_publication.sql`. The last migration enables row-change broadcasts. Sign in to the same account in web and desktop; while both are online, web edits are sent to Supabase and the desktop receives them through Realtime then runs its existing conflict-aware sync. Desktop-originated synchronized changes are also received by the web app. Browser data entry still saves to browser local storage first and queues sync if offline.

The calculation implementation is shared with desktop. `TOTAL`, `SOLDE`, and `SOLDES` are recalculated from source transaction values; the cloud stores source values only. Excel import adds rows and preserves dates from the workbook; Excel export uses the existing workbook generator.

## Cloud recovery and sync scope

Cloud sync stores Caisse and Encours float transaction records in the authenticated user's Supabase account. It synchronizes structured records, not arbitrary files: exported Excel files, receipt logos, company profile values, and local formula preferences are not cloud backups. Keep an exported workbook as a separate backup when those records or settings must be preserved outside the account.

To recover synchronized registers on a replacement computer or phone, install/open Digi-Caisse, sign in to the same Digi-Caisse account, and use **Synchroniser** (or wait for automatic sync while online). Cloud data is downloaded into that device's local database. A record that was entered on a device but never synchronized cannot be recovered from Supabase. Check that the app reports **Synchronisé** before relying on cloud recovery.

Authentication currently uses the Digi-Caisse email and password. A Gmail address can be the account email, but Google sign-in/OAuth is not currently implemented. Google OAuth would need to be configured in Supabase and added to the app before a user could sign in with Google's button.

Cloud record access is protected by Supabase Row Level Security and requires an active subscription entitlement. Current database migrations grant accounts an included 11-month active access period; after that, a verified Fapshi payment activates/extends access. Desktop and web must use the same Supabase account to see the same company's records. Each account's cloud records are isolated from other accounts.

## Build

```powershell
npm run build
```
