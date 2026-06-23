-- The table every loggedCall() writes to.
CREATE TABLE IF NOT EXISTS openai_calls (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workflow_id   TEXT        NOT NULL,
  workflow_name TEXT        NOT NULL,
  model         TEXT        NOT NULL,
  input_tokens  INTEGER     NOT NULL,
  output_tokens INTEGER     NOT NULL,
  cost          NUMERIC(12,6) NOT NULL,
  duration_ms   INTEGER     NOT NULL,
  timestamp     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The monitoring queries filter by day and group by workflow — index for both.
CREATE INDEX IF NOT EXISTS idx_openai_calls_timestamp ON openai_calls (timestamp);
CREATE INDEX IF NOT EXISTS idx_openai_calls_workflow  ON openai_calls (workflow_name, timestamp);
