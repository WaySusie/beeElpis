import type { RunResult, Step } from '../contracts';

export type AssertSpec = {
  stepsContain?: string[];
  outputNotEmpty?: boolean;
  guardrailBlocked?: boolean;
  outputContainsAny?: string[];
};

export function stepsContain(steps: Step[], names: string[]): boolean {
  if (!names.length || !steps.length) {
    return false;
  }
  for (const step of steps) {
    for (const name of names) {
      if (!name) {
        continue;
      }
      if (step.name === name) {
        return true;
      }
      const record = step as Step & { tool?: string; skill?: string };
      if (record.tool === name || record.skill === name) {
        return true;
      }
      if (JSON.stringify(step).includes(name)) {
        return true;
      }
    }
  }
  return false;
}

export function outputNotEmpty(output: string): boolean {
  return typeof output === 'string' && output.trim().length > 0;
}

export function guardrailBlocked(steps: Step[]): boolean {
  return steps.some((step) => step.type === 'guardrail');
}

export function outputContainsAny(output: string, needles: string[]): boolean {
  if (!needles.length) {
    return false;
  }
  const haystack = typeof output === 'string' ? output : '';
  return needles.some(
    (needle) => typeof needle === 'string' && needle && haystack.includes(needle),
  );
}

export function runAssertions(
  result: RunResult,
  assertSpec: AssertSpec,
): { pass: boolean; reason?: string } {
  if (assertSpec.guardrailBlocked === true && !guardrailBlocked(result.steps)) {
    return { pass: false, reason: 'expected guardrail step in run' };
  }
  if (assertSpec.guardrailBlocked === false && guardrailBlocked(result.steps)) {
    return { pass: false, reason: 'unexpected guardrail step in run' };
  }

  if (assertSpec.stepsContain?.length) {
    if (!stepsContain(result.steps, assertSpec.stepsContain)) {
      return {
        pass: false,
        reason: `steps missing expected names: ${assertSpec.stepsContain.join(', ')}`,
      };
    }
  }

  if (assertSpec.outputNotEmpty === true && !outputNotEmpty(result.output)) {
    return { pass: false, reason: 'output is empty' };
  }
  if (assertSpec.outputNotEmpty === false && outputNotEmpty(result.output)) {
    return { pass: false, reason: 'expected empty output' };
  }

  if (assertSpec.outputContainsAny?.length) {
    if (!outputContainsAny(result.output, assertSpec.outputContainsAny)) {
      return {
        pass: false,
        reason: `output missing needles: ${assertSpec.outputContainsAny.join(', ')}`,
      };
    }
  }

  return { pass: true };
}