import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ConfigService } from '../../config/config.service';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly configService: ConfigService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<{
      status: (code: number) => { json: (body: object) => void };
      redirect: (status: number, url: string) => void;
    }>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      if (
        status === HttpStatus.OK
        && typeof body === 'object'
        && body !== null
        && 'success' in body
        && 'code' in body
      ) {
        return response.status(status).json(body);
      }
    }

    const errMessage =
      exception instanceof Error
        ? exception.message
        : typeof exception === 'string'
          ? exception
          : '';

    if (errMessage && errMessage.indexOf('template not found') > -1) {
      const homePage = this.configService.get('homePage') || '/';
      return response.redirect(302, homePage);
    }

    console.error('[-- exception --]:', exception);

    return response.status(HttpStatus.OK).json({
      success: false,
      code: 50000,
      message: '服务器内部错误',
      data: null,
    });
  }
}