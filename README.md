# beeElpis

一个企业级全栈应用框架。基于 **Nest + Vite + Vue 3**，通过 DSL 配置驱动后台页面；业务仓（如 beeElpis-demo）在 `app/modules/` 编写 Nest Module 扩展 API。

包名：`@janice_wei/beeelpis`，入口为仓库根目录的 `index.js`（`serverStart` → `dist/main`，`frontendBuild` 仍走 `app/vite/`）。

## Part2 成果（Koa → 全 Nest）

- HTTP 内核为 `NestFactory`，`serverStart()` 签名与 8080 监听不变
- 框架模块在 `app/modules/`（`project`、`view`）；业务模块在业务仓 `app/modules/`，编译到 `dist/modules/**/*.module.js` 后由 `ElpisModule` 扫描挂载
- `AppModule` 仅 `ConfigModule` + `ElpisModule.register()`；静态资源仍在 `NestFactory.create` 之后 `express.static` 兜底
- `elpis-core/`、框架 Koa 业务目录、webpack 与 Koa 依赖已移除；Nest 源码与前端同级位于 `app/`（无顶层 `src/`）
- Part3 规划能力落点：`app/ai/`（本 Part 未实现）

### 顶层目录（beeElpis）

| 路径 | 职责 |
|------|------|
| `app/main.ts` / `app.module.ts` / `elpis.module.ts` | Nest 启动与装配 |
| `app/modules/` | 框架 Project、View |
| `app/common/` | Guard / Filter / Pipe / 静态兜底 |
| `app/config/`、`config/` | Nest 配置服务 + JS 配置合同 |
| `app/pages/`、`app/vite/`、`app/public/`、`app/view/` | 前端多入口与模板 |
| `model/` | DSL 模型索引 |
| `dist/` | `nest build` 产物（`main.js` 供 `index.js` require） |

### 双终端（业务仓 beeElpis-demo）

```bash
# 终端 A：Vite 开发服务，9002 出脚本与 HMR
npm run build:dev

# 终端 B：编译业务 Module + 启动 Nest（8080 页面与 API）
npm run dev
```

`npm run dev` 会 `tsc` 编译 `app/modules/` → `dist/modules/`，`nodemon` 监听 `dist/modules` 热重启。生产前执行 `npm run build:prod` 打出前端产物。

## 安装与依赖

### 克隆后在本仓库安装

从 Git 拉取代码后，在 beeElpis 仓库根目录安装依赖（`node_modules` 不会提交，需本地自行安装）：

```bash
git clone git@github.com:WaySusie/beeElpis.git
cd beeElpis
npm install
```

### 在业务项目中安装

业务项目通过 npm 依赖本包时，在**业务项目根目录**执行：

```bash
npm install @janice_wei/beeelpis
```

若尚未发布到 npm，可在业务项目的 `package.json` 里用 Git 地址等形式声明依赖，再执行 `npm install`。

### 本地联调（npm link）

改 beeElpis 源码时，希望业务项目立刻用到当前目录的版本，可以用 npm link：

1. 在 beeElpis 仓库根目录（需已 `npm install`）：

```bash
cd /path/to/beeElpis
npm install
npm link
```

会在全局注册包名 `@janice_wei/beeelpis`，指向当前目录。

2. 在业务项目根目录：

```bash
cd /path/to/beeElpis-demo
npm install
npm link @janice_wei/beeelpis
```

之后业务项目 `require('@janice_wei/beeelpis')` 会解析到本地 beeElpis 目录；修改 beeElpis 后重启业务进程即可验证（前端构建若带缓存，必要时清缓存或重新构建）。

取消 link，恢复 registry / lockfile 里的正式依赖：

```bash
# 业务项目
cd /path/to/beeElpis-demo
npm unlink @janice_wei/beeelpis
npm install

# beeElpis 仓库（可选，取消全局 link）
cd /path/to/beeElpis
npm unlink
```

注意：link 期间业务项目的 `node_modules/@janice_wei/beeelpis` 是指向本地的符号链接；提交代码时不要误把 link 状态当成已发布版本。

## Vite 版双终端启动

业务仓不写 Vite 配置，也不改 `build.js`。双终端约定见上文 **Part2 成果**；页面由 Nest `ViewController` 读 `.tpl`，脚本仍来自 9002（local）或 `/dist/prod/`（production）。

## 与 webpack 1.0 的差异

