import { HttpException, HttpStatus, ValidationPipe } from '@nestjs/common';
import { formatValidationErrors } from './format-validation-errors';

/**
 * 全局参数质检：对应 api-params-verify + router-schema。
 * 仅在 Controller 方法挂了 @Query/@Body DTO 时生效；无 DTO 的路由与 1.0 无 schema 一样放行。
 */
export function createElpisValidationPipe() {
  return new ValidationPipe({
    whitelist: true,
    transform: true,
    transformOptions: {
      enableImplicitConversion: true,
    },
    forbidUnknownValues: false,
    validationError: {
      target: false,
      value: false,
    },
    exceptionFactory: errors => {
      const detail = formatValidationErrors(errors);
      return new HttpException(
        {
          success: false,
          code: 442,
          message: `request validate fail: ${detail}`,
        },
        HttpStatus.OK,
      );
    },
  });
}