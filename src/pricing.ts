// Per-model OpenAI pricing in USD per 1M tokens.
// Source: https://openai.com/api/pricing/ (verify before relying on it — OpenAI changes prices).
// ponytail: hardcoded table, not a live pricing API. Update the numbers when OpenAI does.

export interface Usage {
  prompt_tokens: number;
  completion_tokens: number;
}

export interface ModelPrice {
  /** USD per 1M input tokens */
  input: number;
  /** USD per 1M output tokens */
  output: number;
}

export const PRICING: Record<string, ModelPrice> = {
  "gpt-4o": { input: 5.0, output: 15.0 },
  "gpt-4o-mini": { input: 0.15, output: 0.6 },
  // add models as you use them
  "text-embedding-3-small": { input: 0.02, output: 0 },
  "text-embedding-3-large": { input: 0.13, output: 0 },
};

/**
 * Cost of a single call in USD. Throws on an unknown model — fail loud, because a
 * silent 0 is exactly how a misconfigured workflow hides for three months.
 */
export function calculateCost(model: string, usage: Usage): number {
  const price = PRICING[model];
  if (!price) {
    throw new Error(
      `Unknown model "${model}" — add it to PRICING in src/pricing.ts so its cost is tracked.`,
    );
  }
  return (
    (usage.prompt_tokens / 1_000_000) * price.input +
    (usage.completion_tokens / 1_000_000) * price.output
  );
}
