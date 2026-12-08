# Design primitives

Shared shell and control primitives live in
`apps/web/src/components/ui/panel.tsx`.

For the full inventory, bypasses and the #93 file plan, see
[the UI foundation audit](ui-foundation-audit.md).

| Primitive | Use |
|---|---|
| `Panel` | Neutral/warning/danger/success/accent surfaces |
| `PanelHeader` | Title, description and optional right-hand action/status |
| `Eyebrow` | Small uppercase section label |
| `Alert` | Inline info/warning/danger/success notice |
| `EmptyState` | Centered no-results content |
| `Field` | Label + control + hint |
| `fieldControlClass` | Native select/text-control styling |
| `PageCard` | Translucent page banner/table card shell |
| `panelClass` | Panel classes for elements that cannot use `Panel` (for example a form) |

## Migrated

- Draft project screen panels, checklist, next-action card, snapshot and step cards.
- Draft reference fields/selects and start-analysis notices.
- Admin log table/filters and log/run notices.
- Overview page banner, project header, DataTable and reference upload card.
- Onboarding review notice.
- `text-bs` typo in the JBrowse card.

## Deliberately local

- Auth/onboarding glass panels and hero layouts: their backdrop, radius and
  shadow recipes are specific to those pages.
- JBrowse's embedded viewer chrome.
- Form-specific input variants in `newproject` and `log-filters` where the
  control is denser than the shared field class.
- Status/verdict badges: they already use `Badge` and
  `lib/presentation/status.ts`; the biological wording stays with
  `DetectionRationale`.
- Table cell layout and column definitions.
