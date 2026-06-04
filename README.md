# SpaceShip Logistics Analytics Dashboard

AI-powered analytics dashboard for a logistics client. Explore KPIs, charts, natural-language queries, and demand forecasting from a unified read-only dataset.

> Requirement checklist: [`docs/REQUIREMENTS_CHECKLIST.md`](docs/REQUIREMENTS_CHECKLIST.md)

## Live Demo

Deploy this app to Vercel (or similar) and add your URL here after deployment.

---

## Setup

### Prerequisites

- **Node.js** 20 or later
- **npm** (bundled with Node.js)

### Local setup

```bash
# 1. Clone the repository and enter the project directory
git clone <repository-url>
cd SpaceShip-Demo

# 2. Install dependencies
npm install

# 3. Configure environment variables (auth + optional OpenAI)
cp .env.example .env.local

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. You will be redirected to `/login` if not authenticated.

### Production build (local)

```bash
npm run build
npm run start
```

The app serves on [http://localhost:3000](http://localhost:3000) by default.

### Environment variables

Create a `.env.local` file in the project root (see `.env.example`):

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `AUTH_SECRET` | Yes (production) | `dev-only-change-me-in-production` | Secret used to sign session cookies. Set a long random string in production. |
| `AUTH_DEFAULT_USER` | No | `demo` | Username seeded into SQLite on first server start (if not already present). |
| `AUTH_DEFAULT_PASSWORD` | No | `spaceship2025` | Password for the seeded user (stored as bcrypt hash). |
| `OPENAI_API_KEY` | No | — | OpenAI API key. When set, natural-language questions are interpreted via OpenAI function calling. When unset, a built-in rule-based orchestrator handles common question patterns. |
| `OPENAI_MODEL` | No | `gpt-4o-mini` | OpenAI model used for question interpretation and tool selection. |

**Notes:**

- Never commit `.env.local` or real API keys to the repository.
- The SQLite auth database is created automatically at `data/auth.db` on first login attempt.
- The app runs fully without `OPENAI_API_KEY`; dashboard KPIs, charts, and rule-based queries still work.
- On Vercel, add the same variables under **Project Settings → Environment Variables**. Note: `better-sqlite3` requires a Node.js server runtime (not static export).

### Authentication

The app uses **server-side authentication** with credentials stored in **SQLite** (`data/auth.db`).

| Method | Use case |
|--------|----------|
| **Login form** | Browser users sign in at `/login`. A signed httpOnly session cookie is set for 7 days. |
| **HTTP Basic Auth** | API clients send `Authorization: Basic <base64(username:password)>` on `/api/dashboard` and `/api/query`. |

**Test credentials (default seed):**

| Username | Password |
|----------|----------|
| `demo` | `spaceship2025` |

Override defaults via `AUTH_DEFAULT_USER` and `AUTH_DEFAULT_PASSWORD` before first run.

**Example API call with Basic Auth:**

```bash
curl -u demo:spaceship2025 http://localhost:3000/api/dashboard
```

**Protected routes:**

- `/` — dashboard (session required)
- `/api/dashboard`, `/api/query`, `/api/auth/me` — session cookie or Basic Auth
- `/login`, `/api/auth/login` — public

### Available scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Next.js development server with hot reload |
| `npm run build` | Create an optimized production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run test:e2e` | Run Playwright E2E tests (starts dev server) |
| `npm run test:e2e:ui` | Playwright interactive UI mode |
| `npm run test:e2e:report` | Open last Playwright HTML report |

### E2E tests (Playwright)

Automated end-to-end tests verify authentication, dashboard KPIs/charts, Ask AI queries, and the full API system flow. Playwright starts the dev server automatically — no need to run `npm run dev` separately.

**First-time setup:**

```bash
npx playwright install chromium
npm run test:e2e
```

**Commands:**

| Command | Description |
|---------|-------------|
| `npm run test:e2e` | Run all 15 tests headless (starts dev server) |
| `npm run test:e2e:ui` | Interactive Playwright UI mode |
| `npm run test:e2e:report` | Open HTML report from last run |

**CI / Playwright MCP:**

```bash
CI=1 npm run test:e2e
```

`CI=1` disables server reuse, enables retries, and uses a single worker.

