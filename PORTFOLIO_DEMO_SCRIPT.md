# ETIKA Flow AI Portfolio Demo Script

## 2-3 Minute Walkthrough

### 0:00 - 0:20 | Product Positioning

"ETIKA Flow AI is a full-stack CRM for insurance and immigration operations. It combines client management, ACA workflows, document verification, tasks, automations, AI Copilot, notifications, WhatsApp-ready follow-up, and role-based team management."

Show:

- Dashboard
- KPIs
- Owner/product filters
- Notification inbox

### 0:20 - 0:45 | CRM Operations

"The pipeline is not static. Agents can move clients through real business stages, and the backend persists stage changes with audit activity."

Show:

- Pipeline
- Drag/drop stage movement
- Client cards with revenue, owner, probability, risk

### 0:45 - 1:15 | Client 360

"Client 360 centralizes the operational context: profile, immigration status, policy status, documents, tasks, notes, timeline, and AI actions."

Show:

- Client ledger
- Sorting/pagination/bulk follow-up
- Client 360 tabs
- Add note or toggle task

### 1:15 - 1:40 | Documents And Tasks

"Documents and tasks are real workflows. Uploads are provider-ready for Supabase Storage, with local fallback in development. Document status changes and task updates persist through API routes."

Show:

- Document Center
- Filters
- Status select
- Task System
- New task modal

### 1:40 - 2:10 | AI Copilot And WhatsApp

"AI Copilot reads the selected client record and generates structured operational output. Agents can save a note, create a task, queue WhatsApp, copy email, and review history."

Show:

- AI Copilot
- Generate summary
- WhatsApp preview
- Email preview
- WhatsApp Center provider status

### 2:10 - 2:35 | Automations And Admin

"Managers can run automations that create tasks, reminders, notifications, and activity logs. Admins can manage roles and team capacity."

Show:

- Automations
- Team Admin
- Role selector
- Role counts

### 2:35 - 3:00 | Engineering Close

"The app uses Next.js App Router, TypeScript, Prisma, PostgreSQL, Auth.js, protected APIs, role-based UX, OpenAI-ready AI, Twilio-ready WhatsApp, Supabase-ready storage, responsive QA, and Playwright smoke tests."

Show:

- README quality gates
- `npm run test:e2e`
- Deployment checklist

## Screenshot List

Use these screenshots in portfolio:

- `dashboard-desktop.png`
- `clients-desktop.png`
- `documents-desktop.png`
- `ai-desktop.png`
- `team-desktop.png`
- `mobile-dashboard.png`

## Resume Bullets

- Built a full-stack AI CRM for insurance and immigration operations using Next.js, TypeScript, Prisma, PostgreSQL, and Auth.js.
- Designed role-based workflows for admins, managers, agents, and viewers across clients, documents, tasks, notifications, automations, and team management.
- Implemented AI Copilot with structured outputs, OpenAI-ready provider integration, local fallback, WhatsApp/email previews, and action conversion into notes/tasks/messages.
- Added enterprise-grade UX: Command Center, Client 360, responsive data table, document verification queue, task system, notification inbox, and mobile navigation.
- Prepared production readiness with Vercel checklist, Supabase-ready storage boundary, Twilio-ready WhatsApp queue, structured logging, error boundaries, and Playwright smoke tests.
