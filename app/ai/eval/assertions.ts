export type EvalAssertionKind = string;

export interface EvalAssertion {
  kind: EvalAssertionKind;
  payload?: unknown;
}

export interface EvalAssertionResult {
  assertion: EvalAssertion;
  passed: boolean;
  detail?: unknown;
}