**Test projects:**

| Project | Files | Purpose |
|---------|-------|---------|
| `setup` | `e2e/auth.setup.ts` | Logs in once, saves session to `e2e/.auth/user.json` |
| `chromium` | `login`, `dashboard`, `ask-ai` specs | Browser UI tests (uses saved session) |
| `api` | `e2e/api.spec.ts` | HTTP API tests via Basic Auth |

**What is covered (15 tests):**

| Area | Tests |
|------|-------|
| **Auth** | Redirect to `/login`, invalid credentials, valid session login, sign out |
| **Dashboard** | All 5 KPIs, 400 orders, 3 charts |
| **Ask AI** | Carrier delay rate, delayed-by-week example, forecast with methodology |
| **API** | 401 without auth, Basic Auth KPIs, full system flow verification |

**System flow verified by API tests:**

```
User Question → AI Interpretation → Tool Selection → Structured Input
  → Computation → Result → Explanation → Visualization
```

Example API test assertion for *"Which carrier has the highest delay rate?"*:

- `plan.tool` = `"analytics"`, `plan.metric` = `"delay_rate"`
- `result.answer` contains delay rate text
- `result.explainability` includes metric and dimension
- `result.chart.data` is non-empty

**Test environment defaults** (override via `.env`):

| Variable | Default |
|----------|---------|
| `AUTH_DEFAULT_USER` | `demo` |
| `AUTH_DEFAULT_PASSWORD` | `spaceship2025` |
| `AUTH_SECRET` | `playwright-test-secret-min-32-chars` |
| `PLAYWRIGHT_BASE_URL` | `http://localhost:3000` |

**Troubleshooting:**

| Issue | Fix |
|-------|-----|
| Port 3000 in use | Stop other dev servers or set `PLAYWRIGHT_PORT` |
| Auth setup fails | Delete `e2e/.auth/` and re-run |
| SQLite locked in CI | Use `CI=1` (single worker) |

See `.agents/skills/playwright-e2e/SKILL.md` for how to add new tests.

---

## Architecture

### System overview

The application is a full-stack Next.js app with two user-facing surfaces — a traditional analytics dashboard and a natural-language query interface — both operating on the same read-only CSV dataset.

```
┌─────────────────────────────────────────────────────────────────┐
│                         Browser (React)                         │
│   Login  │  Dashboard tab (KPIs + charts)  │  Ask AI tab        │
└────────────────────────┬────────────────────────────────────────┘
                         │ HTTP (+ session cookie)
┌────────────────────────▼────────────────────────────────────────┐
│              Middleware + Next.js API Routes                    │
│   /api/auth/*  │  GET /api/dashboard  │  POST /api/query        │
└────────────────────────┬────────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────────┐
│         Auth Layer (SQLite + session / Basic Auth)              │
└────────────────────────┬────────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────────┐
│                      Orchestrator Layer                         │
│   OpenAI tool calling (if API key set)                          │
│   Rule-based fallback (if no API key)                          │
└────────────┬───────────────────────────────┬────────────────────┘
             │                               │
┌────────────▼────────────┐    ┌─────────────▼─────────────┐
│   Analytics Tool        │    │   Forecasting Tool        │
│   KPIs, aggregations,   │    │   Linear regression on    │
│   grouped charts        │    │   monthly SKU demand      │
└────────────┬────────────┘    └─────────────┬─────────────┘
             │                               │
             └───────────────┬───────────────┘
                             │
                ┌────────────▼────────────┐
                │   Data Layer (CSV)      │
                │   mock_logistics_data   │
                │   400 orders, read-only │
                └─────────────────────────┘
```

**Stack:**

| Layer | Technology |
|-------|------------|
| Frontend | Next.js App Router, React, Tailwind CSS v4, Recharts, Motion |
| Backend | Next.js API routes (TypeScript) |
| Auth | SQLite (`better-sqlite3`), bcrypt, signed session cookies, HTTP Basic Auth |
| Data | `mock_logistics_data.csv` parsed at runtime with PapaParse, cached in memory |
| AI routing | OpenAI function calling (optional) + rule-based keyword matcher |
| Testing | Playwright E2E (`@playwright/test`) — 15 tests across UI and API |

