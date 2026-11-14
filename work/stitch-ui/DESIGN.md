---
name: Ledger Slate
colors:
  surface: '#f8f9ff'
  surface-dim: '#ccdbf3'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e6eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d5e3fc'
  on-surface: '#0d1c2e'
  on-surface-variant: '#45464d'
  inverse-surface: '#233144'
  inverse-on-surface: '#eaf1ff'
  outline: '#76777d'
  outline-variant: '#c6c6cd'
  surface-tint: '#565e74'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#131b2e'
  on-primary-container: '#7c839b'
  inverse-primary: '#bec6e0'
  secondary: '#006c4e'
  on-secondary: '#ffffff'
  secondary-container: '#97f5cc'
  on-secondary-container: '#007353'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#2f1500'
  on-tertiary-container: '#c76c00'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2fd'
  primary-fixed-dim: '#bec6e0'
  on-primary-fixed: '#131b2e'
  on-primary-fixed-variant: '#3f465c'
  secondary-fixed: '#97f5cc'
  secondary-fixed-dim: '#7bd8b1'
  on-secondary-fixed: '#002115'
  on-secondary-fixed-variant: '#00513a'
  tertiary-fixed: '#ffdcc3'
  tertiary-fixed-dim: '#ffb77d'
  on-tertiary-fixed: '#2f1500'
  on-tertiary-fixed-variant: '#6e3900'
  background: '#f8f9ff'
  on-background: '#0d1c2e'
  surface-variant: '#d5e3fc'
typography:
  headline-lg:
    fontFamily: Hanken Grotesk
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Hanken Grotesk
    fontSize: 15px
    fontWeight: '600'
    lineHeight: 20px
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  body-sm:
    fontFamily: Hanken Grotesk
    fontSize: 11px
    fontWeight: '400'
    lineHeight: 14px
  data-numeric-lg:
    fontFamily: JetBrains Mono
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: -0.02em
  data-numeric-md:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: -0.01em
  data-numeric-sm:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '400'
    lineHeight: 14px
  table-header:
    fontFamily: Hanken Grotesk
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.05em
  badge-label:
    fontFamily: Hanken Grotesk
    fontSize: 10px
    fontWeight: '600'
    lineHeight: 12px
    letterSpacing: 0.03em
spacing:
  gutter: 0.75rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.375rem
  space-md: 0.75rem
  space-lg: 1.25rem
  space-xl: 1.75rem
---

## Brand & Style

This design system is engineered specifically for mission-critical financial reconciliation, cash registry management, and multi-SIM telecommunications float operations across Francophone Central and West Africa (CEMAC and WAEMU regions using FCFA). 

The visual personality combines the unwavering precision, data density, and trust of professional spreadsheet workbooks with the responsive clarity of modern enterprise software. The aesthetic relies on strict 1px grid architecture, high-contrast text rendering, tabular accounting alignment, and unambiguous fiscal feedback. 

Visual style pillars:
- **Financial Rigor & Density:** Utilitarian, compact, low-padding table architecture that optimizes viewport real estate for dozens of concurrent records without horizontal fatigue.
- **Auditable Clarity:** Functional tinting separates incoming liquidity (cash, mobile money float deposits) from outflows (disbursements, withdrawals, agent commissions).
- **Executive Chrome:** Slate navy foundations anchor navigation and high-level KPIs, instilling enterprise confidence for operators handling millions of FCFA daily.
- **Assisted Intelligence:** An ambient, non-intrusive voice workflow dock embedded directly into the layout for real-time dictation of cash transactions, float top-ups, and field observations.

## Colors

The palette delivers immediate cognitive distinction between operational chrome, neutral ledger boundaries, positive balances, and negative outflows.