| 项目 | webpack 1.0 | Vite |
|------|-------------|------|
| 多入口 | 扫描框架 `app/pages/**/entry.*.js` 与业务 `cwd/app/pages/**/entry.*.js` | 同样扫描两棵入口树，写入 `rollupOptions.input` |
| 模板 | `html-webpack-plugin` 写出 `.tpl`，供服务端渲染 | `elpis-tpl-plugin` 写出同样的 `.tpl`；开发态注入 9002 绝对 URL，生产态注入 `/dist/prod/` 路径 |
| 开发进程 | webpack dev middleware 与页面服务配合出脚本 | 双终端：`build:dev` 在 9002 出脚本和 HMR，`dev` 启动页面服务 |
| `frontendBuild` | `frontendBuild(env)`：`local` 走开发构建，`production` 走生产构建 | 签名和调用方式不变，实现改为 `app/vite/dev.js` 与 `app/vite/prod.js` |

业务页的 `import` 路径保持不变。

## Part1 完成 checklist

- [x] `frontendBuild(env)` 签名不变，demo `build.js` 不用改
- [x] `.tpl` 仍由服务端渲染，开发态脚本地址为 `http://127.0.0.1:9002/...`
- [x] 开发态双终端：9002 提供脚本，页面服务读取模板
- [x] 9002 入口请求返回 200，修改源码后 HMR 生效
- [x] 生产产物输出到 `app/public/dist/prod`，JS 在 `js/`，CSS 在 `css/`，模板路径为 `/dist/prod/`
- [x] dashboard 可完成列表、搜索、详情、新增、编辑和删除
- [x] `app/webpack/` 已删除，未保留 `webpack_bak/`
- [x] 仅 webpack 使用的依赖已从 `package.json` 移除，保留 `vite`、`@vitejs/plugin-vue` 以及仍被引用的 `@babel/runtime`、`less`

## 常用命令

在 beeElpis 仓库根目录：

| 命令 | 说明 |
|------|------|
| `npm install` | 安装依赖 |
| `npm link` | 将 `@janice_wei/beeelpis` 注册到全局，供其他项目 `npm link @janice_wei/beeelpis` |
| `npm run lint` | ESLint 检查（提交前 ghooks 也会跑） |
| `npm test` | 运行 Mocha 测试（`_ENV=local`） |
| `npm run build` | 编译 Nest 内核到 `dist/` |
| `npm run dev` | `_ENV=local` 启动框架自带进程（开发框架本身时用） |
| `npm run build:dev` | Vite 开发服务，监听 9002，输出脚本 / HMR |
| `npm run build:prod` | Vite 生产构建，产物落 `app/public/dist/prod` |

业务项目启动前端时，使用业务仓自己的 `npm run build:dev`、`npm run dev`、`npm run build:prod`。

## 本地配置与忽略项

`.gitignore` 中常见忽略：

- `node_modules` — 依赖目录，用 `npm install` 生成
- `config.local.js` — 本地私有配置，可复制 `config/config.default.js` 思路自行添加
- `app/public/dist` — 前端构建产物
- `dist` — 构建产物

## model 配置

