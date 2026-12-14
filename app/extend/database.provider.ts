import { Injectable } from '@nestjs/common';
import { createRequire } from 'module';
import { ConfigService } from '../config/config.service';

const requireKnex = createRequire(__filename);

@Injectable()
export class DatabaseProvider {
  readonly knex?: (tableName: string) => any;

  constructor(configService: ConfigService) {
    const db = configService.get('db');
    if (!db) {
      return;
    }
    this.knex = requireKnex('knex')(db);
  }
}
