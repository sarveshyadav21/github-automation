# Event-Driven GitHub Automation Bot

Production-quality full-stack event-driven GitHub automation platform built with NestJS backend, Next.js 15 frontend, PostgreSQL (Prisma), BullMQ (Redis), Octokit (GitHub App API), Slack Bot API, and Gemini/Groq AI triage integration.

---

## 🚀 Architecture & Overview

```
GitHub Webhook  ──►  Backend API (/webhooks/github)
                           │ (HMAC SHA-256 & Delivery ID Check)
                           ▼
                      PostgreSQL DB  ◄──►  BullMQ Queue (Redis)
                                                 │
                                                 ▼
                                          Async Queue Worker
                                                 │
                           ┌─────────────────────┼─────────────────────┐
                           ▼                     ▼                     ▼
                      Rule Engine          AI Processing        GitHub / Slack
                   (Conditions Check)   (Gemini/Groq Provider)     Actions
                           │                     │                     │
                           └─────────────────────┼─────────────────────┘
                                                 ▼
                                         Updated Status & Logs
                                                 │
                                                 ▼
                                        Next.js Dashboard UI
```

### Key Capabilities
- **GitHub OAuth Identity & App Integration**: User login via GitHub identity; repository write actions powered by GitHub App Installation Access Tokens (dynamic RS256 JWT signing).
- **Cryptographic Webhook Security**: Timing-safe HMAC SHA-256 signature verification calculated over unparsed raw request buffers (`X-Hub-Signature-256`).
- **Dual-Level Idempotency**: Webhook delivery deduplication using `X-GitHub-Delivery` unique database constraints and action-level idempotency keys (`${eventId}_${actionType}_${target}`).
- **Asynchronous Queue Worker**: BullMQ backed by Redis with exponential backoff retries and attempt duration logging.
- **Configurable Rule Engine**: Whitelisted declarative triggers (`contains`, `equals`, `starts_with`, `ends_with`, `exists`) and automated actions (`ADD_LABEL`, `POST_COMMENT`, `SLACK_NOTIFY`, `AI_TRIAGE`).
- **AI Triage Integration**: Polymorphic `AIProvider` abstraction supporting Google Gemini (`gemini-2.5-flash`) and Groq (`llama-3.3-70b`), with strict server-side Zod JSON validation.
- **Slack Notifications**: Rich Slack Block Kit messages containing repository metadata, AI summaries, and executed action history.
- **Interactive Dashboard & Stepper**: Next.js 15 UI with dark mode glassmorphism, 4-step guided setup stepper, real-time 5s live polling, connected repository management, live event feed, raw payload inspector drawer, rule configurator, and manual re-enqueue retry triggers.

---

## 🛠️ Technology Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Lucide React
- **Backend API & Worker**: NestJS, TypeScript, Express (rawBody enabled)
- **Database & ORM**: PostgreSQL (Neon), Prisma ORM
- **Queue & Async Processing**: BullMQ, ioredis (Upstash)
- **GitHub Integration**: Octokit, `@octokit/auth-app`, GitHub Webhooks
- **Slack Integration**: `@slack/web-api` Block Kit
- **AI Triage**: `@google/generative-ai` (Gemini), `groq-sdk` (Groq), Zod validation

---

## 📋 Environment Variables & Configuration

Create a `.env` file in the root directory (refer to `.env.example`):

```bash
# Database Configuration (PostgreSQL / Neon)
DATABASE_URL="postgresql://neondb_owner:npg_elCZ6aRWqU7v@ep-wispy-night-azgqhrwi.c-3.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"

# Queue & Redis Configuration (Upstash / Local Redis)
REDIS_URL="rediss://default:gQAAAAAAAg3EAAIgcDJkNjVlOTFiODIwZWM0OWNkOWRiZTA2OTQ0ZTkxNDg1ZQ@top-hagfish-134596.upstash.io:6379"

# GitHub App Credentials
GITHUB_APP_ID="4556885"
GITHUB_CLIENT_ID="Iv23libmhOmHEbtX1p0y"
GITHUB_CLIENT_SECRET="abd87490bfa8bcf930ca826b48d58a3213da1937"
GITHUB_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----"
GITHUB_WEBHOOK_SECRET="d55f4fb03fc66f665c84e611ee1136c69c528811973eeb34324c5d0c6f54c310"
GITHUB_CALLBACK_URL="http://localhost:3001/api/auth/github/callback"

# Slack Integration Credentials
SLACK_BOT_TOKEN="xoxb-your-slack-bot-token"
SLACK_CHANNEL_ID="C0123456789"

# AI Provider Configuration ("GEMINI" or "GROQ")
AI_PROVIDER="GEMINI"
GEMINI_API_KEY="AIzaSyYourGeminiApiKeyHere"
GROQ_API_KEY="gsk_YourGroqApiKeyHere"

# Frontend & Backend Communication URLs
NEXT_PUBLIC_API_URL="http://localhost:3001"
FRONTEND_URL="http://localhost:3000"

# Application Session Security
SESSION_SECRET="super-secret-random-session-string-at-least-32-chars-long"
PORT=3001
NODE_ENV="development"
```