```javascript
{
  mode: 'dashboard', // 模版类型，不同模版类型对应不一样的模版数据结构
  name: '', // 名称
  desc: '', // 描述
  icon: '', // icon
  homePage: '', // 首页(项目配置)
  // 头部菜单
  menu: [{
    key: '', // 菜单唯一描述，
    name: '', // 菜单名称
    menuType: '', // 枚举值：group / module

    // 当 menuType == group 时，可填
    subMenu: [{
      // 可递归 menuItem
    }, ...],

    // 当 menuType == module 时，可填
    moduleType: '', // 枚举值：sider/iframe/custom/schema

    // 当 moduleType == sider 时
    siderConfig: {
      menu: [{
        // 可递归 menuItem(除 moduleType === sider)
      }, ...]
    },

    // 当 moduleType == iframe 时
    iframeConfig: {
      path: '', // iframe 路径
    },

    // 当 moduleType == custom 时
    customConfig: {
      path: '', // 自定义路由路径
    },

    // 当 moduleType == schema 时
    schemaConfig: {
      api: '', // 数据源API（遵循 RESTFUL 规范）
      schema: { // 板块数据结构
        type: 'object',
        properties: {
          key: {
            ...schema, // 标准 schema 配置
            type: '', // 字段类型
            label: '', // 字段的中文名
            // 字段在 table 中的相关配置
            tableOption: {
              ...elTableColumnConfig, // 标准 el-table-column 配置
              toFixed: 0, // 保留小数点后几位
              visible: true, // 默认为 true（false 时，表示不在表格中显示）
            },
            // 字段在 search-bar 中的相关配置
            searchOption: {
              ...eleComponentConfig, // 标准 el-component-column 配置
              comType: '', // 配置组件类型 input/select/.....
              default: '', // 默认值

              // comType === 'select'
              enumList: [], // 下拉框可选项

              // comType === 'dynamicSelect'
              api: ''
            },
            // 字段在不同动态 component 中的相关配置，前缀对应 componentConfig 中的键值
            // 如：componentConfig.createForm，这里对应 createFormOption
            // 字段在 createForm 中相关配置
            createFormOption: {
              ...eleComponentConfig, // 标准 el-component 配置
              comType: '', // 控件类型 input/select/input-number
              visible: true, // 是否展示 (true/false)，默认为 true
              disabled: false, // 是否禁用 (true/false)，默认为 false
              default: '', // 默认值

              // comType === 'select' 时生效
              enumList: [] // 枚举列表
            },
            // 字段在 editForm 表单中的相关配置
            editFormOption: {
              ...eleComponentConfig, // 标准 el-component 配置
              comType: '', // 控件类型 input/select/input-number
              visible: true, // 是否展示 (true/false)，默认为 true
              disabled: false, // 是否禁用 (true/false)，默认为 false
              default: '', // 默认值

              // comType === 'select' 时生效
              enumList: [] // 枚举列表
            },
            detailPanelOption: {
              ...eleComponentConfig // 标准 el-component 配置
            }
          },
          ...
        },
        required: [], // 标记哪些字段是必填项
      },
      // table 相关配置
      tableConfig: {
        headerButtons: [{
          label: '', // 按钮中文名
          eventKey: '', // 按钮事件名
          // 按钮事件具体配置
          eventOption: {
            // 当 eventKey === 'showComponent'
            comName: '' // 组件名称
          },
          ...elButtonConfig // 标准 el-button 配置
        }, ...],
        rowButtons: [{
          label: '', // 按钮中文名
          eventKey: '', // 按钮事件名
          eventOption: {
            // 当 eventKey === 'showComponent'
            comName: '' // 组件名称

            // 当 eventKey === 'remove'
            params: {
              // paramKey = 参数的键值
              // rowValueKey = 参数值, 格式为 schema::tableKey，到 table 中找相应的字段
              paramKey: rowValueKey
            }
          }, // 按钮事件具体配置
          ...elButtonConfig // 标准 el-button 配置
        }, ...]
      },
      // search-bar 相关配置
      searchConfig: {},
      // 动态组件 相关配置
      componentConfig: {
        // create-form 表单相关配置
        createForm: {
          title: '', // 表单标题
          saveButtonText: '', // 保存按钮文案
        },
        // edit-form 表单相关配置
        editForm: {
          mainKey: '', // 表单主键，用于唯一标识要修改的数据对象
          title: '', // 表单标题
          saveButtonText: '', // 保存按钮文案
        },
        // detail-panel 相关配置
        detailPanel: {
          mainKey: '', // 表单主键，用于唯一标识要修改的数据对象
          title: '', // 表单标题
        }
        // ...支持用户动态扩展
      }
    }
  }, ...]
}
```

## 服务端启动

```javascript
const { serverStart } = require('@janice_wei/beeelpis');

// 启动 beeElpis Nest 服务（默认监听 8080）
serverStart({});
```

## 业务 API 扩展（Nest Module）

在业务仓 `app/modules/<name>/` 编写 `@Module` / `@Controller` / `@Service`，`tsc` 输出到 `dist/modules/`。框架 `ElpisModule` 扫描 `process.cwd()/dist/modules/**/*.module.js` 并挂到 `imports`（`FallbackModule` 固定最后）。校验失败仍为 HTTP 200 + `code: 442`；验签 `445`、缺 `proj_key` `446` 等行为与 1.0 一致。

业务仓 `tsconfig` 可引用 `@janice_wei/beeelpis/app/types/express.d.ts`（`Request.projKey` 增强），勿重复维护一份 express 声明。

## 前端构建

```javascript
const { frontendBuild } = require('@janice_wei/beeelpis');

// 编译构建前端工程
// local → Vite 开发服务（9002）；production → 产物落 app/public/dist/prod
frontendBuild(process.env._ENV);
```

## 自定义页面扩展

在 `app/pages/` 目录下写入口 `entry.xxx.js`。

## dashboard / custom-view 自定义页面扩展

在 `app/pages/dashboard/xxxx` 下写页面。

## dashboard / schema-view / components 动态组件扩展

1. 在 `app/pages/dashboard/complex-view/schema-view/components` 下写组件
2. 配置到 `app/pages/dashboard/complex-view/schema-view/components/component-config.js`

注意：`componentConfig` 的 key 必须与组件表注册的 key 完全一致（含单复数），否则渲染时会报 `componentConfig[key].component` undefined。

## schema-form 控件扩展

1. 在 `app/widgets/schema-form/complex-view` 下写控件
2. 配置到 `app/widgets/schema-form/form-item-config.js`

## schema-search-bar 控件扩展

1. 在 `app/widgets/schema-search-bar/complex-view` 下写控件
2. 配置到 `app/widgets/schema-search-bar/search-item-config.js`
