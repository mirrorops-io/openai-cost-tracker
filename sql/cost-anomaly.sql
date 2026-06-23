-- Per-call cost anomaly detection. Flags a workflow whose average cost-per-call today
-- is more than 2x its trailing-week average — catches a model misconfig the same day
-- instead of at the end of the month.
WITH daily AS (
  SELECT
    workflow_name,
    timestamp::date AS day,
    AVG(cost) AS avg_cost
  FROM openai_calls
  WHERE timestamp > NOW() - INTERVAL '7 days'
  GROUP BY workflow_name, timestamp::date
)
SELECT
  workflow_name,
  AVG(avg_cost) FILTER (WHERE day = CURRENT_DATE) AS today,
  AVG(avg_cost) FILTER (WHERE day < CURRENT_DATE) AS past_week
FROM daily
GROUP BY workflow_name
HAVING AVG(avg_cost) FILTER (WHERE day = CURRENT_DATE) >
       AVG(avg_cost) FILTER (WHERE day < CURRENT_DATE) * 2;
