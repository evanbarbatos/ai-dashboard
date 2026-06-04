# Requirements Checklist

> Source documents: [`docs/Coding_assignment.pdf`](./Coding_assignment.pdf) · [`docs/logistics-spec.pdf`](./logistics-spec.pdf)  
> Last reviewed against codebase: June 2026

**Legend**

| Status | Meaning |
|--------|---------|
| ✅ | Implemented and verifiable in the project |
| ⚠️ | Partially implemented or needs action before submission |
| ❌ | Not implemented |
| ➕ | Extra (beyond minimum spec) |

---

## 1. Project Overview & Goals

| # | Requirement | Status | Notes |
|---|-------------|--------|-------|
| 1.1 | Build a full-stack AI-powered logistics analytics dashboard | ✅ | Next.js App Router + API routes |
| 1.2 | Work with structured data | ✅ | `mock_logistics_data.csv` (400 orders) |
| 1.3 | Design meaningful analytics | ✅ | KPIs, charts, aggregations |
| 1.4 | Integrate AI responsibly | ✅ | Orchestrator routes to tools; no AI-generated numbers |
| 1.5 | Implement forecasting | ✅ | Linear regression on monthly SKU demand |
| 1.6 | Deploy a production-ready system | ⚠️ | App builds; **live public URL not yet added to README** |
| 1.7 | Communicate technical decisions clearly | ✅ | `README.md` with architecture, AI approach, tradeoffs |

---

## 2. Core Concept — Three Levels of Intelligence

| # | Requirement | Status | Notes |
|---|-------------|--------|-------|
| 2.1 | **Descriptive** — dashboards and visualizations | ✅ | Overview tab with KPIs + charts |
| 2.2 | **Diagnostic** — NL queries answered from data | ✅ | Ask AI tab + `/api/query` |
| 2.3 | **Predictive & prescriptive** — demand forecasting | ✅ | Forecast tool + inventory recommendation |
| 2.4 | Single unified dataset for all features | ✅ | One CSV shared by dashboard and AI tools |

---

## 3. Dashboard (§4.1)

### 3.1 Minimum KPIs

| # | KPI | Status | Implementation |
|---|-----|--------|----------------|
| 3.1.1 | Total orders | ✅ | `getDashboardKPIs()` |
| 3.1.2 | Delivered orders | ✅ | `status = delivered` |
| 3.1.3 | Delayed orders | ✅ | `status = delayed` |
| 3.1.4 | On-time delivery rate | ✅ | `delivered / (delivered + delayed)` |
| 3.1.5 | Average delivery time | ✅ | Mean days between order and delivery dates |

### 3.2 Minimum Charts (≥ 2 required)

| # | Chart | Status | Implementation |
|---|-------|--------|----------------|
| 3.2.1 | Order volume over time | ✅ | Monthly line chart |
| 3.2.2 | Delivery performance (delayed vs on-time) | ✅ | Grouped bar chart by month |
| 3.2.3 | Carrier or destination breakdown | ✅ | Carrier bar chart (bonus: exceeds minimum) |

---

## 4. Natural Language Queries (§4.2)

| # | Requirement | Status | Notes |
|---|-------------|--------|-------|
| 4.1 | Users can ask operational questions in natural language | ✅ | Ask AI tab |
| 4.2 | Example: *"Show delayed orders by week for the last 3 months"* | ✅ | Rule-based + OpenAI routing |
| 4.3 | Example: *"Which carrier has the highest delay rate?"* | ✅ | Analytics tool, delay_rate by carrier |
| 4.4 | Example: *"How many orders were delivered late last month?"* | ✅ | Rule-based filter on delayed status |
| 4.5 | System interprets the question | ✅ | `orchestrator.ts` |
| 4.6 | System retrieves relevant data | ✅ | `executeAnalyticsQuery()` / `executeForecastQuery()` |
| 4.7 | Returns a direct answer | ✅ | `result.answer` |
| 4.8 | Returns a chart | ✅ | When query has a dimension |
| 4.9 | Returns answer **or** chart **or** both | ✅ | Both returned when applicable |

---

## 5. Dynamic Chart Generation (§4.3)

| # | Requirement | Status | Notes |
|---|-------------|--------|-------|
| 5.1 | Automatically select appropriate chart type | ✅ | Orchestrator sets `bar` / `line` / `pie` |
| 5.2 | Render charts dynamically | ✅ | `DynamicChart.tsx` (Recharts) |
| 5.3 | Support a subset of analytical queries | ✅ | Structured analytics tool parameters |

---

## 6. Explainability (§4.4)

