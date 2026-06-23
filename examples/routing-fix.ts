// The two-line fix from the video: route by operation instead of hardcoding the model.
// The bug was a model hardcoded to "gpt-4o" for a summarization workflow that should
// have been on "gpt-4o-mini" — ~15x more expensive, ~$600/month wasted.

import OpenAI from "openai";

const openai = new OpenAI();

type Operation = "summarize" | "reason";

export async function run(operation: Operation, messages: OpenAI.ChatCompletionMessageParam[]) {
  const model =
    operation === "summarize"
      ? "gpt-4o-mini" // cheap for summaries
      : "gpt-4o"; //      reasoning where it's actually needed

  return openai.chat.completions.create({ model, messages });
}