### Key design decisions

1. **AI as orchestrator, not source of truth**
   The AI layer interprets questions and selects tools. All numeric answers, KPIs, charts, and forecasts are computed deterministically in TypeScript. The model never fabricates statistics.

2. **Structured tools instead of raw SQL**
   Queries are expressed as typed parameters (`metric`, `dimension`, `filters`, `chartType`) rather than executing AI-generated SQL. This avoids injection risk and makes results reproducible.

3. **Clear separation of concerns**
   - `orchestrator.ts` — question interpretation and tool routing
   - `analytics.ts` — aggregations, KPIs, chart data
   - `forecast.ts` — demand forecasting and inventory recommendations
   - `data.ts` — CSV loading and shared helpers

4. **Read-only in-memory data**
   The CSV is loaded once and cached. No database setup is required for local development or deployment, which keeps the assignment scope manageable. Trade-off: not suitable for very large datasets.

5. **Explainability by default**
   Every AI response includes filters applied, metric/dimension used, a human-readable query plan, row count, and a sample of underlying data.

6. **Graceful degradation without OpenAI**
   A rule-based fallback handles the assignment's example questions when no API key is configured, so reviewers can test the full flow without external dependencies.

7. **Server-side authentication**
   SQLite stores bcrypt-hashed credentials. Browser sessions use signed httpOnly cookies; API clients can use HTTP Basic Auth. Middleware protects routes before they reach handlers.

8. **Automated E2E verification**
   Playwright tests cover auth, dashboard, Ask AI, and the full `User Question → … → Visualization` API flow. Run with `npm run test:e2e`.

### Data flow

**Dashboard (descriptive analytics)**

1. User opens the **Overview** tab.
2. Client fetches `GET /api/dashboard`.
3. Server loads orders from CSV, computes KPIs and three chart datasets, returns JSON.
4. UI renders KPI cards and Recharts visualizations.

**Natural-language query (diagnostic analytics)**

1. User types a question on the **Ask AI** tab and submits.
2. Client sends `POST /api/query` with `{ "question": "..." }`.
3. Orchestrator interprets the question:
   - If `OPENAI_API_KEY` is set → OpenAI selects one of two function tools and returns structured JSON arguments.
   - Otherwise → keyword rules map the question to a predefined `QueryPlan`.
4. Selected tool executes against the CSV:
   - **Analytics tool** — filters rows, aggregates by metric/dimension, picks chart type.
   - **Forecast tool** — groups historical quantity by month for a SKU, runs linear regression, projects future periods.
5. Server returns `{ plan, result }` with answer text, optional chart data, explainability metadata, and a data table.
6. UI renders the answer, chart, explainability panel, and underlying rows.

**Forecasting (predictive analytics)**

1. User asks a demand/inventory question (e.g. "Predict demand for CRAYON-0008 for the next 4 months").
2. Orchestrator routes to the forecast tool with `sku` and `periods`.
3. Forecast engine computes monthly historical demand, fits a linear regression, generates future values, and returns an inventory recommendation and methodology explanation.
4. UI shows historical + forecast line chart and recommendation cards.

---

## AI Approach

### How questions are interpreted

Question interpretation happens in `src/lib/orchestrator.ts`. The goal is to convert free-text input into a structured `QueryPlan` that a deterministic tool can execute.

**Path A — OpenAI function calling (when `OPENAI_API_KEY` is set)**

1. The user's question is sent to OpenAI with a system prompt: *interpret the question, choose exactly one tool, never answer from memory*.
2. Two function tools are exposed:
   - `run_analytics_query` — for aggregations, KPIs, and grouped charts
   - `run_forecast_query` — for SKU demand forecasting
3. The model must call one tool and return JSON arguments matching the schema (metric, dimension, filters, chartType, etc.).
4. The server parses the tool call, validates the structure, and passes it to the appropriate engine.

**Path B — Rule-based fallback (when no API key)**

Keyword and pattern matching maps common phrasings to predefined plans:

