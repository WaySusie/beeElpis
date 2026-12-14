import { ValidationError } from 'class-validator';

/**
 * 对齐 api-params-verify + ajv.errorsText 的报错文案（HTTP 200 / code 442）。
 */
export function formatValidationErrors(errors: ValidationError[]): string {
  const messages: string[] = [];

  const walk = (errs: ValidationError[], parentPath = 'data') => {
    for (const err of errs) {
      const field = err.property;
      const path = field ? `${parentPath}.${field}` : parentPath;

      if (err.constraints) {
        for (const key of Object.keys(err.constraints)) {
          if (key === 'isNotEmpty' || key === 'isDefined') {
            messages.push(`data should have required property '${field}'`);
          } else if (key === 'isString') {
            messages.push(`${path} should be string`);
          } else if (key === 'isNumber' || key === 'isInt' || key === 'isFloat') {
            messages.push(`${path} should be number`);
          } else if (key === 'whitelistValidation') {
            messages.push(`${path} should NOT have additional properties`);
          } else {
            messages.push(`${path} ${err.constraints![key]}`);
          }
        }
      }

      if (err.children?.length) {
        walk(err.children, path);
      }
    }
  };

  walk(errors);
  return messages.join(', ');
}