| # | Requirement | Status | Notes |
|---|-------------|--------|-------|
| 6.1 | Filters used (e.g. time range) | ✅ | `ExplainabilityPanel` — filters section |
| 6.2 | Metrics and dimensions | ✅ | Shown in explainability metadata |
| 6.3 | Query plan / structured interpretation | ✅ | `plan.interpretation` + query plan field |
| 6.4 | Access to underlying data (table or summary) | ✅ | Data table preview (up to 10 rows) |

---

## 7. Data Handling (§4.5)

| # | Requirement | Status | Notes |
|---|-------------|--------|-------|
| 7.1 | Use provided dataset or database | ✅ | `mock_logistics_data.csv` |
| 7.2 | Treat all data as read-only | ✅ | No write endpoints for logistics data |
| 7.3 | Correct aggregation and filtering | ✅ | Typed filters in `analytics.ts` |

---

## 8. AI-Orchestrated Analytical Tools (§5)

### 8.1 Orchestration Principles

| # | Requirement | Status | Notes |
|---|-------------|--------|-------|
| 8.1.1 | AI acts as routing/orchestration, not source of truth | ✅ | AI selects tool; TypeScript computes |
| 8.1.2 | Interpret user's question | ✅ | OpenAI function calling or rule-based |
| 8.1.3 | Select correct computation path | ✅ | Analytics vs forecast tool |
| 8.1.4 | Call appropriate tool | ✅ | `run_analytics_query` / `run_forecast_query` |
| 8.1.5 | Present results clearly | ✅ | Answer + chart + explainability UI |
| 8.1.6 | **Must NOT** generate answers without computation | ✅ | All numbers from deterministic engines |

### 8.2 Tool A — Query (Analytics)

| # | Requirement | Status | Notes |
|---|-------------|--------|-------|
| 8.2.1 | Dashboard queries | ✅ | `/api/dashboard` |
| 8.2.2 | Aggregations | ✅ | count, sum, avg, delay_rate |
| 8.2.3 | KPI calculations | ✅ | Shared analytics engine |
| 8.2.4 | Example: delayed orders by week | ✅ | Supported |
| 8.2.5 | Example: highest carrier delay rate | ✅ | Supported |

### 8.3 Tool B — Forecasting

| # | Requirement | Status | Notes |
|---|-------------|--------|-------|
| 8.3.1 | Predict future demand | ✅ | Monthly SKU forecast |
| 8.3.2 | Example: *"Predict demand for SKU X for the next 4 months"* | ✅ | SKU extraction + periods param |
| 8.3.3 | Example: *"How much inventory should I plan?"* | ✅ | Inventory recommendation returned |
| 8.3.4 | Use historical dataset data | ✅ | Monthly quantity sums from CSV |
| 8.3.5 | Apply a basic forecasting method | ✅ | Linear regression |
| 8.3.6 | Return forecast values | ✅ | `result.forecast[]` |
| 8.3.7 | Return visualization (historical + forecast) | ✅ | Dual-series line chart |
| 8.3.8 | Return inventory recommendation | ✅ | 20% safety stock rule |
| 8.3.9 | Return methodology explanation | ✅ | `result.methodology` |

### 8.4 Expected System Flow

| # | Step | Status |
|---|------|--------|
| 8.4.1 | User Question | ✅ |
| 8.4.2 | AI Interpretation | ✅ |
| 8.4.3 | Tool Selection | ✅ |
| 8.4.4 | Structured Input | ✅ |
| 8.4.5 | Computation | ✅ |
| 8.4.6 | Result | ✅ |
| 8.4.7 | Explanation | ✅ |
| 8.4.8 | Visualization | ✅ |

---

## 9. Architecture Guidelines (§9)

| # | Requirement | Status | Notes |
|---|-------------|--------|-------|
| 9.1 | Avoid raw AI-generated SQL without validation | ✅ | Structured query params only |
| 9.2 | Prefer structured query generation | ✅ | `AnalyticsQueryPlan` / `ForecastQueryPlan` |
| 9.3 | Separate AI interpretation | ✅ | `orchestrator.ts` |
| 9.4 | Separate data computation | ✅ | `analytics.ts`, `forecast.ts` |
| 9.5 | Separate business logic | ✅ | `data.ts`, typed filters |

---

## 10. Deployment (§6)

| # | Requirement | Status | Notes |
|---|-------------|--------|-------|
| 10.1 | Deployed to publicly accessible URL | ❌ | **Action required:** deploy to Vercel/AWS and add URL |
| 10.2 | Fully usable without local setup | ⚠️ | Depends on deployment being completed |
| 10.3 | Stable and functional for reviewers | ⚠️ | Verify after deployment |
| 10.4 | Do not commit secrets | ✅ | `.env*` gitignored; `.env.example` provided |
| 10.5 | If auth used → provide test credentials | ✅ | `demo` / `spaceship2025` in README + login page |

