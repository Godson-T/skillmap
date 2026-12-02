<p align="center">
  <img src="./public/favicon.svg" width="80" height="80" alt="SkillMap ticket logo">
</p>

<h1 align="center">SkillMap</h1>

<p align="center">Map the skills you have to the role you want. See what to learn next and which skills employers mention in real job postings.</p>

<p align="center">
  <a href="https://github.com/Godson-T/skillmap/actions/workflows/ci.yml"><img src="https://github.com/Godson-T/skillmap/actions/workflows/ci.yml/badge.svg?branch=main" alt="Continuous integration status for main"></a>
</p>

[Quick start](#quick-start) · [Ticket ranking](#how-tickets-are-ranked) · [Testing](#testing) · [Configuration](#environment-variables) · [Architecture](#architecture) · [API contract](#api-contract) · [Deployment](#deploying-vercel)

## How it works

1. **Build a plan.** Enter your skills, choose a region, and optionally add a target role. The interactive map opens first. Select a path to see how your current skills connect to the next roles on your timetable.
2. **Pick your next skill.** On a phone, the **View learning tickets** shortcut at the top of the map names your first recommended skill. Tap it to jump to your tickets. Select a station to inspect its connections, see which steps use it, and try a practical checkpoint. When posting evidence is available, the map and tickets show how many sampled jobs mention the skill and where those jobs were sampled.
3. **Track progress.** Mark a skill as learned from the map or a ticket. Resume your latest plan in the same browser, refresh the posting sample independently, or share a text summary.

**Reading the evidence.** Posting counts come from public Greenhouse and Lever boards. The map, timelines, and demand forecasts are AI estimates. If fewer than ten postings match locally, SkillMap labels the broader sample as worldwide.

The [employer skill analysis](docs/employer-skills.md) records the posting sample and practical exercises. The [roadmap](docs/roadmap.md) tracks proposed features and acceptance checks. The [design system](DESIGN.md) documents the interface.

## How tickets are ranked

Select a target career and path. SkillMap combines the path requirements with role-specific CS, AI and professional skills, then expands their prerequisites. For example, an ML engineer's route includes statistics and model evaluation, while a platform engineer's route emphasizes operating systems and networking. Custom roles use their generated path and shared foundations.

Use **Focus first** to open the recommended technical checkpoint in the graph. As you mark foundations learned, the shortcut advances to the next eligible foundation and then to a career skill. The route map connects CS Fundamentals, Operating Systems, and Data Structures & Algorithms to the target role alongside up to three ranked technical skills. It includes up to two directly related prerequisites the learner already holds. A separate Soft skills section lists relevant professional skills still to learn.

The recommender filters out starting and learned skills. A priority queue and Kahn’s topological traversal identify the skills a learner can start now. Among eligible skills, Reciprocal Rank Fusion adds `1 / (60 + rank)` for each available signal: career-path order and frequency in the sampled postings. Under 30 postings, only skills from the career curriculum receive posting credit. Larger samples can introduce additional skills after ready career requirements. Skills supported by both sources rank first, followed by ready CS foundations, other path requirements, and posting-only suggestions. One of the three tickets is reserved for a ready programming, CS, DSA, or operating systems foundation while one remains. On the Databricks job board, a company-name mention needs explicit platform-use context to count as a skill. A missing posting sample leaves curriculum recommendations available. The map and wallet share the same skill IDs, so completing a ticket updates the recommendations and preserves its evidence under **Completed career tickets**. [Kahn, 1962](https://doi.org/10.1145/368996.369025) · [Cormack et al., SIGIR 2009](https://doi.org/10.1145/1571941.1572114)

**Reading the evidence.** A measured ticket shows the number of matching postings in the sample. The shared dictionary recognizes explicit phrases such as *technical writing*, *cross-functional collaboration*, and *AI literacy*. A curriculum recommendation can appear without a posting count. The foundation choices draw on undergraduate CS guidelines and employer research on graduate hiring. The ranking has not been validated against student career outcomes. [CS2023 knowledge areas](https://csed.acm.org/knowledge-areas/) · [NACE Job Outlook 2026 Spring Update, p. 21](https://www.naceweb.org/docs/default-source/default-document-library/2026/publication/research-report/2026-job-outlook-report-spring-update.pdf#page=21)

## Quick start

You need Node.js 22.12 or later, npm, and a Groq API key for route generation.

```bash
git clone https://github.com/Godson-T/skillmap.git
cd skillmap
npm ci
cp .env.example .env
```

In PowerShell, use `Copy-Item .env.example .env` for the last step. Set `GROQ_API_KEY` in the new `.env` file, then start the app and API together.

```bash
npm run dev
```

Open the local URL printed by Vite, usually [localhost:5173](http://localhost:5173).

On Windows, if Node reports `UNABLE_TO_VERIFY_LEAF_SIGNATURE` when contacting
Groq or the job boards, start Vite with the Windows trusted certificate store.
With Node 24, run this from the project directory:

```powershell
node --use-system-ca node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5180
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server with `/api/analyze` mounted as middleware |
| `npm run build` / `npm run preview` | Production build; `preview` also mounts the API |
| `npm run lint` | ESLint (must pass in CI) |
| `npm test` | Unit and API-handler tests (Vitest, Groq mocked) |
| `npm run test:e2e` | Playwright end-to-end tests for route planning, API errors, and mobile tickets |
| `npm run boards:check` | Checks which curated job boards currently respond |

### Testing

Run `npm test` to check the ranking formula, alias handling, and the eligibility boundary at 29 and 30 postings alongside the rest of the unit and API tests. Run `npm run test:e2e` for the browser suite after installing its browsers.

The mobile ticket tests use Chromium and WebKit with emulated phone widths of 320, 390, and 412 px. They resume a saved plan, reach the first ticket from the map, mark and unmark a skill, open the ranking explanation, and check for horizontal overflow.

Install the desktop and phone test browsers with `npx playwright install chromium webkit`. To use an existing Chrome, install WebKit with `npx playwright install webkit` and run:

```bash
PW_CHROMIUM_PATH=/path/to/chrome npm run test:e2e
```

## Environment variables

All variables are server-side only. None use the `VITE_` prefix, so none are bundled
into the browser. Full annotated list: [`.env.example`](.env.example).

| Variable | Default | Purpose |
|---|---|---|
| `GROQ_API_KEY` | **required** | Groq API key |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Model ID. Defaults to a Groq *Production* model |
| `LLM_TIMEOUT_MS` | `20000` | Per-attempt upstream timeout, clamped to 1–30 s. Both attempts share a 50 s deadline |
| `LLM_MAX_TOKENS` | `6000` | Completion budget, including reasoning tokens, clamped to 512–12000 |
| `ALLOWED_ORIGINS` | *(empty)* | Extra cross-origin callers (same-origin is always allowed) |
| `TRUST_PROXY` | *(empty)* | Read client IP and host from `X-Forwarded-*`. Automatic on Vercel; set only behind a proxy that overwrites those headers |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | *(empty)* | Shared rate-limit store. `KV_REST_API_URL` / `_TOKEN` are also accepted |
| `RATE_LIMIT_PER_MINUTE` | `5` | Per client IP |
| `RATE_LIMIT_PER_DAY` | `40` | Per client IP |
| `DAILY_REQUEST_CAP` | `2000` | Global analyses per UTC day (budget guard) |
| `DEGRADED_DAILY_CAP` | `100` | Global cap while Redis is configured but unreachable (limits fall back to per-instance memory) |
| `RATE_LIMIT_SALT` | `skillmap` | Salt used to hash IPs into rate-limit keys. **Set it in production**; an error is logged if it is missing |
| `MARKET_RATE_LIMIT_PER_MINUTE` | `10` | `/api/market`, per client IP (separate from the analysis budget) |
| `MARKET_RATE_LIMIT_PER_DAY` | `200` | `/api/market`, per client IP |

Malformed numeric values are reported in a `ratelimit_config` log line at startup and
the default is used.

## Architecture

```mermaid
flowchart LR
    UI["React planner"] --> A["POST /api/analyze"]
    UI --> M["POST /api/market"]
    A --> V["Validate inputs and apply rate limits"]
    V --> G["Groq"]
    G --> R["Validate report"]
    R --> UI
    M --> B["Match and sample Greenhouse and Lever postings"]
    B --> C["Count skill mentions"]
    C --> UI
```

Vite serves both endpoints during development and preview. On Vercel, the API adapters delegate to the same [request handlers](server/handler.js). Both endpoints validate input and enforce separate request budgets.

| Path | Role |
|---|---|
| `server/prompt.js` | **The only copy** of the system prompt and user-message builder |
| `server/schema.js` | Input schema and report schema. Clamps numbers, defaults enums, drops dangling graph edges, strips invented citations |
| `shared/options.js` | Locations, roles, suggested skills and input limits, shared by the UI and the API |
| `shared/skills.js` | Skill taxonomy with aliases (`JS`→JavaScript, `k8s`→Kubernetes, …) and skill-gap math |
| `src/lib/routeStations.js` | Places skills in stable lanes and draws the directed connections on the route map |
| `server/market/` | Live job-posting data: curated boards, title/location filters, skill extraction, cached aggregation |

### Live job-posting data (`POST /api/market`)

Input is `{ goal, location }`, validated like `/api/analyze`; a target role is
required. It needs no Groq key and runs in parallel with the AI report.

1. Fetch the job lists of the boards in `server/market/boards.js`. This is a fixed,
   server-side list, so user input never becomes part of a URL. Lists are cached for
   6 h.
2. Keep postings whose **title** matches the role (`server/market/filters.js`) and
   whose location matches the region. If fewer than 10 match locally, use all
   locations and say so.
3. Fetch full descriptions for matches only. That is at most 15 per company and 150
   in total, cached for 24 h.
4. Extract skills with the shared taxonomy (`server/market/extract.js`). This uses no
   LLM, so counts are reproducible. Common-word collisions ("go", "react to",
   "rest") are guarded against.
5. Return the top 15 skills as `count` and `share`, plus `sampleSize`, `scope`,
   `lowSample` (n < 30), companies, board health, the source, `fetchedAt` and up to
   6 example posting links. Results are cached for 1 h.

Caveats shown in the UI:

- The boards skew toward tech companies and startups.
- Dictionary matching under-counts niche tools.
- Small samples are flagged.

The UI shows aggregate counts and links out to postings; it does not republish job
descriptions.

### API contract

**Success (200):**

```json
{ "requestId": "…", "report": { "risingSkills": [], "knowledgeGraph": {}, "careerPaths": [],
  "dyingSkills": [], "topMicroSkills": [] }, "meta": { "model": "…", "estimate": true, "disclaimer": "…" } }
```

**Error:**

```json
{ "requestId": "…", "error": { "code": "INVALID_INPUT", "message": "…", "retryable": false,
  "issues": [{ "field": "skills", "message": "…" }] } }
```

| Status | Codes |
|---|---|
| 400 | `INVALID_JSON`, `INVALID_INPUT` |
| 403 | `ORIGIN_NOT_ALLOWED` |
| 405 | `METHOD_NOT_ALLOWED` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 429 | `RATE_LIMITED`, `DAILY_LIMIT` (with `Retry-After`) |
| 500 | `INTERNAL` (includes Groq 4xx request errors, which a retry cannot fix) |
| 502 | `BAD_OUTPUT`, `UPSTREAM_ERROR` |
| 503 | `UPSTREAM_BUSY` (Groq 429/5xx, with `retryAfterSeconds` when known), `SERVICE_UNAVAILABLE`, `GLOBAL_DAILY_CAP` |
| 504 | `TIMEOUT` |

`retryable` in the error body tells the client whether trying again could help.

Provider error bodies, the model's raw output and token usage are never returned to the
client.

### Limits

| Input | Limit |
|---|---|
| Skills | 1–25 items, ≤ 40 characters and ≤ 5 words each, ≤ 800 characters total. Letters (any script, including combining marks), numbers, spaces and `. + # / & ( ) ' - _` only. Text is NFC-normalized; newlines and tabs are rejected |
| `location` | One of `US`, `India`, `EU`, `UK`, `Remote` (case-insensitive) |
| `goal` | One of the 29 preset roles, or a custom role ≤ 60 characters and ≤ 8 words with the same character rules. Custom roles are kept on purpose, so users can type roles that are not in the list |

Model output is validated leniently: a malformed item (one bad edge, an empty skill)
is dropped rather than failing the whole report, over-long lists are truncated, and
non-numeric scores get neutral defaults. A section with no valid items still fails
validation and triggers the single retry.

User text is sent to the model as JSON inside a delimited `<profile>` block. The prompt
tells the model to treat that block as data, not instructions.

### Logging

Each request produces one JSON line, `event: "analyze"`. It contains:

- request ID, status and error code
- latency
- model, prompt version and attempts
- prompt, completion and total tokens
- skills **count**, location enum and goal kind (`none`, `preset` or `custom`)

It never contains the skills text, the goal text, the prompt, the IP or the key.
`/api/market` logs `event: "market"` with sample size, scope, boards OK, failed
detail fetches, `degraded` and `cached`.

Events worth alerting on:

| Event | Level | Meaning |
|---|---|---|
| `ratelimit_config` | error | Production without Redis, half-set Redis env, or missing salt (logged at startup) |
| `ratelimit_degraded` | error | Redis unreachable; limits fell back to memory with `DEGRADED_DAILY_CAP` (at most once a minute) |
| `market_boards_failed` | warn | One or more job boards failed, with the reason per board |
| `market_details_failed` | warn | Posting detail fetches failed; the result is marked `degraded` |

## Deploying (Vercel)

1. Import the repo and set `GROQ_API_KEY`.
2. Strongly recommended: add Upstash Redis from the Vercel Marketplace so the rate
   limits and daily cap are shared across instances. Without it they apply per warm
   instance only.
3. Set `RATE_LIMIT_SALT` to a random value.
4. `vercel.json` gives `/api/analyze` `maxDuration: 60` (the LLM client stops at 50 s)
   and `/api/market` 30 (worst case 23 s). Endpoints and limits are listed once in
   `server/routes.js`; `tests/routes.test.js` fails if they drift.

## Known limits

- CORS stops other *websites* from using your key. It does not stop scripts that call
  the API directly. The rate limits and daily cap are the real abuse and budget
  controls.
- The model has no live data. Demand scores, timelines and "upside" are estimates and
  are labelled as such. The job-posting section is measured, but from a curated set
  of company boards rather than the whole market.
- Board tokens can go stale as companies change ATS. Run `npm run boards:check` and
  edit `server/market/boards.js`.
- Free learning links in tickets, map checkpoints, and Quick wins come from a skill-matched catalog. On 2 December 2026 we checked the public material at all 18 destinations. Examples include [Harvard CS50x](https://cs50.harvard.edu/x/) for CS fundamentals, [MIT OpenCourseWare](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/) for DSA, and the [OSTEP textbook](https://pages.cs.wisc.edu/~remzi/OSTEP/) for operating systems. Free access refers to the linked reading or lectures. Certificates, hosted labs, and cloud compute may have separate costs. Skills without a verified match show an availability message.
