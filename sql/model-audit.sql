-- Weekly model audit. Which models did each workflow actually use, and what did it cost?
-- If a workflow you expected on gpt-4o-mini shows up under gpt-4o, investigate —
-- that is exactly the $600 mistake from the video.
SELECT
  workflow_name,
  model,
  COUNT(*)            AS calls,
  SUM(input_tokens)   AS in_tokens,
  SUM(output_tokens)  AS out_tokens,
  SUM(cost)           AS total_cost
FROM openai_calls
WHERE timestamp > NOW() - INTERVAL '7 days'
GROUP BY workflow_name, model
ORDER BY total_cost DESC;
