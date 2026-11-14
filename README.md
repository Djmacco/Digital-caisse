# Digi-Caisse

Local-first caisse and encours float desktop app. The desktop shell is Tauri 2, the UI is React/TypeScript, and the primary data store is SQLite in the operating system's application data directory.

## Prerequisites

Install the current Node.js LTS, Rust stable with the MSVC toolchain, Visual Studio Build Tools (Desktop development with C++), and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started). On Windows, run the commands below in PowerShell from this project folder.

## Configure environment values

Create the local configuration file:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set these values:

```dotenv
# Safe to expose in the Tauri desktop build
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_or_publishable_key

# Server-side values: set them as Supabase Edge Function secrets only
NOTCHPAY_API_URL=https://api.notchpay.co
NOTCHPAY_API_KEY=your_notchpay_secret_api_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

`NOTCHPAY_API_URL` defaults to `https://api.notchpay.co` when it is absent. Do not rename payment or service-role settings to `VITE_*`; Vite would expose them to the desktop client.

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

## Mobile transaction viewer (Vercel)

The `/mobile` route is a responsive, read-only portal for the same Supabase account. It supports Caisse/Float browsing, month and name filtering, and browser print-to-PDF on a phone. The QR code in **Configuration → Données et abonnement** opens this route; users still sign in, and the portal only loads data for an active, unexpired subscription.

1. In Vercel, import this repository with the project root set to this folder, build command `npm run build`, and output directory `dist`.
2. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_MOBILE_VIEWER_URL=https://YOUR_VERCEL_DOMAIN/mobile` to the Vercel project. These are frontend settings; never add a service-role key or NotchPay secret to a `VITE_` variable. Redeploy after changing environment variables.
3. In Supabase Authentication URL settings, set the deployed site URL and allow the Vercel domain for sign-in links.
4. Apply the SQL migrations in timestamp order. In particular, make sure `202610310001_caisse_separate_disbursements.sql` and `202611140001_active_subscription_data_access.sql` are applied to the same Supabase project. The latter makes active subscription status a database security rule for both Caisse and Float cloud records.
5. Put the same `VITE_MOBILE_VIEWER_URL` value in the desktop `.env` and rebuild the Tauri installer so its QR code points to the deployed portal.

The desktop syncs at sign-in/reconnect and every 10 minutes while it is open, online, and the signed-in account has an active subscription. It cannot upload local-only records while the desktop is closed. The mobile portal reads the latest cloud copy; tap refresh after a sync interval if you want to fetch newer records.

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

`db push` applies `supabase/migrations/202609300001_core_cloud.sql`, including the tables, Row Level Security policies, and idempotent subscription activation function.

Set server secrets. Copy each value from `.env`; use your actual values in place of the placeholders:

```powershell
npx supabase secrets set --project-ref YOUR_PROJECT_REF NOTCHPAY_API_URL=https://api.notchpay.co
npx supabase secrets set --project-ref YOUR_PROJECT_REF NOTCHPAY_API_KEY=YOUR_NOTCHPAY_SECRET_API_KEY
npx supabase secrets set --project-ref YOUR_PROJECT_REF SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
```

`SUPABASE_URL` and `SUPABASE_ANON_KEY` are provided to deployed Edge Functions by Supabase. Do not add either secret key to the app source or a `VITE_*` setting.

Deploy the payment functions:

```powershell
npx supabase functions deploy start-subscription --project-ref YOUR_PROJECT_REF
npx supabase functions deploy verify-subscription --project-ref YOUR_PROJECT_REF
npx supabase functions deploy notchpay-webhook --project-ref YOUR_PROJECT_REF
```

Configure Supabase Auth to enable email/password sign-in and add your approved production redirect URL. In the NotchPay merchant dashboard, create a `payment.complete` webhook pointing to:

```text
https://YOUR_PROJECT_REF.supabase.co/functions/v1/notchpay-webhook
```

The function treats the webhook as a hint and verifies the canonical payment with NotchPay before activating. The desktop's **Vérifier paiement** action also requests server-side verification; returning from the hosted payment page never activates an entitlement.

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

The desktop only receives the Supabase public key. Row Level Security scopes ledger rows to the authenticated account. NotchPay API credentials and Supabase service-role credentials are used only by server-side Edge Functions.

## Current integration boundary

Payment and sync actions require an operator-owned Supabase project, Auth configuration, NotchPay merchant credentials, deployment, and callback/webhook URLs. Until those are configured, the UI reports that cloud is unconfigured and retains local operation. Do not ship a production build before deploying and reviewing the server functions, configuring secrets/redirects, and running a real NotchPay sandbox verification.

The browser speech-recognition adapter is a small convenience for dictating a CASH entry; it is not the full AI command processor. It pre-fills the normal form and requires the operator to review and save.
