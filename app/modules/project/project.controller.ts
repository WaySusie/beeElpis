import { Controller, Get, Query } from '@nestjs/common';
import { BaseController } from '../../common/base/base.controller';
import { GetListDto } from './dto/get-list.dto';
import { GetProjectDto } from './dto/get-project.dto';
import { ProjectService } from './project.service';

@Controller('api/project')
export class ProjectController extends BaseController {
  constructor(private readonly projectService: ProjectService) {
    super();
  }

  @Get()
  async get(@Query() query: GetProjectDto) {
    const projectConfig = await this.projectService.get(query.proj_key);
    if (!projectConfig) {
      return this.fail('获取项目异常', 50000);
    }
    return this.success(projectConfig);
  }

  @Get('list')
  async getList(@Query() query: GetListDto) {
    const projectList = await this.projectService.getList({ projKey: query.proj_key });
    const list = projectList.map((item: any) => ({
      modelKey: item.modelKey,
      key: item.key,
      name: item.name,
      desc: item.desc,
      homepage: item.homepage || item.homePage,
    }));
    return this.success(list);
  }

  @Get('model_list')
  async getModelList() {
    const modelList = await this.projectService.getModelList();
    const dtoModelList = modelList.reduce((preList: any[], item: any) => {
      const { model, project } = item;
      const { key, name, desc } = model;
      const dtoModel = { key, name, desc };
      const dtoProject = Object.keys(project).reduce((preObj: any, proKey: string) => {
        const { key: pKey, name: pName, desc: pDesc, homepage, homePage } = project[proKey];
        preObj[proKey] = {
          key: pKey,
          name: pName,
          desc: pDesc,
          homepage: homepage || homePage,
        };
        return preObj;
      }, {});
      preList.push({ model: dtoModel, project: dtoProject });
      return preList;
    }, []);
    return this.success(dtoModelList);
  }
}