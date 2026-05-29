# ETIKA Flow AI

Premium full-stack CRM for insurance, ACA Marketplace, supplemental policies, immigration operations, documents, tasks, automations, AI-assisted agent workflows, and WhatsApp-ready follow-up.

## Product

ETIKA Flow AI is built as an operational SaaS command center for teams in the United States that manage insurance and immigration clients. It is not a static UI demo: the workspace includes protected APIs, PostgreSQL persistence, role boundaries, CRM workflows, document operations, task queues, automation runs, AI outputs, notifications, and provider-ready integrations.

## Implemented Scope

- Auth.js credentials auth with JWT sessions, protected workspace, logout, login, register, and role-aware UI.
- Roles: `ADMIN`, `MANAGER`, `AGENT`, `VIEWER`.
- Neon/PostgreSQL persistence through Prisma.
- Executive dashboard with live KPIs, owner/product filters, revenue by stage, recent activity, and notification inbox.
- CRM pipeline with drag/drop stage persistence.
- Client 360 with overview, notes, tasks, documents, activity, edit profile, document upload, AI actions, and task toggles.
- Enterprise client ledger with search, filters, responsive cards, sorting, pagination, row selection, bulk follow-up tasks, and CSV export.
- Document Center with upload, filtering, status management, local dev storage, database records, and audit activity.
- Task System with manual task creation, status/priority filters, global work queue, task completion/reopen, and Neon persistence.
- Notification Inbox with unread/all filters, mark read, reopen, mark all read, and persisted `readAt`.
- AI Copilot with OpenAI-ready route, local fallback, structured result, note/task creation, WhatsApp/email previews, copy actions, and session history.
- WhatsApp Center with Twilio provider status, templates, local queue fallback, queue history, and activity audit.
- Automations for ACA validation, WhatsApp follow-up, renewal recovery, payment reminders, immigration deadline review, dormant lead recovery, policy activation checklist, and full risk scan.
- Admin / Team management with role visibility, ADMIN-only role updates, role counts, activity pressure, client ownership, and audit logging.
- Supabase Storage-ready document upload service with honest local fallback for development.
- Visual error boundaries and structured logging helper for production observability patterns.

## Product Screenshots

![Dashboard desktop](./public/portfolio/dashboard-desktop.png)

![Clients desktop](./public/portfolio/clients-desktop.png)

![Document Center desktop](./public/portfolio/documents-desktop.png)

![AI Copilot desktop](./public/portfolio/ai-desktop.png)

![Admin Team desktop](./public/portfolio/team-desktop.png)

![Mobile dashboard](./public/portfolio/dashboard-mobile.png)

## Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Prisma ORM
- PostgreSQL
- Auth.js
- Zod
- OpenAI API ready
- Twilio WhatsApp ready
- Supabase Storage-ready document storage with local fallback
- Vercel-ready deployment

## Architecture

```txt
src/
  app/                 App Router pages and API routes
  components/          Shared layout, charts, UI primitives
  data/                Realistic seed data and operational fixtures
  features/workspace   Main product workspace and workflows
  lib/                 Auth, Prisma, mappers, utilities
  services/            Provider boundaries such as WhatsApp/Twilio
  store/               Client-side command/action contracts
  types/               Shared domain types
prisma/
  schema.prisma        PostgreSQL schema
  seed.ts              Demo business data and seeded users
```

Key decisions:

- Server/client boundaries stay explicit: API routes own persistence, client components own interaction state.
- Provider integrations sit behind service boundaries so OpenAI, Twilio, Supabase, and UploadThing can be configured without changing UI contracts.
- Important operations create activities, tasks, reminders, notifications, or audit metadata.
- The UI is optimized for a 2017 MacBook: no heavy canvases, restrained animation, responsive grids, and no required horizontal scroll on mobile.

## Local Setup

```bash
npm install
cp .env.example .env
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

Open the port printed by Next.js, usually `http://localhost:3000`. In this workspace the dev server may use `http://localhost:3003` if earlier ports are occupied.

Seeded admin:

- Email: `admin@etika.local`
- Password: `EtikaFlow2026!`
- Role: `ADMIN`

Seeded manager:

- Email: `manager@etika.local`
- Password: `EtikaFlow2026!`
- Role: `MANAGER`

## Environment

Required:

- `DATABASE_URL`
- `AUTH_SECRET`
- `AUTH_URL`

Optional but production-relevant:

- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_WHATSAPP_FROM`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET`
- `UPLOADTHING_TOKEN`

If `OPENAI_API_KEY` is empty, AI Copilot uses a deterministic local fallback based on real CRM data. If Twilio variables are empty, WhatsApp actions are queued locally and reported honestly as provider-not-configured.

