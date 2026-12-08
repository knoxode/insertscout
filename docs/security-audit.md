# Security and data-ownership audit

Read-only audit for #99. It records the current auth/ownership boundaries,
confirmed controls, findings and the demo-account threat model. No permission,
schema or behaviour change is included.

## Method

Inspected the auth setup, every API route under `apps/web/src/app/api`, the
protected/admin layouts, server actions, storage serving, upload finalisation,
worker/web callbacks and logger redaction. Findings were checked against the
database query that actually enforces ownership, not only the route guard.

## Route matrix

| Route | Method | Authentication | Ownership / role | Assessment |
|---|---|---|---|---|
| `/api/auth/[...all]` | GET/POST | Better Auth | n/a | Delegated to Better Auth. |
| `/api/storage/[...key]` | GET | session required | `apiFileRetrieve` resolves the namespace to a user-scoped query | Good; path traversal is blocked and ownership is DB-backed. |
| `/api/admin/storage/[...key]` | GET | session + `isAdmin` | requires `?owner=`, then validates the path belongs to that owner | Good; admin-only and logged. |
| `/api/projects` | POST | session | `userId = session.user.id` | Good. |
| `/api/projects/[id]` | DELETE | session | `findProjectOwnedByUser` | Good. |
| `/api/samples/[id]` | DELETE | session | `findSampleUploadOwnedByUser` | Good. |
| `/api/references/assemblies/[id]` | DELETE | session | `deleteReference` requires owner, `provenance = USER`, not deleted | Good. |
| `/api/references/annotations/[id]` | DELETE | session | same as above | Good. |
| `/api/upload-reference` | POST | session | server sets `userId`; annotation `assemblyId` is owner/global validated | Good. |
| `/api/projects/upload-sample` | POST | session | project owner checked before upload | Good. |
| `/api/account` | PATCH/DELETE | session | self only; DELETE re-authenticates with password | Good, with an OAuth-only gap below. |
| `/api/email/project-completed` | POST | bearer `WORKER_WEBHOOK_TOKEN`, timing-safe | project owner and user cross-checked | Good; fails closed if token is unset. |
| `/api/onboarding/complete` | POST | session | self only | Good. |

## Confirmed good controls

- **Protected pages** redirect to `/auth/login` in `app/(protected)/layout.tsx`;
  admin pages additionally require `isAdmin` in `app/(protected)/(admin)/layout.tsx`.
- **Admin actions** re-check `requireAdmin()` in `lib/admin/actions.ts`, not only
  the layout.
- **Storage traversal** is blocked by `packages/storage/src/backend/localBackend.ts`
  (`resolvePath` rejects paths outside the base directory).
- **Storage ownership is not path-trusting.** `apiFileRetrieve` maps artifacts
  through `artifacts → job_runs → jobs → projects.userId`, and references through
  owner/global queries. Unknown namespaces fail closed.
- **Upload authority** comes from the session, never the form. Annotation
  assembly and sample project IDs are re-checked server-side.
- **Reference deletion** is owner-scoped (`findOwnedAssemblyForDeletion` /
  `findOwnedAnnotationForDeletion` require `ownerUserId`, `provenance = USER`,
  and `deletedAt IS NULL`).
- **Worker callback** uses a timing-safe bearer compare and verifies the project
  belongs to the supplied user. The worker loads job context from the database;
  it does not trust user/project IDs from the queue payload.
- **Logger redaction** covers authorization/cookie headers, password, token,
  secret, API keys, access/refresh tokens and email fields.
- **Roles** are additive; admin does not imply developer (`lib/authentication/roles.ts`).
- **`.env.example`** contains placeholders, not live secrets.

## Findings

### Medium — GLOBAL reference scope is cross-tenant readable

`findReferenceAssemblyByPathUserValidated` and
`findReferenceAnnotationByPathUserValidated` allow any signed-in user to read
rows with `scope = 'GLOBAL'`. That is intended for system references, but there
is no database constraint or test that only a trusted path can set `GLOBAL`.
User uploads currently force `PRIVATE` in
`packages/db/src/operations/uploads/finalizeReferenceUpload.ts`, so there is no
known user-controlled writer. Confirm and test the invariant before #96 ships
bundled references.

**Recommendation:** constrain `GLOBAL` to system/admin writes, add a test that a
user upload cannot create `GLOBAL`, and add an ownership test for private rows.

### Medium — No explicit rate limit, CSRF policy or security headers

`lib/authentication/auth.ts` has no rate-limit configuration, `src/proxy.ts` only
sets `x-request-id`, and `next.config.ts` sets no CSP/HSTS/frame-ancestors
headers. Custom API routes rely on session cookies; Better Auth defaults
(SameSite/HttpOnly/Secure) were not verified in this audit.

