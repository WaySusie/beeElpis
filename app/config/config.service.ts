import { Inject, Injectable } from '@nestjs/common';
import { createRequire } from 'module';
import path from 'path';
import { BOOTSTRAP_OPTIONS, BootstrapOptions } from './bootstrap-options';

const requireConfig = createRequire(__filename);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function deepMerge(
  target: Record<string, unknown>,
  source: Record<string, unknown>,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...target };

  for (const key of Object.keys(source)) {
    const sourceValue = source[key];
    const targetValue = merged[key];

    if (isPlainObject(sourceValue) && isPlainObject(targetValue)) {
      merged[key] = deepMerge(targetValue, sourceValue);
      continue;
    }

    if (sourceValue !== undefined) {
      merged[key] = sourceValue;
    }
  }

  return merged;
}

@Injectable()
export class ConfigService {
  private readonly config: Record<string, any>;
  private readonly bootstrapOptions: BootstrapOptions;

  constructor(@Inject(BOOTSTRAP_OPTIONS) options: BootstrapOptions = {}) {
    this.bootstrapOptions = options ?? {};
    const frameworkDefault = requireConfig(
      path.resolve(__dirname, '..', '..', 'config', 'config.default.js'),
    );
    const businessDir = path.resolve(process.cwd(), 'config');
    const businessDefault = this.loadOptional(
      path.resolve(businessDir, 'config.default.js'),
      ' [exception] default.config file is exception',
    );

    let envConfig = {};
    if (this.isLocal()) {
      envConfig = this.loadOptional(
        path.resolve(businessDir, 'config.local.js'),
        '[exception] no env config file exception',
      );
    } else if (this.isBeta()) {
      envConfig = this.loadOptional(
        path.resolve(businessDir, 'config.beta.js'),
        '[exception] no env config file exception',
      );
    } else if (this.isProduction()) {
      envConfig = this.loadOptional(
        path.resolve(businessDir, 'config.prod.js'),
        '[exception] no env config file exception',
      );
    }

    this.config = deepMerge(
      deepMerge(
        deepMerge({}, frameworkDefault as Record<string, unknown>),
        businessDefault as Record<string, unknown>,
      ),
      envConfig as Record<string, unknown>,
    ) as Record<string, any>;

    if (options?.name !== undefined) {
      this.config.name = options.name;
    }
    if (options?.homePage !== undefined) {
      this.config.homePage = options.homePage;
    }
  }

  get(key: string) {
    return this.config[key];
  }

  getBootstrapOptions(): BootstrapOptions {
    return this.bootstrapOptions;
  }

  getEnv() {
    return process.env._ENV ?? 'local';
  }

  isLocal() {
    return process.env._ENV === 'local';
  }

  isBeta() {
    return process.env._ENV === 'beta';
  }

  isProduction() {
    return process.env._ENV === 'production';
  }

  private loadOptional(filePath: string, missingMessage: string) {
    try {
      return requireConfig(filePath);
    } catch (e) {
      console.log(missingMessage);
      return {};
    }
  }
}