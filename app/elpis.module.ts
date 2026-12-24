import { DynamicModule, INestApplication, Module } from '@nestjs/common';
import { AiModule } from './ai/ai.module';
import { applyStaticAssets } from './common/middleware/static.middleware';
import { loadDistModules } from './elpis/load-dist-modules';
import { FallbackModule } from './fallback/fallback.module';
import { ExtendModule } from './extend/extend.module';
import { ProjectModule } from './modules/project/project.module';
import { ViewModule } from './modules/view/view.module';

@Module({})
export class ElpisModule {
  static register(): DynamicModule {
    return {
      module: ElpisModule,
      imports: [
        ExtendModule,
        AiModule,
        ProjectModule,
        ViewModule,
        ...loadDistModules(),
        FallbackModule,
      ],
    };
  }

  static configureStatic(app: INestApplication) {
    applyStaticAssets(app);
  }
}