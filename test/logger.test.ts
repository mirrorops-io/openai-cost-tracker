import { test } from "node:test";
import assert from "node:assert/strict";
import { createLoggedCall } from "../src/logger.js";
import type { CallLog, CallSink, ChatClient } from "../src/types.js";

function fakeOpenAI(prompt_tokens: number, completion_tokens: number): ChatClient {
  return {
    chat: {
      completions: {
        async create(params) {
          return { id: "chatcmpl-test", model: params.model, usage: { prompt_tokens, completion_tokens } };
        },
      },
    },
  };
}

class ArraySink implements CallSink {
  rows: CallLog[] = [];
  async record(row: CallLog) {
    this.rows.push(row);
  }
}

test("logs one row per call with the right cost, model and tokens", async () => {
  const sink = new ArraySink();
  const loggedCall = createLoggedCall(fakeOpenAI(1_000_000, 1_000_000), sink);

  const res = await loggedCall(
    { model: "gpt-4o", messages: [] },
    { workflow_id: "wf_1", workflow_name: "email-summary" },
  );

  assert.equal(sink.rows.length, 1);
  const row = sink.rows[0];
  assert.equal(row.workflow_name, "email-summary");
  assert.equal(row.model, "gpt-4o");
  assert.equal(row.input_tokens, 1_000_000);
  assert.equal(row.output_tokens, 1_000_000);
  assert.equal(row.cost, 20); // gpt-4o 1M+1M
  assert.equal(typeof row.duration_ms, "number");
  assert.ok(row.timestamp instanceof Date);
  // the wrapper is transparent — caller still gets the response
  assert.equal((res as { id: string }).id, "chatcmpl-test");
});

test("a failing sink does not break the call path", async () => {
  const brokenSink: CallSink = {
    async record() {
      throw new Error("db down");
    },
  };
  const loggedCall = createLoggedCall(fakeOpenAI(10, 10), brokenSink);
  // should resolve, not reject
  const res = await loggedCall(
    { model: "gpt-4o-mini", messages: [] },
    { workflow_id: "wf_2", workflow_name: "resilient" },
  );
  assert.equal((res as { id: string }).id, "chatcmpl-test");
});
