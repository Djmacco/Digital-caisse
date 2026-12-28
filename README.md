# Digi-Caisse

Local-first caisse and encours float desktop app. The desktop shell is Tauri 2, the UI is React/TypeScript, and the primary data store is SQLite in the operating system's application data directory.

## Prerequisites

Install the current Node.js LTS, Rust stable with the MSVC toolchain, Visual Studio Build Tools (Desktop development with C++), and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started). On Windows, run the commands below in PowerShell from this project folder.

## Configure environment values

Create the local configuration file:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set only these public desktop values:

```dotenv
# Safe to expose in the Tauri desktop build
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_or_publishable_key

```

Set Fapshi API credentials, its webhook secret, and the Supabase service-role key as Supabase Edge Function secrets only. They are not needed in the desktop `.env` and must never be exposed through a `VITE_*` variable.

## Install and run the desktop application

```powershell
npm ci
npm run tauri dev
```

Run the browser-only interface when working on UI (it uses browser local storage instead of the Tauri SQLite database):

```powershell
npm run dev
```

Validate the frontend type check and build:

```powershell
npm run build
```

Build installable desktop packages:

```powershell
npm run tauri build
```

Generated installers are placed under `src-tauri\\target\\release\\bundle`.

## Standalone Web PWA

The installable web application lives in the separate [`web`](web) folder. It mounts the same two workflows as the desktop app: Caisse and Encours float, with Excel import/export and account synchronization. Its phone navigation uses a bottom bar. Follow [web/README.md](web/README.md) to run it locally or deploy it to Vercel with **Root Directory** set to `web`. Add only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to Vercel.

Apply the SQL migrations in timestamp order, including `202610310001_caisse_separate_disbursements.sql`, `202611140001_active_subscription_data_access.sql`, and `202611180001_mobile_realtime_publication.sql`. The latter enables database change events for both transaction tables.

The desktop app's **Synchronisation** settings show a QR code for [Digi-Caisse Web](https://digital-caisse.vercel.app/). Scan it with a phone camera to open the web app. On Android, install it from Chrome's app menu; on iPhone, use Safari's **Share → Add to Home Screen**.

For live two-way sync, both apps must be online and signed in to the same active subscribed account. The web app saves changes to browser local storage first, then synchronizes when online. Cloud changes arrive on the connected desktop through Supabase Realtime and the existing conflict-aware local sync engine. Local desktop edits remain on that device until it can sync.

## Local ledger rules

- Caisse stores only source values. `TOTAL = CASH + MOMO`; `SOLDE` is recalculated in date/number order as the previous balance plus cash and MOMO less disbursements.
- Float `SOLDES` is recalculated per agent from prior balance plus APPROS less VERSEMENTS.
- Transaction numbers are retained on edits and deletion does not renumber remaining rows.
- Amounts are integer XAF values in SQLite (no floating point money).
- Demo values are opt-in sample data in development builds only, carry a demo entitlement, and are excluded from cloud sync.
- The first Supabase account to sync is bound to that local database; sync rejects a different account rather than uploading one user's records into another account.

## Excel import and export

Use **Importer Excel** in the sidebar to add data from the existing French workbook format. The importer recognizes the `caisse` sheet with `NOMS`, `LOCALITES`, `CASH`, `MOMO`, and `DECAISSEMENTS`, and the `encours float` sheet with `NOMS`, `NUMEROS`, `APPROS`, and `VERSEMENTS`.

Imported source values are added to the local SQLite database. The application recalculates `TOTAL`, `SOLDE`, and `SOLDES`; it does not import Excel formula results as financial source data. Rows that do not contain a date use the date of the import, because the original supplied workbook layout has no transaction-date column.

Use **Exporter Excel** to download a two-sheet `.xlsx` workbook named `encours float` and `caisse`. It preserves the supplied French headers, column arrangement, merged header groups, and Excel formulas for the calculated amount and balance columns.

## Supabase migration and Edge Functions

Create a Supabase project, then sign in and link this folder to it. Replace `YOUR_PROJECT_REF` with the reference shown in the Supabase project settings:

```powershell
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

`db push` applies every pending migration in timestamp order, including the ledger tables, Row Level Security policies, subscription activation, split cash/MOMO disbursements, paid-subscription enforcement, and mobile Realtime publication.

Set server secrets. Copy each value from `.env`; use your actual values in place of the placeholders:

```powershell
npx supabase secrets set --project-ref YOUR_PROJECT_REF FAPSHI_API_URL=https://live.fapshi.com
npx supabase secrets set --project-ref YOUR_PROJECT_REF FAPSHI_API_USER=YOUR_FAPSHI_API_USER
npx supabase secrets set --project-ref YOUR_PROJECT_REF FAPSHI_API_KEY=YOUR_FAPSHI_SECRET_API_KEY
npx supabase secrets set --project-ref YOUR_PROJECT_REF FAPSHI_WEBHOOK_SECRET=YOUR_FAPSHI_WEBHOOK_SECRET
npx supabase secrets set --project-ref YOUR_PROJECT_REF SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
```

`SUPABASE_URL` and `SUPABASE_ANON_KEY` are provided to deployed Edge Functions by Supabase. Do not add either secret key to the app source or a `VITE_*` setting.

Deploy the payment functions:

```powershell
npx supabase functions deploy start-subscription --project-ref YOUR_PROJECT_REF
npx supabase functions deploy verify-subscription --project-ref YOUR_PROJECT_REF
npx supabase functions deploy fapshi-webhook --project-ref YOUR_PROJECT_REF
```

Configure Supabase Auth to enable email/password sign-in and add your approved production redirect URL. In your Fapshi service settings, configure the HTTPS webhook URL and the same webhook secret as `FAPSHI_WEBHOOK_SECRET`:

```text
https://YOUR_PROJECT_REF.supabase.co/functions/v1/fapshi-webhook
```

The webhook is only a notification; the Edge Function fetches the canonical Fapshi transaction status and confirms the 25,000 XAF amount and internal payment reference before activating the subscription. The desktop's **Vérifier paiement** action uses that same server-side verification. The annual paid period begins after the verified payment, not when the app is installed.

Fapshi Direct Pay must be enabled for your service before live mobile money prompts will work. Fapshi notes that Direct Pay can be off by default for live services; complete sandbox testing and request activation from Fapshi support if needed.

### Local Supabase migration testing

With Docker running, these commands start a local Supabase stack and apply all migrations. They are optional for normal development against a hosted project.

```powershell
npx supabase start
npx supabase db reset
npx supabase status
```

Stop the local stack when finished:

```powershell
npx supabase stop
```

The desktop only receives the Supabase public key. Row Level Security scopes ledger rows to the authenticated account. Fapshi API credentials and Supabase service-role credentials are used only by server-side Edge Functions.

## Current integration boundary

Payment and sync actions require an operator-owned Supabase project, Auth configuration, Fapshi service credentials, Edge Function deployment, and webhook configuration. Until these are configured, the UI reports that cloud is unconfigured and retains local operation. Supabase grants existing accounts without a subscription record 11 months of included access from rollout, and new accounts receive 11 months from signup; this is enforced by the database and is not displayed as a trial. Verified payments then activate a paid 12-month term. Use Fapshi sandbox credentials and `https://sandbox.fapshi.com` for integration testing before switching to live credentials and `https://live.fapshi.com`.

The browser speech-recognition adapter is a small convenience for dictating a CASH entry; it is not the full AI command processor. It pre-fills the normal form and requires the operator to review and save.
