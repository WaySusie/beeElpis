import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import { createRequire } from 'module';
import path from 'path';
import { promisify } from 'util';
import { ConfigService } from '../../config/config.service';
import { LoggerProvider } from '../../extend/logger.provider';

const requireNunjucks = createRequire(__filename);

type NunjucksEnvironment = {
  render: (
    name: string,
    context: Record<string, unknown>,
    callback: (err: Error | null, result?: string) => void,
  ) => void;
};

@Controller('view')
export class ViewController {
  private static nunjucksEnv?: NunjucksEnvironment;

  constructor(
    private readonly configService: ConfigService,
    private readonly loggerProvider: LoggerProvider,
  ) {}

  @Header('Content-Type', 'text/html; charset=utf-8')
  @Get([':page', ':page/{*path}'])
  async renderPage(
    @Param('page') page: string,
    @Query('proj_key') proj_key?: string,
  ) {
    const logger = this.loggerProvider.logger;
    logger.info(`[ViewController] query:${JSON.stringify({ proj_key })}`);
    logger.info(`[ViewController] params:${JSON.stringify({ page })}`);

    const env = this.getNunjucksEnv();
    const render = promisify(env.render.bind(env)) as (
      name: string,
      context: Record<string, unknown>,
    ) => Promise<string>;

    const templateName = `dist/entry.${page}.tpl`;
    return render(templateName, {
      projKey: proj_key,
      name: this.configService.get('name'),
      env: this.configService.getEnv(),
      options: JSON.stringify(this.configService.getBootstrapOptions()),
    });
  }

  private getNunjucksEnv(): NunjucksEnvironment {
    if (!ViewController.nunjucksEnv) {
      const nunjucks = requireNunjucks('nunjucks');
      ViewController.nunjucksEnv = nunjucks.configure(
        path.resolve(process.cwd(), 'app/public'),
        {
          noCache: true,
          trimBlocks: true,
        },
      );
    }
    return ViewController.nunjucksEnv!;
  }
}