## API Surface

- `GET /api/me`
- `GET /api/dashboard`
- `GET /api/clients`
- `POST /api/clients`
- `PATCH /api/clients/:id`
- `PATCH /api/clients/:id/stage`
- `POST /api/notes`
- `POST /api/documents`
- `PATCH /api/documents`
- `POST /api/documents/upload`
- `POST /api/tasks`
- `PATCH /api/tasks`
- `GET /api/notifications`
- `PATCH /api/notifications`
- `POST /api/ai/copilot`
- `GET /api/whatsapp`
- `POST /api/whatsapp`
- `POST /api/automations/run`
- `GET /api/team`
- `PATCH /api/team`

## Automation Workflows

- `risk-scan`
- `aca-validation`
- `whatsapp-follow-up`
- `renewal-recovery`
- `payment-reminder`
- `immigration-deadline`
- `dormant-lead-recovery`
- `policy-activation-checklist`

Automations evaluate real client records, deduplicate open tasks where appropriate, and persist tasks, reminders, notifications, activities, and automation run records.

## Responsive QA Checklist

Verified product expectations:

- No `href="#"` navigation in the mounted workspace.
- Desktop navigation and mobile bottom navigation change real workspace views.
- Mobile has access to Dashboard, Pipeline, Clients, Documents, Automations, and AI.
- Pipeline uses responsive grid columns instead of horizontal kanban scroll.
- Client ledger uses responsive mobile cards and desktop table.
- Document Center and Task System use responsive cards and controls.
- AI and WhatsApp panels stack cleanly on narrow viewports.
- Browser QA confirms no horizontal page overflow and no console errors on current local viewport.

Manual viewport QA before portfolio screenshots:

```txt
Mobile: 390x844
Tablet: 768x1024
Desktop: 1440x900
Wide: 1728x1117
```

For each viewport verify: navigation, dashboard filters, pipeline, client ledger, Client 360 tabs, document filters, task modal, automation cards, AI previews, WhatsApp Center, and notification actions.

## Quality Gates

Run before pushing or deploying:

```bash
npm run lint
npm run build
npm run db:generate
npm run test:e2e
npm run portfolio:screenshots
```

Recommended smoke checks:

```bash
curl -i http://localhost:3000/api/clients
curl -i http://localhost:3000/api/dashboard
```

Unauthenticated protected APIs should return `401`. Logged-in browser sessions should load workspace data from Neon/PostgreSQL.

## Playwright Smoke Tests

The repo includes a Playwright smoke suite in `tests/e2e/smoke.spec.ts`.

It validates:

- Protected APIs return `401` without a session.
- Admin login works.
- Command Center navigation works.
- Desktop and mobile operational modules load.
- Pages do not create horizontal overflow.
- AI Copilot generates WhatsApp/email previews.

Run:

```bash
npm run test:e2e
```

If Chromium is not installed locally:

```bash
npx playwright install chromium
```

## Deploy To Vercel

1. Push the repository to GitHub.
2. Import the project in Vercel.
3. Add all required environment variables from `.env.example`.
4. Use Neon/Supabase/Railway/Postgres for `DATABASE_URL`.
5. Run locally once before deploy:

```bash
npm run db:generate
npm run db:push
npm run db:seed
npm run build
```

6. Deploy.

For production document storage, set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET`. Without those variables, uploads fall back to `public/uploads` for local development.

See [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md) for the complete deploy, QA, security, and portfolio walkthrough checklist.
See [PORTFOLIO_DEMO_SCRIPT.md](./PORTFOLIO_DEMO_SCRIPT.md) for a 2-3 minute interview demo script and resume talking points.

## Portfolio Talking Points

- Built a full-stack operational SaaS CRM, not a landing page.
- Implemented role-aware auth, protected APIs, PostgreSQL schema design, and Prisma persistence.
- Designed real business workflows for insurance, ACA, immigration, follow-ups, documents, tasks, automations, and audit trails.
- Added AI Copilot with OpenAI-ready architecture and deterministic local fallback.
- Prepared WhatsApp/Twilio integration honestly with provider status and local queue fallback.
- Shipped responsive enterprise UI with command center, mobile nav, dashboard filters, Client 360, and data-table operations.
- Added Admin / Team role management, screenshot automation, deploy checklist, and production observability scaffolding.

## Next Engineering Steps

- Connect a live Supabase Storage bucket in production and switch the bucket to signed URLs if documents must remain private.
- Add a background scheduler for automations instead of only manual runs.
- Add full API contract tests around role changes, document status updates, and automation deduplication.
