# Developer View — Phase 1 audit: Cram Cloud

Commit inspected: `5333683` (29 Nov 2026). Code was read directly; README used only to cross-check.

## 1. Architectural pattern

**Server-rendered Next.js 16 App Router monolith on Vercel serverless functions**, with Prisma 7 over Supabase Postgres and Supabase Storage for files.

- Evidence: `app/` route groups `(app)` and `(auth)`; every mutation is a Server Action (`"use server"` in `lib/actions/*.ts`); only two Route Handlers (`app/api/pdf/[id]/file/route.ts`, `app/api/cron/prune-rate-limits/route.ts`).
- No separate backend service, no client-side data store (no Zustand/Redux/React Query in `package.json`).

## 2. Key folders

| Folder | Responsibility |
|---|---|
| `app/` | Routes, layouts, the two Route Handlers |
| `components/` | UI by area: `admin/`, `auth/`, `dashboard/`, `forum/`, `landing/`, `layout/`, `ui/` (shadcn on Base UI) |
| `lib/actions/` | Server Actions: `auth`, `comments`, `forum`, `pdf`, `users` |
| `lib/data/` | Read queries: `pdfs`, `forum`, `comments`, `users` |
| `lib/auth/` | `permissions.ts` (role → permission table), `dal.ts` (`getCurrentUser`, `requireUser`, `requirePermission`, `canAccessSemester`) |
| `lib/validations/` | Zod schemas: `auth`, `comment`, `forum`, `pdf` |
| `lib/` (root) | `session.ts` (JWT cookie), `storage.ts` (Supabase Storage), `rate-limit.ts`, `audit.ts`, `request-ip.ts`, `prisma.ts` |
| `prisma/` | `schema.prisma`, 8 migrations |

## 3. Entry points and routing

- Root: `app/layout.tsx` (fonts, `ThemeProvider`). `/` → `app/page.tsx` (landing for signed-out visitors).
- `proxy.ts` (`proxy`): cookie-presence redirect only, for `/dashboard`, `/forum`, `/admin`, `/login`, `/register`. Its comment states it is not the authorization boundary.
- `app/(app)/layout.tsx`: calls `requireUser()` — the real auth gate for all app pages. `app/(app)/loading.tsx` skeleton.
- Pages: `/dashboard`, `/dashboard/[branch]`, `/dashboard/[branch]/[semester]` (+ `layout.tsx` with the notes sidebar), `/dashboard/[branch]/[semester]/[id]`, `/forum`, `/forum/[threadId]`, `/admin`, `/login`, `/register`.
- Route Handlers: `GET /api/pdf/[id]/file` (session required → 302 to a 60 s signed Storage URL); `GET /api/cron/prune-rate-limits` (Bearer `CRON_SECRET`), scheduled daily by `vercel.json`.

## 4. State and persistence

- Server state only, read per request through `lib/data/*` and React `cache()` (`getCurrentUser`).
- Client state: form state via `useActionState` (`lib/action-state.ts` `ActionState`); upload progress in `components/admin/upload-form.tsx`.
- Browser storage: only the theme preference written by `next-themes` (`components/theme-provider.tsx`). No app `localStorage`/`sessionStorage` keys found.

## 5. Data storage and schema

Prisma models (`prisma/schema.prisma`): `User` (`users`), `Pdf` (`pdfs`, index `branch, semester`), `Comment` (`comments`), `ForumThread` (`forum_threads`, index `semester`), `ForumReply` (`forum_replies`, cascade on thread delete), `RateLimitHit` (`rate_limit_hits`, index `key, createdAt`), `AdminAction` (`admin_actions`). Enum `Role { student, admin }`.

- Migrations: 8 in `prisma/migrations/`, including RLS enable+force with app-role BYPASSRLS (`20260729190000_…`) and the bucket hardening (`20261129090000_…`).
- File storage: one private bucket, PDF-only, 50 MB (`lib/storage.ts` `MAX_PDF_BYTES`; bucket config in the last migration).

## 6. Auth lifecycle

- Register: `registerAction` — rate limit `register:<ip>` 10/h → Zod (`registerSchema`, college email regex, 8–72-byte password) → bcrypt cost 12 → `role: "student"` always.
- Login: `loginAction` — rate limit `login:<ip>` 10/min → bcrypt compare against `DUMMY_HASH` when the user is missing (timing-safe) → `createSession`.
- Session: HS256 JWT in an httpOnly, `sameSite=lax` cookie `session`, 24 h (`lib/session.ts`). Payload holds only `userId`.
- Every page/action re-reads the user row (`getCurrentUser`), so deletion and role changes apply immediately. No server-side session revocation list.
- Authorization: `can(actor, permission)` and `canModify(actor, ownerId)` in `lib/auth/permissions.ts`; admins hold all five permissions, students none.

## 7. APIs and external integrations

- Server Actions (15): `registerAction`, `loginAction`, `logoutAction`, `postCommentAction`, `deleteCommentAction`, `createThreadAction`, `deleteThreadAction`, `postReplyAction`, `editReplyAction`, `deleteReplyAction`, `startPdfUploadAction`, `finishPdfUploadAction`, `deletePdfAction`, `deleteUserAction`, `setUserRoleAction`.
- Supabase Storage via `@supabase/supabase-js` with the service-role key (server-only): signed upload URL, signed read URL, ranged inspect, delete.
- Vercel Cron → `/api/cron/prune-rate-limits` daily 03:00 UTC.
- Env var names used: `DATABASE_URL`, `DIRECT_URL` (Prisma CLI), `JWT_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `CRON_SECRET`, `NODE_ENV`.

## 8. Commands

`npm run dev`, `npm run build`, `npm run lint` (ESLint 9), `npx tsc --noEmit`, `npm test` (Vitest, 6 files / 48 tests). CI: `.github/workflows/ci.yml` runs typecheck, lint, test, build. No Playwright in the repo.

## 9. UI conventions

Tailwind v4 tokens in `app/globals.css` (warm paper/amber, `--destructive` etc.), shadcn components on `@base-ui/react`, `lucide-react` icons, Crimson Pro + Atkinson Hyperlegible, light/dark via `next-themes`. CSS Modules are not used yet; Next supports them natively.

## 10. Risks and unknowns

- Finding — needs review: `lib/request-ip.ts` keys rate limits on the **first** `X-Forwarded-For` hop and relies on Vercel overwriting the header (stated in its comment). Correct on Vercel today; wrong behind any other proxy. The other three projects use the last hop.
- `editReplyAction` has no rate limit (the other write actions do).
- Cron route compares the bearer token with `!==` (not constant-time). Low impact.
- Stale comment: `proxy.ts` mentions `requireAdmin`, which was replaced by `requirePermission`.
- CSP allows `'unsafe-inline'` scripts (documented trade-off in `next.config.ts`).
- Uploads abandoned between start and finish leave orphan objects (no cleanup job).
- Not inspected: generated Prisma client (`generated/`), shadcn primitives in `components/ui/` beyond names.
