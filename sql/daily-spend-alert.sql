-- Daily spend by workflow. Run every hour via cron; pipe rows into a Slack webhook.
-- Any workflow over the threshold today gets you pinged with the breakdown.
SELECT workflow_name, SUM(cost) AS today_cost
FROM openai_calls
WHERE timestamp::date = CURRENT_DATE
GROUP BY workflow_name
HAVING SUM(cost) > 50;  -- alert threshold (USD)
