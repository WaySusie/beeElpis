export interface LlmMessage {
  role: string;
  content: string;
}

export interface LlmCompletionOptions {
  [key: string]: unknown;
}

export interface LlmProvider {
  id: string;
  complete(messages: LlmMessage[], options?: LlmCompletionOptions): Promise<string>;
}