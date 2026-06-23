import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateCost } from "../src/pricing.js";

test("gpt-4o: 1M in + 1M out = $5 + $15 = $20", () => {
  const cost = calculateCost("gpt-4o", { prompt_tokens: 1_000_000, completion_tokens: 1_000_000 });
  assert.equal(cost, 20);
});

test("gpt-4o-mini: 1M in + 1M out = $0.15 + $0.60 = $0.75", () => {
  const cost = calculateCost("gpt-4o-mini", {
    prompt_tokens: 1_000_000,
    completion_tokens: 1_000_000,
  });
  assert.ok(Math.abs(cost - 0.75) < 1e-9);
});

test("the $600 mistake: gpt-4o vs mini is 25-33x on the stated pricing", () => {
  // Per-1M ratios are input 5/0.15 = 33.3x, output 15/0.60 = 25x — so any token mix
  // lands between 25x and 33x. (The script's "~15x" understates this; see README note.)
  // 6000 summaries, ~700 in / ~150 out tokens each (illustrative) → ~29x blended.
  const usage = { prompt_tokens: 6000 * 700, completion_tokens: 6000 * 150 };
  const onFull = calculateCost("gpt-4o", usage);
  const onMini = calculateCost("gpt-4o-mini", usage);
  const ratio = onFull / onMini;
  assert.ok(ratio > 25 && ratio < 33, `ratio was ${ratio}`);
});

test("embeddings have no output cost", () => {
  const cost = calculateCost("text-embedding-3-small", {
    prompt_tokens: 1_000_000,
    completion_tokens: 0,
  });
  assert.equal(cost, 0.02);
});

test("unknown model throws — no silent $0", () => {
  assert.throws(() => calculateCost("gpt-5-imaginary", { prompt_tokens: 1, completion_tokens: 1 }), /Unknown model/);
});