---

## 11. Deliverables (§10 / §16)

| # | Deliverable | Status | Notes |
|---|-------------|--------|-------|
| 11.1 | Source code repository | ⚠️ | Code exists locally; confirm remote repo link for submission |
| 11.2 | Live deployed application URL | ❌ | Placeholder in README — **must update before submit** |
| 11.3 | README.md | ✅ | Present with required sections |
| 11.4 | Repository link (submission) | ⚠️ | Add when repo is published |
| 11.5 | Credentials if auth required (submission) | ✅ | Documented: `demo` / `spaceship2025` |

---

## 12. README Requirements (§11)

| # | Section | Status | Location in README |
|---|---------|--------|-------------------|
| 12.1 | Local setup instructions | ✅ | Setup |
| 12.2 | Environment variables | ✅ | Environment variables + Authentication |
| 12.3 | System overview | ✅ | Architecture → System overview |
| 12.4 | Key design decisions | ✅ | Architecture → Key design decisions |
| 12.5 | Data flow | ✅ | Architecture → Data flow |
| 12.6 | How questions are interpreted | ✅ | AI Approach |
| 12.7 | How tools are selected | ✅ | AI Approach → Tool selection |
| 12.8 | Assumptions / simplifications | ✅ | Assumptions and Simplifications |
| 12.9 | Limitations | ✅ | Limitations |
| 12.10 | Unsupported queries | ✅ | Unsupported Queries |
| 12.11 | Future improvements | ✅ | Future Improvements |

---

## 13. Evaluation Criteria (§13) — Self-Assessment

| Category | Weight | Status | Notes |
|----------|--------|--------|-------|
| Product & UX | 15% | ✅ | Dashboard + Ask AI tabs, login, dark UI |
| Frontend | 15% | ✅ | React, Recharts, responsive layout |
| Backend & Architecture | 20% | ✅ | API routes, orchestrator, separation of concerns |
| Data Correctness | 20% | ✅ | Typed aggregations, documented KPI definitions |
| AI Orchestration | 15% | ✅ | Tool routing; optional OpenAI + rule fallback |
| Forecasting | 10% | ✅ | Linear regression + inventory recommendation |
| Deployment | 5% | ❌ | **Not yet deployed** |

---

## 14. Bonus Features (§14) — Optional

| # | Feature | Status |
|---|---------|--------|
| 14.1 | Query history | ❌ |
| 14.2 | Caching | ❌ |
| 14.3 | Tests | ✅ | Playwright E2E (`npm run test:e2e`) |
| 14.4 | Docker setup | ❌ |
| 14.5 | Advanced explainability | ⚠️ Basic explainability implemented |
| 14.6 | Handling ambiguous queries | ❌ |

---

## 15. Extras (Beyond Spec)

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 15.1 | Authentication | ➕ ✅ | SQLite + session cookie + HTTP Basic Auth |
| 15.2 | Premium UI (taste-skill redesign) | ➕ ✅ | Dark theme, motion, Phosphor icons |
| 15.3 | Sign out / session management | ➕ ✅ | `/api/auth/logout`, header sign-out |

---

## 16. Pre-Submission Action Items

- [ ] Deploy to Vercel (or AWS) and confirm app is publicly accessible
- [ ] Update **Live Demo** URL in `README.md`
- [ ] Confirm GitHub repository link is ready for submission
- [ ] Verify test login works on deployed URL (`demo` / `spaceship2025`)
- [ ] Smoke-test all three example NL questions on production
- [ ] Smoke-test one forecast question on production
- [ ] Confirm `AUTH_SECRET` is set in production environment variables
- [ ] Confirm no secrets are committed to the repository

---

## 17. Quick Verification Commands (Local)

```bash
# Install and run
npm install
npm run dev

# Build check
npm run build

# Auth + dashboard (Basic Auth)
curl -u demo:spaceship2025 http://localhost:3000/api/dashboard

# Example NL query
curl -u demo:spaceship2025 -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question":"Which carrier has the highest delay rate?"}'
```

---

## Summary

| Area | Done | Partial | Not Done |
|------|------|---------|----------|
| Core functional requirements | 47 | 0 | 0 |
| Deployment & submission | 2 | 3 | 2 |
| Bonus (optional) | 0 | 1 | 5 |
| **Total tracked checkpoints** | **49** | **4** | **7** |

**Overall:** Core assignment requirements are implemented. **Deployment and submission artifacts** (live URL, repo link) are the main gaps before final handoff.
