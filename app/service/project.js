module.exports = app => {
  const BaseService = require('./base')(app);

  const modelList = require('../../model/index')(app);

  return class ProjectService extends BaseService {
    /**
     * 获取所有项目与数据模型结构
     */
    async getProject (projKey) {
      let projConfig;
      modelList.forEach(modelItem => {
        if (modelItem.project[projKey]) {
          projConfig = modelItem.project[projKey];
        }
      });
      return projConfig;
    }
    /**
     * 获取所有项目与数据模型结构
     */
    async getModelList () {
      return modelList;
    }

    /**
     * 获取同一模型下的项目列表（如果无 projKey，全量获取）
     */
    async getProjectList ({ proj_key: projKey }) {
      if (!projKey) {
        // 如果有传 projKey 则只取当前同模型下的项目，不传的情况下则取全量
        return modelList.reduce((preList, modelItem) => {
          for (const pKey in modelItem.project) {
            preList.push(modelItem.project[pKey]);
          }
          return preList;
        }, []);
      }
      // projKey 是项目 key，先反查它属于哪个 model，再取该 model 下全部项目
      const targetModel = modelList.find(modelItem => modelItem.project?.[projKey]);
      if (!targetModel) return [];
      return Object.values(targetModel.project);
    }
  };
};
