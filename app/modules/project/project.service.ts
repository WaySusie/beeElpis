import { Injectable } from '@nestjs/common';
import { ModelService } from './model.service';

@Injectable()
export class ProjectService {
  constructor(private readonly modelService: ModelService) {}

  async get(projKey: string) {
    const modelList = this.modelService.load();
    let projConfig;
    modelList.forEach(modelItem => {
      if (modelItem.project[projKey]) {
        projConfig = modelItem.project[projKey];
      }
    });
    return projConfig;
  }

  async getModelList() {
    return this.modelService.load();
  }

  /**
   * 获取同一模型下的项目列表（如果无 projKey，全量获取）
   */
  async getList({ projKey }: { projKey?: string } = {}) {
    const modelList = this.modelService.load();
    if (!projKey) {
      return modelList.reduce((preList, modelItem) => {
        for (const pKey in modelItem.project) {
          preList.push(modelItem.project[pKey]);
        }
        return preList;
      }, []);
    }
    const targetModel = modelList.find(modelItem => modelItem.project?.[projKey]);
    if (!targetModel) return [];
    return Object.values(targetModel.project);
  }
}
