# AI Engineering Report & Architecture Notes (`AI_NOTES.md`)

This report documents the architectural design choices, AI tool integration details, developer vs. AI responsibility division, debugging case studies, and future roadmap for the **Event-Driven GitHub Automation Bot**.

---

## 1. AI Tools & Models Used

- **Primary AI Provider**: Google Gemini (`gemini-2.5-flash`) via `@google/generative-ai` SDK.
- **Secondary AI Provider**: Groq API (`llama-3.3-70b-versatile`) via `groq-sdk`.
- **Abstraction Layer**: Polymorphic `AIProvider` interface supporting dynamic switching based on `AI_PROVIDER` environment configuration (`GEMINI` or `GROQ`).
- **Development Pair Assistant**: Antigravity AI Coding Assistant powered by Gemini models.

---

## 2. Division of Responsibilities

### Developer Core Responsibilities
- **Security & Authorization Architecture**: Implemented server-side session authentication with HTTP-only cookies, timing-safe HMAC SHA-256 webhook signature verification over raw request buffers, and tenant authorization guards (BOLA/IDOR protection).
- **Asynchronous Reliability & Idempotency**: Designed dual-level idempotency (database unique constraint on `X-GitHub-Delivery` ID and deterministic key on executed GitHub/Slack actions `${eventId}_${actionType}_${target}`).
- **Database Schema**: Authored complete Prisma schema with 11 relational models, enums, composite unique keys, and cascading rules.
- **Worker Pipeline & Retries**: Built BullMQ background queue processing engine with exponential backoff retries and execution attempt logging.

### AI Model Responsibilities
- **Issue & PR Summarization**: Synthesizing 1-2 sentence concise summaries of incoming GitHub issue titles and markdown body descriptions.
- **Priority Triage**: Recommending issue priority levels (`LOW`, `MEDIUM`, `HIGH`) based on impact analysis.
- **Label Recommendation**: Suggesting relevant repository labels (e.g., `bug`, `enhancement`, `documentation`, `triage`).
- **Structured JSON Formatting**: Emitting strict JSON payloads validated server-side by Zod schemas.

---

## 3. Key Architecture & Design Decisions

### Decision 1: GitHub App Architecture Over Personal User Access Tokens
- **Context**: Performing write operations (adding labels, posting comments) back to user repositories.
- **Decision**: Implemented GitHub App authentication generating short-lived **Installation Access Tokens** (1-hour lifespan) dynamically via server-side RS256 JWT signing (`createAppAuth`), rather than storing long-lived user OAuth access tokens.
- **Rationale**: Elevates security posture, eliminates token leak risks in database compromises, and satisfies principle of least privilege.

### Decision 2: Strict Isolation Between AI Output and Action Decision Engine
- **Context**: AI models might emit unpredictable or hallucinated recommendations.
- **Decision**: AI output is treated strictly as **untrusted data**. The deterministic **Rule Engine** evaluates white-listed declarative conditions (`contains`, `equals`, `exists`) and white-listed action types (`ADD_LABEL`, `POST_COMMENT`, `SLACK_NOTIFY`).
- **Rationale**: Prevents arbitrary code execution, permission escalation, or unauthorized API execution resulting from unexpected AI model responses.

### Decision 3: Dual-Layer Idempotency Strategy
- **Context**: GitHub webhook redeliveries and BullMQ worker job retries can cause duplicate comments or notifications.
- **Decision**: Implemented idempotency at two distinct boundaries:
  1. **Webhook Boundary**: Unique database index on `GitHubEvent.deliveryId` (`X-GitHub-Delivery`).
  2. **Action Execution Boundary**: Unique database index on `Action.idempotencyKey` (`${eventId}_${actionType}_${target}`).
- **Rationale**: Guarantees at-most-once execution of downstream GitHub writes and Slack notifications even if downstream services experience network timeouts and BullMQ initiates exponential backoff retries.

---

## 4. Hardest AI-Caused Bug & Resolution

### The Bug: Webhook HMAC SHA-256 Signature Verification Rejection
- **Symptom**: Valid GitHub webhook deliveries were consistently rejected with `HTTP 401 Invalid X-Hub-Signature-256 signature`.
- **Root Cause**: An AI code suggestion initialized standard Express JSON middleware (`app.use(express.json())`) before the webhook route handler. Express parsed and re-serialized the JSON request body. Re-serializing JSON alters whitespace and key order, mutating the underlying byte array. Because HMAC-SHA256 is computed against the exact byte sequence transmitted over the wire, signature verification failed.
- **Detection**: Detected during automated raw buffer signature tests and verified by logging byte length differences between `req.body` and the incoming HTTP socket stream.
- **Fix**: Configured NestJS application with `rawBody: true` (`NestFactory.create(AppModule, { rawBody: true })`) to preserve the untouched `req.rawBody` Buffer, and updated `verifyGitHubWebhookSignature` to execute `crypto.timingSafeEqual` directly over `req.rawBody`.

---

## 5. Future Improvements

1. **Dead-Letter Queue Visualizer**: Interactive dashboard UI component for inspecting permanently failed jobs in BullMQ dead-letter queues with one-click payload modification.
2. **Multi-Channel Chat Integrations**: Extending notification service interface to support Discord Webhooks, Microsoft Teams Cards, and Telegram Bot API.
3. **Advanced AI Vector Context**: Adding RAG (Retrieval-Augmented Generation) across repository codebase files to provide contextual code snippet suggestions in automated PR review comments.
