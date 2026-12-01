module.exports = app => {
  const BaseController = require('./base')(app);
  return class projectController extends BaseController {
    /**
     * 根据 project key 获取获取配置项目
     * @param {*} ctx
     */
    async get (ctx) {
      const { proj_key: proj_key } = ctx.request.query;

      const { project: projectService } = app.service;

      const projectConfig = await projectService.getProject(proj_key);

      if (!projectConfig) {
        return this.fail(ctx, '获取项目异常', 50000);
      }

      this.success(ctx, projectConfig);
    }
    /**
     * 获取所有模型与项目的结构化数据
     * @param {*} ctx
     */
    async getModelList (ctx) {
      const { project: projectService } = app.service;

      const modelList = await projectService.getModelList();

      // 构造返回结构，只返回关键数据
      const dtoModelList = modelList.reduce((preList, item) => {
        const { model, project } = item;

        // 构造 model 关键数据
        const { key, name, desc } = model;
        const dtoModel = { key, name, desc };

        // 构造 project 关键数据
        const dtoProject = Object.keys(project).reduce((preObj, proKey) => {
          const { key, name, desc, homepage } = project[proKey];
          preObj[proKey] = { key, name, desc, homepage };

          return preObj;
        }, {});

        // 整合返回结构
        preList.push({ model: dtoModel, project: dtoProject });

        return preList;
      }, []);

      this.success(ctx, dtoModelList);
    }

    /** *
     * 获取当前 project key 对应的模型的项目列表（如果无 projectKey，全量获取）
     * @param {*} ctx
     */
    async getProjectList (ctx) {
      const { proj_key: proj_key } = ctx.query;

      const { project: projectService } = app.service;

      const projectList = await projectService.getProjectList({ proj_key });

      // 构造返回结构，只返回关键数据
      const doProjectList = projectList.map(item => {
        const { modelKey, key, name, desc, homePage } = item;
        return { modelKey, key, name, desc, homePage };
      });

      this.success(ctx, projectList);

      return doProjectList;
    }
  };
};
