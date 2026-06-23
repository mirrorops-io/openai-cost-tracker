// Shared types. Single source of truth for the call-log row shape.

export interface CallContext {
  workflow_id: string;
  workflow_name: string;
}

export interface CallLog {
  workflow_id: string;
  workflow_name: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cost: number;
  duration_ms: number;
  timestamp: Date;
}

/** Anything that can persist a call log. PostgresSink is the production one; tests use an array. */
export interface CallSink {
  record(row: CallLog): Promise<void>;
}

/** The slice of the OpenAI SDK we actually touch — lets tests pass a fake. */
export interface ChatClient {
  chat: {
    completions: {
      create(params: { model: string; messages: unknown[]; [k: string]: unknown }): Promise<{
        usage: { prompt_tokens: number; completion_tokens: number };
        [k: string]: unknown;
      }>;
    };
  };
}
