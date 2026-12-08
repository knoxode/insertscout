# UI foundation audit

Audit for #92. It records the current primitives, the pages that bypass them,
the duplicated patterns and a proposed file plan for #93. It does not change UI
behaviour.

## Scope

Every route group under `apps/web/src/app` was inspected, plus the shared
primitives in `apps/web/src/components/ui` and the domain UI in
`apps/web/src/ui`.

| Route group | Main screens/components |
|---|---|
| `(public)/auth` | `AuthBox`, `EmailFormView`, `ResetPasswordForm`, social buttons |
| `(protected)/(users)` | overview, `projects/newproject`, project draft/running/failed/completed, references, visualise, account settings |
| `(protected)/(admin)` | dashboard, logs, runs list/detail, users, email test |
| `(onboarding)/onboarding` | single 400-line client carousel |
| root / modal | landing page, `@modal/(.)account-settings` |

## Primitive inventory

`apps/web/src/components/ui` contains ten components. `panel.tsx` exports the
largest primitive set.

| File | Exports | Notes |
|---|---|---|
| `panel.tsx` | `Panel`, `panelClass`, `PanelHeader`, `Eyebrow`, `eyebrowClass`, `PageCard`, `Alert`, `EmptyState`, `Field`, `fieldControlClass` | The real design-system core; `docs/design-primitives.md` only documents this file. |
| `DataTable.tsx` | `DataTable` | One table contract; currently always renders page size and pagination. |
| `button.tsx` | `Button` | Variants used across screens. |
| `card.tsx` | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` | shadcn-style shell. |
| `input.tsx` | `Input` | Bare `h-8` control; most forms do not use it. |
| `badge.tsx` | `Badge`, `badgeVariants` | Status and role badges. |
| `page-header.tsx` | `PageHeader` | Page banner. |
| `stat-card.tsx` | `StatCard` | Admin/summary metric tile. |
| `carousel.tsx` | carousel primitives | Onboarding. |
| `constellation.tsx` | background | Public/landing motion. |

`docs/design-primitives.md` documents `panel.tsx` and a short "migrated" list,
but not `Button`, `Card`, `Input`, `Badge`, `DataTable` or `StatCard`.

## Findings

### 1. Two UI layers, with an incomplete map

- `components/ui/` holds reusable primitives.
- `ui/` holds 40+ domain components, some of which are effectively primitives
  (`summary-card`, `health-cards`, `stat-cards`, `log-copy-button`).
- `docs/design-primitives.md` does not describe the boundary, so a new page can
  reasonably copy either layer.

**Direction:** keep `components/ui` as the only primitive layer; move reusable
domain widgets there or document them as domain-specific.

### 2. Status semantics are centralised but not obeyed

`apps/web/src/lib/presentation/status.ts` has `statusPillClass`,
`statusBadgeVariant`, `statusLabel`, `projectStatusClass`, `provenanceClass` and
log-level helpers. Callers still diverge:

- `ui/user/projects/overview-page/summary-row.tsx:9-19` hardcodes
  `text-orange-400`, `text-yellow-400`, `text-red-400`.
- `ui/user/projects/overview-page/projects-columns.tsx:42-48` prints the raw
  enum value inside `statusPillClass` instead of `statusLabel`.
- `ui/admin/admin-runs-table.tsx:23-27` does the same for run status.
- `ui/user/projects/individual-project/DraftProjectScreen/DraftProjectScreen.tsx:307-311`
  has a local status-colour map; lines 191-227 hand-roll orange/emerald CTA
  buttons.
- `ui/detection/DetectionRationale.tsx:16-20`, `ui/admin/health-cards.tsx:78-79`,
  `ui/admin/log-auto-refresh.tsx:31-41`, `ui/user/account/AccountSettings.tsx:80-81`
  and `ui/user/account/DeleteAccountCard.tsx` each define their own colour sets.
- `packages/core/src/domain/vocabulary.ts:68-86` has labels only; no icons,
  descriptions or permitted actions.
- `STATUS_LABEL.DRAFT` is `"In Preparation"` while the draft UI says `"Draft"`
  (`DraftProjectScreen.tsx:156`).

**Direction:** one `statusMeta(kind, status)` helper returning label, colour,
icon, description and allowed actions, with distinct `project`, `job`, `run`,
`sampleUpload`, `logLevel` namespaces.

### 3. No surface/type token layer

`apps/web/src/app/globals.css` has colour variables and Roboto, but no surface
levels or type scale. Surface opacity is repeated as `bg-card/30`,
`bg-card/40`, `bg-card/60`, `bg-card/70`, `bg-neutral-900/40`, `bg-neutral-900/70`,
`bg-white/5`, `bg-neutral-950/...` across `panel.tsx`, `DataTable`, auth and
onboarding.

Text sizes are similarly per-component: `text-xs`, `text-sm`, `text-base`,
`text-lg`, `text-3xl` with different neutral shades.

**Direction:** add semantic CSS variables/tokens for surfaces, elevation, text
roles, borders and focus rings; expose them through `Panel`/`PageCard`/`Field`
rather than adding more opacity values.

### 4. Inputs and form fields have several recipes

- `components/ui/input.tsx` is a compact `h-8` shadcn input.
- `panel.tsx:227-228` defines `fieldControlClass` with an orange focus ring.
- `auth/EmailFormView.tsx:84-107` has a green focus/indigo hover recipe.
- `auth/AuthBox.tsx:112-130` duplicates a reset-password input/button recipe.
- `app/(public)/auth/reset-password/ResetPasswordForm.tsx:85-107` has an indigo
  recipe.
- `app/(protected)/(users)/projects/newproject/page.tsx:81-161` hand-rolls
  labels, inputs, errors, cancel and submit buttons.
- `references/ReferenceUploadCard.tsx:216-252` uses placeholders instead of
  labels and a separate select recipe.

`Field` exists but is only used by `DraftReferenceSection` and `admin/log-filters`.

**Direction:** one `Field` + `FormControl` + `FormError` contract, with variants
for compact filters and auth/hero pages. Migrate `newproject` and the auth
reset/forgot forms first.

### 5. Upload is one component but not one behaviour

`ui/references/ReferenceUploadCard.tsx` is the single upload UI for references
and samples. It handles preflight and server errors, but:

- metadata fields are placeholders with no persistent labels or required marker
  (lines 216-236);
- the file input is a native hidden input with a "Choose files" label
  (lines 256-276), with no drag-and-drop, file sizes, progress or per-file
  errors;
- duplicate-submit protection is only `disabled={loading}` (line 278);
- a single `error` string covers metadata, preflight and server failures
  (lines 68, 75-104, 283).

**Direction:** split into `UploadCard` (title/description/children),
`FileDrop` (selection, size list, progress, per-file errors) and
`UploadMetaFields` (labels/required/hints). Keep `ReferenceUploadCard` as the
reference-specific wrapper.

### 6. `DataTable` is the only table, but its contract is too narrow

`components/ui/DataTable.tsx`:

- always shows the page-size selector and footer (lines 123-151, 212-238);
- fixed page-size options `5/10/25/50/100` and default 5 (lines 52-55, 146-150);
- no sorting affordances, row-action menu, row click, long-ID handling or
  sticky header;
- empty state is a single table cell (lines 197-205), not the existing
  `EmptyState` primitive;
- consumers add their own action columns and raw links
  (`projects-columns.tsx:80-108`, `CompletedSamplesSection.tsx:149-204`,
  `admin-runs-table.tsx:83-104`).

**Direction:** extend the existing component with
`pageSizeOptions`, `hidePaginationWhenSinglePage`, `enableSorting`,
`rowActions`, `onRowClick`, `getRowId` and `toolbar`; default to no pagination
for a single page. Do not create per-page table variants.

### 7. Navigation is accessible; role composition is unclear

`ui/nav-bar/sidenav.tsx` already implements Escape, focus trap, scroll lock,
aria labels and a mobile drawer (lines 14-98, 141-195). The open question is
composition: `user.tsx` and `admin.tsx` render one long sidebar for
admin/developer users, with no workspace switch.

**Direction:** do not rebuild the drawer. Decide the workspace model in #94 and
keep the existing accessibility behaviour.

### 8. Pages that bypass the system

| Area | Bypass |
|---|---|
| `projects/newproject` | Full local glass shell, labels, inputs, buttons (`page.tsx:14-167`). |
| Auth | `AuthBox` forgot-password form and `ResetPasswordForm` duplicate `EmailFormView` controls. |
| Onboarding | Local carousel panels, badges and buttons (`app/(onboarding)/onboarding/page.tsx`). |
| Landing | Local hero/CTA styles (`app/page.tsx`). |
| Admin logs | `log-table.tsx` (536 lines) and `log-filters.tsx` (379 lines) use dense local controls; some density is deliberate. |
| Account | `AccountSettings.tsx` (491 lines) and `DeleteAccountCard.tsx` (244 lines) mix local panels, badges and buttons. |

Auth, onboarding and landing may keep expressive local shells, but their
controls should use the same tokens and field/button primitives.

### 9. Documentation drift

`docs/design-primitives.md` is a short migration note, not an inventory. It
should either become the design-system map or point to this audit plus #93.
`docs/visual-validation.md` was corrected in #103; the Next generated-rules
claim is no longer true.

## Proposed file plan for #93

### A. Tokens and surfaces

- `apps/web/src/app/globals.css`: surface, text, border, focus and status
  variables.
- `apps/web/src/components/ui/panel.tsx`: consume tokens; remove repeated
  opacity values.
- `apps/web/src/components/ui/stat-card.tsx` and
  `ui/user/projects/overview-page/summary-card.tsx`: one metric tile.

### B. Status metadata

- `packages/core/src/domain/vocabulary.ts`: add descriptions and allowed
  actions per state; keep labels.
- `apps/web/src/lib/presentation/status.ts`: add `statusMeta` and icon mapping;
  keep existing helpers as thin wrappers during migration.
- Migrate: `summary-row.tsx`, `projects-columns.tsx`, `admin-runs-table.tsx`,
  `DraftProjectScreen.tsx`, `DetectionRationale.tsx`, `health-cards.tsx`,
  `AccountSettings.tsx`, `DeleteAccountCard.tsx`.

### C. Table contract

- `apps/web/src/components/ui/DataTable.tsx`: new optional props; default
  single-page behaviour; use `EmptyState`.
- Migrate consumers: references tables, admin runs/users, draft samples,
  completed samples, overview/recent activity.
- Keep action columns, but move repeated "View/Delete" markup into a shared
  `RowActions` helper.

### D. Form and upload primitives

- `apps/web/src/components/ui/panel.tsx`: promote `Field`/control variants.
- New `apps/web/src/components/ui/form.tsx` or `field.tsx`: `FormError`,
  `FormHint`, required marker.
- New `apps/web/src/components/ui/upload.tsx`: `UploadCard`, `FileDrop`,
  `FileList`, `UploadProgress`.
- Migrate `ReferenceUploadCard`, `projects/newproject`, `AuthBox` forgot form
  and `ResetPasswordForm`.

### E. Navigation

Only after #94 decides the workspace model. Keep `sidenav.tsx` behaviour.

## Decisions for #93

- Brand accent vs semantic status colours (auth purple, draft green).
- Whether authenticated pages get a dimmer background.
- Whether a table row click navigates or only the row-action menu does.
- Whether admin/developer gets a workspace switch, or one grouped sidebar.

## Non-goals

- No scientific wording or confidence changes (that is #95).
- No lifecycle/readiness redesign (that is #94).
- No new table or design-system dependency.
- No pixel-perfect visual baseline (that is #101).

## Acceptance mapping

- Every route group is covered in the scope table.
- Reusable vs one-off components are listed above.
- Duplicated colour/type/table/form patterns have paths and a proposed owner.
- #93 has a concrete file plan.
- No behaviour change in this audit.
