import type { Pool } from "pg";
import type { CallLog, CallSink } from "./types.js";

/**
 * Persists call logs to the `openai_calls` table (see sql/schema.sql).
 * Pass any pg Pool: `new PostgresSink(new Pool({ connectionString: process.env.DATABASE_URL }))`.
 */
export class PostgresSink implements CallSink {
  constructor(private pool: Pool) {}

  async record(row: CallLog): Promise<void> {
    await this.pool.query(
      `INSERT INTO openai_calls
         (workflow_id, workflow_name, model, input_tokens, output_tokens, cost, duration_ms, timestamp)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        row.workflow_id,
        row.workflow_name,
        row.model,
        row.input_tokens,
        row.output_tokens,
        row.cost,
        row.duration_ms,
        row.timestamp,
      ],
    );
  }
}
