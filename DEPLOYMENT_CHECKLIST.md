# ETIKA Flow AI Deployment And Portfolio Checklist

## Pre-Deploy Quality Gates

Run these before every public deploy:

```bash
npm run lint
npm run build
npm run db:generate
npm run test:e2e
```

Expected result:

- ESLint passes.
- Next.js production build passes.
- Prisma Client generates successfully.
- Playwright smoke suite passes on desktop and mobile Chromium.

## Environment Variables

Required in Vercel:

- `DATABASE_URL`
- `AUTH_SECRET`
- `AUTH_URL`

Recommended for the full portfolio story:

- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_WHATSAPP_FROM`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET`
- `UPLOADTHING_TOKEN`

Production notes:

- Rotate the Neon database password before making the repository public if the connection string was ever shared.
- Set `AUTH_URL` to the final Vercel domain.
- Keep OpenAI and Twilio optional. The app behaves honestly when providers are not configured.

## Database

Recommended provider:

- Neon PostgreSQL

Before deployment:

```bash
npm run db:push
npm run db:seed
```

Production guidance:

- Seed demo data only for portfolio/demo environments.
- For a real client deployment, replace seeded users and rotate seeded credentials.
- Use branch databases or separate Neon projects for dev/staging/prod.

## Vercel Setup

Current CLI status:

- Vercel CLI is authenticated.
- The local workspace is linked to `camila-aguirre-s-projects/etika-flow-ai`.
- Vercel environment variables are not configured yet.

1. Rotate the Neon password before production deploy.
2. Add environment variables from `.env.example` in Vercel.
3. Confirm build command is `npm run build`.
4. Confirm install command is `npm install`.
5. Deploy.
6. Visit `/login`.
7. Sign in with seeded admin only in demo environments.
8. Run a smoke pass manually after deploy.

## Manual Product QA

Check these flows in the deployed app:

- Login as admin.
- Open Dashboard and change owner/product filters.
- Open Command K and navigate to Documents.
- Move a client across pipeline stages.
- Open Client 360.
- Edit a client.
- Add a note.
- Create a task.
- Toggle a task done/reopened.
- Upload a document.
- Change document status.
- Run AI Copilot.
- Save AI note.
- Create AI task.
- Queue WhatsApp.
- Run each automation.
- Mark notifications read/reopened.
- Export CSV.
- Use mobile bottom navigation.

## Responsive QA

Verify these viewport sizes:

- Mobile: `390x844`
- Tablet: `768x1024`
- Desktop: `1440x900`
- Wide: `1728x1117`

Expected:

- No horizontal page overflow.
- Mobile bottom navigation remains usable.
- Tables become cards or responsive controls.
- Modals fit comfortably.
- Client 360 tabs remain reachable.
- AI and WhatsApp panels stack cleanly.

## Automated Smoke Tests

The Playwright suite covers:

- Protected API responses without session.
- Login.
- Command Center navigation.
- Desktop and mobile navigation.
- Documents, Automations, Clients, AI modules.
- Horizontal overflow checks.
- AI preview generation.

Run:

```bash
npm run test:e2e
```

If Playwright browsers are missing:

```bash
npx playwright install chromium
```

## Known Dependency Audit Notes

`npm audit --audit-level=high` currently reports transitive advisories in:

- Prisma dev tooling through `@hono/node-server`.
- UploadThing/shared packages through `effect`.
- Next.js bundled PostCSS advisory.

The suggested automatic fix uses `npm audit fix --force` and proposes breaking downgrades. Do not apply blindly. Re-check before public deploy, then upgrade affected packages when compatible patches are available.

## Portfolio Demo Script

Recommended 3-minute walkthrough:

1. Start with Dashboard: explain live KPIs, filters, notifications.
2. Open Pipeline: drag a client and mention persistence/audit.
3. Open Clients: show enterprise ledger, Client 360, notes, tasks, documents.
4. Open Documents: filter and update document status.
5. Open AI: generate guidance, copy email/WhatsApp, create note/task.
6. Open Automations: run risk scan and show generated actions.
7. Close with architecture: Next.js, Prisma, Auth.js, Neon, AI fallback, Twilio-ready provider boundary, Playwright tests.

Screenshots can be regenerated with:

```bash
npm run portfolio:screenshots
```

## Interview Talking Points

- Designed a real operational SaaS, not a static dashboard.
- Implemented protected full-stack workflows with role-based access.
- Built AI workflows that produce actions agents can save, queue, or convert into tasks.
- Used provider honesty: Twilio/OpenAI are optional and clearly reported when not configured.
- Added enterprise UX: command center, responsive navigation, Client 360, document verification, task queue, notifications, automations, and data-table operations.
- Added deployment gates and Playwright smoke tests for confidence.