| User pattern | Routed plan |
|--------------|-------------|
| "delay rate" + "carrier" | Analytics: `delay_rate` by `carrier` |
| "delayed" + "week" | Analytics: `count` by `week`, status = delayed, last 3 months |
| "late last month" / "delivered late" | Analytics: `count`, status = delayed, most recent month in data |
| "predict" / "forecast" / "demand" / "inventory" | Forecast: extract SKU (or top SKU), extract month count (default 4) |
| "carrier" (general) | Analytics: `count` by `carrier` |
| "destination" | Analytics: `count` by `destination_city` |
| *(default)* | Analytics: `count` by `month` (order volume over time) |

SKU extraction uses the pattern `[A-Z]+-\d{4}` (e.g. `CRAYON-0008`).

### How tools are selected

| Tool | Trigger signals | Computes | Returns |
|------|-----------------|----------|---------|
| **Analytics** | Questions about counts, rates, comparisons, trends, carriers, destinations, delays | Filtered aggregations over order rows | Answer text, bar/line/pie chart, data table, explainability |
| **Forecast** | Questions about predicting demand, planning inventory, future SKU volume | Monthly quantity sums → linear regression → projected periods | Answer text, historical + forecast chart, inventory recommendation, methodology, explainability |

**Analytics tool parameters:**

- `metric`: `count` | `sum` | `avg` | `delay_rate`
- `field` (optional): `quantity` | `order_value_usd` | `delivery_days`
- `dimension` (optional): `week` | `month` | `carrier` | `destination_city` | `status` | `sku` | `product_category` | `region`
- `filters`: status, carrier, sku, region, productCategory, dateFrom, dateTo
- `chartType`: `bar` | `line` | `pie`

**Forecast tool parameters:**

- `sku`: product SKU string
- `periods`: number of future months to forecast (default 4)

### Chart type selection

Chart types are set by the orchestrator (AI or rules), not chosen dynamically at render time:

- Time-series questions → `line`
- Comparative breakdowns (carrier, destination) → `bar`
- Delay rate by carrier → `bar`
- Pie charts are supported in the chart component but not currently assigned by default rules

### Expected system flow

Every natural-language query follows this pipeline (verified by Playwright API tests):

```
User Question → AI Interpretation → Tool Selection → Structured Input
  → Computation → Result → Explanation → Visualization
```

| Step | Implementation |
|------|----------------|
| User Question | `POST /api/query` with `{ "question": "..." }` |
| AI Interpretation | `orchestrator.ts` — OpenAI function calling or rule-based |
| Tool Selection | `plan.tool`: `"analytics"` or `"forecast"` |
| Structured Input | Typed `QueryPlan` (metric, dimension, filters, sku, periods) |
| Computation | `executeAnalyticsQuery()` or `executeForecastQuery()` on CSV |
| Result | `result.answer` — deterministic, never AI-generated |
| Explanation | `result.explainability` + `ExplainabilityPanel` in UI |
| Visualization | `result.chart` rendered by `DynamicChart` |

---

## KPI Definitions

| KPI | Definition |
|-----|------------|
| Total orders | Count of all rows in the dataset |
| Delivered orders | Rows where `status = delivered` |
| Delayed orders | Rows where `status = delayed` |
| On-time delivery rate | `delivered / (delivered + delayed) × 100` |
| Average delivery time | Mean of `(delivery_date − order_date)` in days for rows with both dates |

---

## Assumptions and Simplifications

### Data assumptions

- Each CSV row represents one order line item; `order_id` may appear more than once if an order has multiple SKUs.
- `status = delivered` is treated as on-time delivery; `status = delayed` is treated as late.
- Orders with status `in_transit`, `exception`, or `canceled` are included in total order count but excluded from the on-time rate denominator.
- Date fields are ISO strings (`YYYY-MM-DD`) and parsed without timezone adjustment.
- "Last month" in rule-based queries refers to the calendar month ending at the latest `order_date` in the dataset (December 2025), not the user's real-world current date.

### Analytics simplifications

- Delay rate is computed as `delayed / (delivered + delayed)` per group, not against a service-level agreement (SLA) threshold.
- Average delivery time includes only rows with a non-empty `delivery_date`.
- Weekly grouping uses ISO weeks starting on Monday.
- Monthly grouping uses calendar months derived from `order_date`.

### Forecasting simplifications