---

## 💻 Local Development Setup

### 1. Prerequisites
- Node.js v20+ and npm / pnpm
- Docker & Docker Compose (optional for local Postgres & Redis)

### 2. Install Dependencies
```bash
npm install
```

### 3. Run Database Migrations & Seed Data
```bash
npm run prisma:generate
npm run prisma:db:push
```

### 4. Start Backend API, Worker & Dashboard Frontend
```bash
# Run all services concurrently
npm run dev

# Or run individual processes:
npm run dev:backend    # Backend API on port 3001
npm run dev:worker     # BullMQ Queue Worker
npm run dev:frontend   # Next.js Dashboard on port 3000
```

---

## 🧪 Testing Suite

Automated unit and security tests cover HMAC signature verification, delivery ID idempotency, rule condition evaluation, AI response validation, and BOLA/IDOR cross-tenant authorization protection.

```bash
# Run backend unit & security test suite (14/14 tests passing)
npm run test

# Run TypeScript compilation checks
npm run typecheck
```

---

## 🚀 Deployment Instructions

### 1. Database (Neon Serverless PostgreSQL)
- Create a PostgreSQL database on [Neon](https://neon.tech).
- Set `DATABASE_URL` in environment variables.
- Run `npm run prisma:db:push` during build step.

### 2. Redis (Upstash Redis)
- Create a serverless Redis database on [Upstash](https://upstash.com).
- Set `REDIS_URL` in environment variables.

### 3. Backend API & Worker Process (Render / Railway / Fly.io)
- **API Build Command**: `npm run build`
- **API Start Command**: `npm run start:backend`
- **Worker Start Command**: `npm run start:worker`

### 4. Dashboard Frontend (Vercel)
- Import `apps/frontend` repository on [Vercel](https://vercel.com).
- Configure environment variables `NEXT_PUBLIC_API_URL`.

---

## 🎥 Live Demo & Testing Flow

1. **Sign In**: Navigate to `http://localhost:3000/login` and click **Sign in with GitHub**.
2. **Connect Repository**: Navigate to **Connected Repositories** (`/dashboard/repositories`), add your repository details.
3. **Configure Rules**: Open **Automation Rules** page (`/dashboard/rules`), click **Create Automation Rule**, set condition `title contains bug` and check actions: `Add Label`, `Post Comment`, `Slack Notification`, `AI Triage`.
4. **Trigger Event / Simulator**:
   - Open **Settings & Status** page (`/dashboard/settings`).
   - Use the **Local GitHub Webhook Event Simulator** to dispatch a simulated issue opened event.
   - Or configure your public Ngrok URL in GitHub Repository Settings Webhooks (`POST /webhooks/github`).
5. **Inspect Live Results**:
   - Check **Events Feed** (`/dashboard/events`) to inspect the delivery ID, status `COMPLETED`, and raw payload drawer.
   - Check **Actions & AI Triage** (`/dashboard/actions`) to view the AI summary, priority badge, executed GitHub actions, and Slack notifications.

---

## 📄 Documentation Reports

- See [`AI_NOTES.md`](file:///C:/Users/DELL/Desktop/github-automation/github-automation/AI_NOTES.md) for full details on AI models used, developer responsibility breakdown, hard bug resolutions, and future roadmap.
- See [`implementation_plan.md`](file:///C:/Users/DELL/.gemini/antigravity-ide/brain/fd377e22-887a-4055-b95c-2563bf601835/implementation_plan.md) for the complete architecture design specification.