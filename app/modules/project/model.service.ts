import { Injectable } from '@nestjs/common';
import { createRequire } from 'module';
import path from 'path';

const requireModel = createRequire(__filename);

@Injectable()
export class ModelService {
  private modelList?: any[];

  load(): any[] {
    if (!this.modelList) {
      const modelIndex = path.resolve(__dirname, '..', '..', '..', 'model', 'index.js');
      this.modelList = requireModel(modelIndex)();
    }
    return this.modelList ?? [];
  }
}