- Demand is measured as the sum of `quantity` per SKU per calendar month.
- Forecasting uses **simple linear regression** on monthly historical points — no seasonality, no confidence intervals.
- Negative regression projections are clamped to zero.
- Safety stock recommendation is a fixed **20% of average monthly demand**, not a formal inventory optimization model.
- If no SKU is mentioned in a forecast question, the most frequently ordered SKU in the dataset is used.

### AI simplifications

- OpenAI interprets intent but does not validate business logic beyond JSON schema shape.
- Rule-based fallback covers a fixed set of keyword patterns; it is not a general-purpose NLP parser.
- The model is instructed not to answer from memory, but prompt adherence depends on the chosen model.

---

## Limitations

### Product and UX

- Session cookies require `AUTH_SECRET` to be set securely in production.
- SQLite auth database is local to the server instance; not shared across serverless replicas without external storage.
- No query history, saved views, or export to CSV/PDF.
- No date-range picker on the dashboard; KPIs and charts cover the full dataset.
- UI table preview is capped at 10 rows for readability.

### AI orchestration

- Without `OPENAI_API_KEY`, only keyword-matched question patterns are supported reliably.
- With OpenAI, interpretation quality varies by model and phrasing; there is no ambiguity-resolution step (e.g. "Did you mean carrier or region?").
- The AI cannot access data outside the CSV and cannot answer questions that require external knowledge.

### Data and computation

- Entire dataset (400 rows) is held in memory; not designed for large-scale production volumes.
- No persistent database; data cannot be updated at runtime.
- No real-time or streaming updates.

### Forecasting

- SKU-level demand only; no carrier-, region-, or category-level forecasts.
- Sparse SKUs with few historical months produce unreliable or flat forecasts.
- No backtesting or accuracy metrics are reported.

### Deployment

- Live deployment URL must be configured manually in this README after hosting.
- Cold starts on serverless platforms may add latency to the first request.

---

## Unsupported Queries

The following types of questions are **not supported** or will produce unreliable results:

| Category | Example | Why unsupported |
|----------|---------|-----------------|
| Real-time tracking | "Where is order ORD-2026-123456 right now?" | Dataset is static; no live GPS or carrier API |
| SLA-based lateness | "How many orders missed a 3-day SLA?" | No SLA field in data; lateness inferred from `status` only |
| Multi-SKU forecast | "Forecast all crayon SKUs next quarter" | Forecast tool accepts one SKU at a time |
| Cross-dataset joins | "Compare this data to last year's warehouse report" | Single CSV only |
| Write operations | "Mark order X as delivered" | Read-only data layer |
| Arbitrary free-form SQL | "SELECT …" style ad-hoc queries | No SQL engine; only structured tool parameters |
| Non-English questions | Questions in other languages | Prompts and rules are English-only |
| Causal / prescriptive beyond inventory | "Should we switch from DHL to FedEx?" | No optimization or simulation engine |
| Questions about data not in CSV | "What's our customer NPS score?" | No NPS or customer survey fields |
| Vague time references (fallback mode) | "Show me recent problems" | Rule-based parser requires recognizable keywords |

If OpenAI routing is enabled, some of these may be mapped to the nearest supported analytics query, but results may be misleading. Prefer specific, data-grounded phrasing.

---

## Future Improvements

### Data and infrastructure

- Load CSV into **PostgreSQL** with indexed columns for `order_date`, `carrier`, `sku`, and `status` to support larger datasets and faster aggregations.
- Add a **Docker Compose** setup for reproducible local and CI environments.
- Implement **data refresh** from an upstream ETL pipeline or API.

### AI orchestration

- Add **ambiguity detection** — when a question could map to multiple tools or dimensions, ask one clarifying question before computing.
- Expand the **rule-based parser** with more patterns and entity extraction (dates, carriers, regions).
- Log query plans and results for **auditability** and debugging.
- Add **query history** in the UI so users can revisit past answers.

### Analytics and forecasting

- Support **date-range filters** on the dashboard and in NL queries.
- Add **SLA-based on-time metrics** if promised delivery dates become available.
- Offer **moving average** and **exponential smoothing** as alternative forecast methods with model selection.
- Report **forecast confidence intervals** and backtest accuracy on holdout months.
- Enable **category- and region-level** forecasting.

### Product and UX