**Recommendation:** verify/document the production cookie settings; add Better
Auth rate limiting for sign-in/reset and custom-route limits for upload/account
deletion; add security headers. This needs a decision on the deployment
boundary before implementation.

### Medium — OAuth-only accounts cannot delete their account

`DELETE /api/account` re-authenticates with `signInEmail` and requires a
password. A user who registered only through GitHub/Google has no password, so
account deletion and the associated data purge are unreachable.

**Recommendation:** decide the re-auth method for OAuth-only accounts (provider
re-auth, emailed confirmation, or a short-lived deletion token) before changing
the route. This is both a privacy and a functional issue.

### Low — Upload finalisation is not bound to the caller

`finalizeReferenceUpload(uploadId, ...)` loads the upload row and uses
`upload.userId`, but does not accept or verify the caller's `userId`. Today the
only caller is `uploadReference`, which creates the upload from the session, so
it is not externally exploitable. A second caller would inherit a weak contract.

**Recommendation:** pass `userId` and require `upload.userId === userId`; add a
unit test.

### Low — Storage failures return internal detail

`apiFileRetrieve` returns messages containing user/owner IDs and database error
text; the storage route forwards them to the client on 401/500.

**Recommendation:** return a generic message and keep IDs/detail in the log.

### Low — Artifact lookup lacks `LIMIT`/deleted filter

`findSingleArtifactUserValidated` filters by path and project owner but has no
`.limit(1)` and no `deletedAt` filter. The owner join still fails closed, so this
is a correctness/robustness fix rather than a confirmed leak.

**Recommendation:** add `.limit(1)` and the relevant artifact/run deletion
predicate, with a cross-user test.

### Low — Soft-deleted reference paths remain readable

Reference path lookups do not filter `deletedAt`. Soft-deleted rows are retained
for project history, so an owner can still download a hidden reference if they
know the path.

**Recommendation:** decide whether history retention should also allow direct
download; if not, add `deletedAt IS NULL` to the user-facing lookup while
keeping an admin/history path.

### Low — `proxy.ts` is not an auth gate

`src/proxy.ts` only sets a request ID. Every current API route checks auth, so
there is no confirmed unauthenticated route, but a future route can miss it.

**Recommendation:** consider a matcher-level session check for `/api/*` as
defence-in-depth, with an explicit allowlist for auth and worker callbacks.

### Info — Single worker webhook secret

Web and all workers share `WORKER_WEBHOOK_TOKEN`. The compare is timing-safe and
the route fails closed, but rotation and blast radius are not documented.

**Recommendation:** document rotation and keep the email endpoint the only
consumer; use a per-environment secret.

## Demo / read-only account threat model

A shared production demo account is **not recommended** as the default:

- A shared credential collapses per-user ownership; all demo users become the
  same `userId` for projects, references, uploads and artifacts.
- A normal `user` can create projects, upload samples and enqueue analysis, so a
  public credential can consume compute and storage.
- Admin/developer surfaces must stay unreachable; a viewer role alone does not
  create tenant isolation.

**Options:**

1. **Viewer role + synthetic demo tenant** (preferred if a demo is needed):
   demo rows owned by a dedicated user, no uploads/analysis, feature-flagged,
   rate-limited, audit-logged, credential stored outside the repo.
2. **Staging/preview environment** instead of a shared production account.
3. **Defer** until #98 quotas/retention and #96 bundled references exist.

Do not create a production demo account until one option is approved.

## Decisions for the owner

- Is `scope = 'GLOBAL'` writable only by system/admin, and is it truly
  cross-tenant by design?
- Should a soft-deleted reference still be downloadable by its owner?
- Viewer role + demo tenant, staging, or defer?
- Which rate-limit/CSRF/security-header policy applies to the deployment?
- What is the worker-token rotation policy?

## Agent-fixable follow-ups (after approval)

- Add `userId` binding and tests to `finalizeReferenceUpload`.
- Add `LIMIT`/deleted filters to artifact lookup.
- Replace storage error detail with generic messages.
- Add cross-user ownership tests for private/global references and artifacts.
- Add security headers/rate-limit config once the policy is chosen.
- Add an API-wide auth gate in `proxy.ts` if it does not break auth/worker routes.

## Acceptance mapping

- Every API route has an auth/ownership row above.
- Confirmed good controls and concrete findings have file evidence.
- The demo-account threat model has a recommendation and no production account
  exists.
- Code follow-ups are listed; they need approval before implementation.
