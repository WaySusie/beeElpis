import { Injectable } from '@nestjs/common';
import { ConfigService } from '../../config/config.service';
import type { GuardrailCheckResult } from './guardrail.interface';
import { loadGuardrailRuleSet } from './internal/load-guardrail-config';

@Injectable()
export class GuardrailService {
  constructor(private readonly configService: ConfigService) {}

  check(input: string): GuardrailCheckResult {
    const text = typeof input === 'string' ? input : '';
    if (!text.trim()) {
      return { safe: true };
    }

    const rules = loadGuardrailRuleSet(this.configService);
    const normalized = text.toLowerCase();

    for (const keyword of rules.blockedKeywords ?? []) {
      const needle = keyword.toLowerCase();
      if (needle && normalized.includes(needle)) {
        return {
          safe: false,
          reason: 'blocked keyword matched',
        };
      }
    }

    for (const pattern of rules.blockedPatterns ?? []) {
      if (!pattern) {
        continue;
      }
      let regexp: RegExp;
      try {
        regexp = new RegExp(pattern, 'i');
      } catch {
        continue;
      }
      if (regexp.test(text)) {
        return {
          safe: false,
          reason: 'blocked pattern matched',
        };
      }
    }

    return { safe: true };
  }
}