- **Primary Canvas & Header Chrome (`#0F172A` - Slate 900):** Governs top-level application toolbars, primary system commands, active workbook tab headers, and voice drawer status backdrops. Imparts authority and frame stabilization.
- **Secondary Ledger Accent (`#047857` - Emerald 700):** Applied to credits, positive balances (`SOLDE CRÉDITEUR`), cash entries (`CASH`), Mobile Money floats (`MOMO`), and replenishment events (`APPROS`). Indicates asset liquidity and verified funds.
- **Tertiary Ledger Accent (`#D97706` - Warm Amber/Coral Tone):** Dedicated to outflows, disbursements (`DÉCAISSEMENTS`), bank cash deposits (`VERSEMENTS`), and cautionary balance thresholds.
- **Alert / Overdraft Tone (`#DC2626` - Red 600):** Exclusively reserved for negative variance, float deficits, reconciliation errors, and transaction failures.
- **Neutral Structure (`#475569` - Slate 600):** Provides intermediate metadata contrast, column headers, and structural lines.
- **Workbook Surface Architecture:**
  - Active Data Grid Surface: `#FFFFFF`
  - Alternating Ledger Row (Zebra): `#F8FAFC`
  - Ledger Grid Lines: `#E2E8F0`
  - Subtle Highlight / Focused Cell: `#EFF6FF` with `#2563EB` border.
- **Voice Intelligence Palette:**
  - Ready: `#64748B` (Neutral indicator)
  - Listening: `#0284C7` (Sky blue pulse)
  - Processing: `#8B5CF6` (Violet calculation state)
  - Clarification / Review Needed: `#F59E0B` (Amber attention)

## Typography

Typography is bifurcated into two synchronized typographic engines:

1. **Hanken Grotesk (Structural & Textual UI):** Delivers clean neo-grotesque legibility across headers, operational labels, metadata fields, agent names, and location strings. It maintains high rendering contrast at dense sizes (11px–13px) without glyph collision.
2. **JetBrains Mono (Accounting & Mathematical Data):** Required across all financial values, FCFA amounts, phone numbers, SIM identifiers, and mathematical totals. The monospace engine guarantees strict tabular figure alignment down vertical ledger columns, allowing accountants to scan thousands and millions of FCFA figures without character width jitter.

All numeric amounts must render with French currency grouping standards (e.g., `1 250 000 FCFA` using narrow non-breaking spaces between thousands).

## Layout & Spacing

The workbook layout follows a strict, high-density desktop-first architecture tailored for point-of-sale workstations, branch management laptops, and back-office cashier tablets.

- **Primary Structure:** Fixed top chrome bar (44px) housing company context, sync status, subscription indicator, and quick actions. A secondary ribbon contains workbook tab navigation and batch balance indicators.
- **Main Ledger Viewport:** Fluid 100% viewport width with a rigid horizontal scroll container capable of holding all mandatory financial columns: `REPORT`, `NOMS`, `LOCALITES`, `SIM AGENT`, `NUMEROS AGENT`, `CASH`, `MOMO`, `TOTAL`, `DÉCAISSEMENTS`, `SOLDE`, `OBSERVATIONS`, `APPROS`, `VERSEMENTS`, `SOLDES`.
- **Table Grid Metrics:**
  - Row Height (Dense/Default): 32px
  - Header Row Height: 36px
  - Column Padding: 4px horizontal inner margin (`space-xs`), ensuring maximum data visibility without horizontal clipping.
- **Voice Intelligence Surface:** Collapsible right-side pinned dock (width: 320px) or bottom compact bar (height: 48px) with status indicators, transcription feedback, and parsed entity cards ready for confirmation.

## Elevation & Depth

This system avoids heavy drop shadows, blurred skeuomorphism, and soft neomorphic gradients in favor of **Crisp 1px Ledger Borders** and **Tonal Layering**.

- **Z-Index & Border Priority:** Depth is established through hard `#CBD5E1` and `#E2E8F0` structural outlines. Every table cell shares a continuous border mesh identical to advanced spreadsheet software.
- **Active Focus Elevation:** A cell or row under inspection receives a 2px inside outline of `#2563EB` (Royal Blue) with an ambient 2px `#DBEAFE` background wash, avoiding any vertical displacement.
- **Sticky Column Chrome:** Frozen columns (`NOMS`, `SIM AGENT`, `SOLDE`) float on the horizontal scroll axis with an explicit right/left divider border of `#94A3B8` and a microscopic linear gradient shadow (`rgba(15, 23, 42, 0.06)` falling across 4px).
- **Drawers and Overlays:** The Voice Assistant drawer and Modal Reconciliations utilize a crisp 1px border with a tight, non-diffuse slate shadow: `box-shadow: -4px 0 12px rgba(15, 23, 42, 0.08)`.

