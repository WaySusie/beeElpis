import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { createRequire } from 'module';
import { ConfigService } from '../../config/config.service';

const requireMd5 = createRequire(__filename);
const md5 = requireMd5('md5') as (input: string) => string;

const SIGN_KEY = 'klx05hb3n1c9ujp8uhxbs2ikkiowp212';
const SIGN_TIMEOUT_MS = 600000;

@Injectable()
export class ApiSignGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      path?: string;
      url?: string;
      method: string;
      headers: Record<string, string | string[] | undefined>;
    }>();

    const path = request.path ?? request.url?.split('?')[0] ?? '';
    if (path.indexOf('/api') < 0) {
      return true;
    }

    const whiteList = this.resolveWhiteList();
    if (whiteList.some(item => item === path)) {
      return true;
    }

    const headers = request.headers;
    const sSign = this.headerValue(headers.s_sign);
    const stRaw = this.headerValue(headers.s_t);
    const st = stRaw !== undefined ? Number(stRaw) : NaN;

    const signature = md5(`${SIGN_KEY}_${stRaw}`).toLowerCase();

    if (
      !sSign
      || !stRaw
      || signature !== sSign.toLowerCase()
      || Number.isNaN(st)
      || Date.now() - st > SIGN_TIMEOUT_MS
    ) {
      throw new HttpException(
        {
          success: false,
          message: 'signature not correct or api timeout!!',
          code: 445,
        },
        HttpStatus.OK,
      );
    }

    return true;
  }

  private resolveWhiteList(): string[] {
    const fromNested = this.configService.get('apiSignVerify');
    if (fromNested && Array.isArray(fromNested.whiteList)) {
      return fromNested.whiteList;
    }
    const flat = this.configService.get('apiSignVerify.whiteList');
    return Array.isArray(flat) ? flat : [];
  }

  private headerValue(raw: string | string[] | undefined) {
    if (raw === undefined) {
      return undefined;
    }
    return Array.isArray(raw) ? raw[0] : raw;
  }
}