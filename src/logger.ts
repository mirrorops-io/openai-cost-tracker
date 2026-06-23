import { calculateCost } from "./pricing.js";
import type { CallContext, CallLog, CallSink, ChatClient } from "./types.js";

/**
 * Wraps an OpenAI chat client so every call is logged with its real cost.
 * This is the wrapper from the video — the only addition is dependency injection
 * (you pass the client + sink) so it's testable and you can swap Postgres for
 * anything implementing CallSink.
 *
 *   const loggedCall = createLoggedCall(openai, sink);
 *   const res = await loggedCall(
 *     { model: "gpt-4o-mini", messages },
 *     { workflow_id: "wf_email", workflow_name: "email-summary" },
 *   );
 */
export function createLoggedCall(openai: ChatClient, sink: CallSink) {
  return async function loggedCall(
    params: { model: string; messages: unknown[]; [k: string]: unknown },
    context: CallContext,
  ) {
    const start = Date.now();
    const response = await openai.chat.completions.create(params);

    const row: CallLog = {
      workflow_id: context.workflow_id,
      workflow_name: context.workflow_name,
      model: params.model,
      input_tokens: response.usage.prompt_tokens,
      output_tokens: response.usage.completion_tokens,
      cost: calculateCost(params.model, response.usage),
      duration_ms: Date.now() - start,
      timestamp: new Date(),
    };

    // ponytail: log failures must not take down the actual call path. Record errors,
    // don't throw — a dropped log row is cheaper than a dropped customer response.
    await sink.record(row).catch((err) => {
      console.error("[openai-cost-tracker] failed to log call:", err);
    });

    return response;
  };
}
