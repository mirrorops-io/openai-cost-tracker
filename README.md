# openai-cost-tracker

Log every OpenAI API call with its **real per-call cost** to Postgres, then run three
monitoring queries that catch the misconfiguration quietly burning your budget.

This is the logging wrapper, schema, and monitoring SQL from the MirrorOps video
**"I Spent $847 on OpenAI Last Month. Here Is the Receipt and the Mistake."** — where a
model hardcoded to `gpt-4o` instead of `gpt-4o-mini` for a summarization workflow wasted
~$600 in a single month. The fix was two lines. Finding it required per-call logging.

MIT licensed. No SaaS, no telemetry — it writes to your own Postgres.

## Install

```bash
npm install openai-cost-tracker openai pg
```

`openai` and `pg` are peer dependencies — you bring your own versions.

## 1. Create the table

```bash
psql "$DATABASE_URL" -f node_modules/openai-cost-tracker/sql/schema.sql
```

## 2. Wrap your calls

```ts
import OpenAI from "openai";
import { Pool } from "pg";
import { createLoggedCall, PostgresSink } from "openai-cost-tracker";

const openai = new OpenAI();
const sink = new PostgresSink(new Pool({ connectionString: process.env.DATABASE_URL }));
const loggedCall = createLoggedCall(openai, sink);

const response = await loggedCall(
  { model: "gpt-4o-mini", messages },
  { workflow_id: "wf_email", workflow_name: "email-summary" },
);
```

The wrapper is transparent: it returns the exact OpenAI response, after logging
`workflow`, `model`, token counts, computed `cost`, and `duration_ms`. If the log write
fails, the error is recorded and your call still returns — a dropped log row is cheaper
than a dropped customer response.

> Logging is decoupled via the `CallSink` interface. `PostgresSink` is the production one;
> implement your own to log to ClickHouse, a file, stdout, whatever.

## 3. Monitor

Three queries in [`sql/`](./sql), straight from the video:

| Query | What it catches | Cadence |
|---|---|---|
| [`daily-spend-alert.sql`](./sql/daily-spend-alert.sql) | any workflow over $50/day | hourly cron → Slack |
| [`cost-anomaly.sql`](./sql/cost-anomaly.sql) | per-call cost >2x the trailing-week average | hourly cron → Slack |
| [`model-audit.sql`](./sql/model-audit.sql) | a workflow running on a model it shouldn't (the $600 bug) | weekly report |

Pipe the rows into a Slack incoming webhook (`SLACK_WEBHOOK_URL`).

## The mistake, and the fix

The bug — a model hardcoded for the whole node:

```jsonc
{ "model": "gpt-4o", "messages": [] } // should have been gpt-4o-mini for summarization
```

The fix — route by operation ([`examples/routing-fix.ts`](./examples/routing-fix.ts)):

```ts
const model = operation === "summarize" ? "gpt-4o-mini" : "gpt-4o";
```

## Pricing

`calculateCost(model, usage)` uses the table in [`src/pricing.ts`](./src/pricing.ts)
(USD per 1M tokens). Unknown models **throw** — a silent `$0` is how a misconfigured
workflow hides for three months. Update the numbers when OpenAI changes pricing.

## Develop

```bash
npm install
npm run typecheck   # tsc --noEmit
npm test            # node:test via tsx, no DB or API key needed
npm run build       # emits dist/
```

Tests stub the OpenAI client and the sink, so they run with no Postgres and no API key.