- **Export** charts and tables to PNG/CSV.
- **Role-based access** if deployed in a multi-tenant environment.
- **Caching** of dashboard KPIs and frequent aggregations (Redis or in-memory TTL).
- **Unit tests** for analytics, forecast, and orchestrator modules (E2E covered by Playwright).
- **Skeleton and empty states** for zero-result queries with suggested follow-up questions.

---

## Deployment (Vercel)

1. Push the repository to GitHub.
2. Import the project in [Vercel](https://vercel.com).
3. Add environment variables: `AUTH_SECRET`, `AUTH_DEFAULT_USER`, `AUTH_DEFAULT_PASSWORD`, and optionally `OPENAI_API_KEY`.
4. Deploy — requires Node.js runtime for SQLite auth (`better-sqlite3`).
5. Update the **Live Demo** section at the top of this README with the deployed URL.
6. Provide test credentials to reviewers: `demo` / `spaceship2025`.

## Deployment (Railway)

Railway does **not** read your local `.env` file. You must set variables in the service **Variables** tab (or `railway variables`).

| Variable | Required | Notes |
|----------|----------|--------|
| `AUTH_SECRET` | **Yes** | Long random string (32+ chars). Login returns **500** if missing in production. |
| `AUTH_DEFAULT_USER` | Recommended | Default `demo` |
| `AUTH_DEFAULT_PASSWORD` | Recommended | Default `spaceship2025` |
| `OPENAI_API_KEY` | Optional | Enables LLM routing |
| `SQLITE_DATA_DIR` | Optional | Writable directory for `auth.db` (e.g. mount a Railway volume at `/data` and set `/data`) |

After deploy, verify configuration:

```bash
curl -sS https://YOUR-APP.up.railway.app/api/health
```

Expect `"ok": true` and `"authSecretSet": true`. If `authSecretSet` is false, add `AUTH_SECRET` and redeploy.

Build command: `npm run build` — Start command: `npm run start` (or `next start -p $PORT` if Railway sets `PORT`).

---

## Project Structure

```
e2e/
  auth.setup.ts             # Session bootstrap for UI tests
  login.spec.ts             # Auth flows
  dashboard.spec.ts         # KPI + chart tests
  ask-ai.spec.ts              # NL query + forecast tests
  api.spec.ts                 # API auth + system flow tests
  .auth/user.json             # Saved session (gitignored, auto-generated)
playwright.config.ts          # Playwright config + webServer
docs/
  Coding_assignment.pdf       # Assignment requirements
  logistics-spec.pdf          # Project specification
  REQUIREMENTS_CHECKLIST.md   # Requirement checkpoint list
src/
  app/
    api/
      auth/
        login/route.ts    # POST — validate credentials, set session cookie
        logout/route.ts   # POST — clear session cookie
        me/route.ts       # GET — current user (protected)
      dashboard/route.ts  # GET — KPIs and charts (protected)
      query/route.ts      # POST — NL queries (protected)
    globals.css             # Design tokens and theme
    layout.tsx              # Root layout, fonts
    page.tsx                # Entry point → AppShell
    login/page.tsx            # Login page
  components/
    AppShell.tsx            # Header, tabs, dashboard layout
    ChatInterface.tsx       # Ask AI input and results
    LoginForm.tsx           # Login form
    DynamicChart.tsx        # Recharts wrapper (bar, line, pie)
    ExplainabilityPanel.tsx # Filters, metrics, query plan
    KpiGrid.tsx             # KPI cards
    Skeleton.tsx            # Loading placeholders
  lib/
    analytics.ts            # KPIs, aggregations, analytics tool
    auth.ts                 # Basic Auth + session verification
    session.ts              # Signed cookie tokens (HMAC)
    db.ts                   # SQLite user store (better-sqlite3)
    data.ts                 # CSV loader, delivery helpers
    forecast.ts             # Forecasting tool
    orchestrator.ts         # AI routing and rule-based fallback
    types.ts                # Shared TypeScript types
  middleware.ts             # Route protection
mock_logistics_data.csv     # Source dataset (400 orders)
data/auth.db                # SQLite auth database (auto-created, gitignored)
.env.example                # Environment variable template
```

---

## License

MIT (or as specified by the repository owner).
