import { Injectable } from '@nestjs/common';
import { configure, getLogger, Logger } from 'log4js';

@Injectable()
export class LoggerProvider {
  readonly logger: Console | Logger;

  constructor() {
    if (process.env._ENV === 'local') {
      this.logger = console;
    } else {
      configure({
        appenders: {
          console: {
            type: 'console',
          },
          dateFile: {
            type: 'dateFile',
            filename: './logs/appllication.log',
            pattern: 'yyyy-MM-dd.log',
          },
        },
        categories: {
          default: {
            appenders: ['console', 'dateFile'],
            level: 'trace',
          },
        },
      });
      this.logger = getLogger();
    }
  }
}
