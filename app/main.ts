import 'reflect-metadata';
import cookieParser from 'cookie-parser';
import { NestFactory } from '@nestjs/core';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ApiSignGuard } from './common/guards/api-sign.guard';
import { createElpisValidationPipe } from './common/validation/create-elpis-validation-pipe';
import { BootstrapOptions } from './config/bootstrap-options';
import { ConfigService } from './config/config.service';
import { AppModule } from './app.module';
import { ElpisModule } from './elpis.module';

export async function bootstrap(options: BootstrapOptions = {}) {
  const app = await NestFactory.create(AppModule.register(options));
  app.use(cookieParser());
  ElpisModule.configureStatic(app);
  const configService = app.get(ConfigService);
  app.useGlobalFilters(new AllExceptionsFilter(configService));
  app.useGlobalGuards(new ApiSignGuard(configService));
  app.useGlobalPipes(createElpisValidationPipe());
  await app.listen(8080);
  return app;
}