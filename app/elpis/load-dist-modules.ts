import { Type } from '@nestjs/common';
import { createRequire } from 'module';
import path from 'path';

const requireRuntime = createRequire(__filename);

export function loadDistModules(): Type[] {
  const { sync: globSync } = requireRuntime('glob') as {
    sync: (pattern: string, opts?: { cwd?: string; absolute?: boolean }) => string[];
  };
  const modulesRoot = path.resolve(process.cwd(), 'dist/modules');
  const files = globSync('**/*.module.js', {
    cwd: modulesRoot,
    absolute: true,
  });
  files.sort();

  const loaded: Type[] = [];
  for (const file of files) {
    const exp = requireRuntime(file) as Record<string, unknown>;
    for (const key of Object.keys(exp)) {
      if (key.endsWith('Module') && typeof exp[key] === 'function') {
        loaded.push(exp[key] as Type);
      }
    }
  }
  return loaded;
}