import { ConfigService } from '../../../config/config.service';
import type { GuardrailRuleSet } from '../guardrail.interface';

function normalizeStringList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const items = value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length ? items : undefined;
}

export function loadGuardrailRuleSet(
  configService: ConfigService,
): GuardrailRuleSet {
  const ai = configService.get('ai');
  const guardrail = ai?.guardrail;
  if (!guardrail || typeof guardrail !== 'object') {
    return {};
  }
  const record = guardrail as { rules?: unknown };
  const rules =
    record.rules && typeof record.rules === 'object'
      ? (record.rules as Record<string, unknown>)
      : (record as Record<string, unknown>);

  return {
    blockedKeywords: normalizeStringList(rules.blockedKeywords),
    blockedPatterns: normalizeStringList(rules.blockedPatterns),
  };
}