## Shapes

The shape system adopts a **Sharp (0px)** foundation for the data ledger environment, referencing the uncompromising geometry of standard ledger books and physical accounting grids. 

- **Table Grid Cells, Columns, and Sheets:** Completely sharp (`0px` border-radius) to create continuous, unbroken dividing lines across data cells.
- **Input Fields & Numeric Editors:** Square-edged (`0px`) with sharp inset focus rings.
- **Pills, Badges & Voice Dock Chips:** As an intentional contrast, micro-status indicators (such as the NotchPay subscription badge and Voice state indicator pills) use localized soft curvature (`4px`) to clearly differentiate interactive meta-tokens from raw numerical table data.

## Components

### 1. Data Ledger Grid & Cells
- **Headers:** Rendered in uppercase `table-header` typography, background `#F1F5F9`, text `#334155`, bottom border 2px `#CBD5E1`.
- **Numeric Cells (`CASH`, `MOMO`, `TOTAL`, `SOLDE`):** Right-aligned, `data-numeric-md` font. Positive values rendered in `#065F46` on `#F0FDF4` hover; negative balances highlighted in `#991B1B` on `#FEF2F2`.
- **Text Cells (`NOMS`, `LOCALITES`, `OBSERVATIONS`):** Left-aligned, `body-md` font, truncated with ellipsis if exceeding column width, expandable on double-click.
- **Alternating Rows:** Even rows `#FFFFFF`, Odd rows `#F8FAFC`. Selected row highlighted in `#EFF6FF`.

### 2. Buttons
- **Primary Accounting Button:** Solid `#0F172A`, text `#FFFFFF`, 0px radius, 32px height, uppercase 12px bold. Hover: `#1E293B`.
- **Credit / Add Float Action:** Solid `#047857`, text `#FFFFFF`. Hover: `#065F46`.
- **Debit / Disburse Action:** Solid `#D97706`, text `#FFFFFF`. Hover: `#B45309`.
- **Utility / Quick Action:** White background with 1px border `#CBD5E1`, text `#334155`. Hover: `#F8FAFC`.

### 3. Voice Assistant Dock & Status Pills
- **Dock Container:** Pinned right drawer with `#0F172A` header bar and `#FFFFFF` body.
- **Status Indicator Pill:** 
  - `Ready`: Grey border (`#94A3B8`), text `#64748B`, idle grey dot.
  - `Listening`: Emerald border (`#047857`), background `#ECFDF5`, text `#065F46`, animated recording dot.
  - `Processing`: Sky blue border (`#0284C7`), text `#0369A1`, pulsing radar dot.
  - `Clarification`: Amber border (`#D97706`), background `#FFFBEB`, text `#92400E`.
- **Real-time Voice Output Card:** Displays recognized entities before writing to the sheet: e.g., *"Agent: Diallo | MOMO Appros: 500 000 FCFA | Localité: Douala"*. Includes immediate "Valider" (Enter) or "Corriger" (Esc) triggers.

### 4. Subscription & Mode Badges
- **Abonnement NotchPay Pill:** Fixed in top navigation. Background `#F8FAFC`, border 1px solid `#CBD5E1`, text `#334155`, displaying an emerald status badge: `Abonnement Annuel 25 000 FCFA NotchPay`.
- **Demo Mode Pill:** High-contrast amber badge `Mode Démo (Seed Data)` with instantaneous "Réinitialiser" text button.

### 5. Input Fields & Quick Entry Bar
- **Formula & Quick Record Bar:** Top ledger input spanning full width: fixed prompt symbol (`fx`), active cell reference box (e.g., `G14`), input line for quick transaction syntax.
- **Cell Editors:** Direct inline editors using `JetBrains Mono` for amounts and `Hanken Grotesk` for narrative logs. Zero padding offset to prevent layout shift during editing.