# beeElpis

**DSL 配置驱动的企业级全栈框架 npm 包。** 用配置描述后台页面，框架负责服务端装配与前端构建。

- 包名：`@janice_wei/beeElpis`
- 技术栈：Koa 2 + Vue 3 + Element Plus + webpack 5 + AJV 6
- 入口：`index.js`（`main` 字段），`bin` 字段声明为 `beeElpis`

---

## 它解决什么问题

后台管理系统里大量页面是「表格 + 搜索 + 新增/编辑表单 + 详情」的同构组合。beeElpis 把这类页面抽象成一份 `model/` 下的 DSL 配置：

- **声明页面**：`mode` / `menu` / `moduleType` / `schemaConfig` 描述菜单结构与页面内容
- **生成视图**：`schema-view` 按 `schemaConfig` 渲染表格、搜索栏、动态组件
- **装配服务**：Koa loader 按约定扫描业务 `app/` 目录，与框架内置能力合并
- **构建前端**：webpack 多入口扫描框架与业务两棵 `entry.*.js` 树，产出 `.tpl` 与静态资源

业务方只需提供配置和少量扩展代码，不必逐页实现 CRUD。

---

## 包提供的能力

| 能力 | 入口 | 说明 |
|------|------|------|
| 启动 Koa 服务 | `serverStart(options)` | 装配 loader 与中间件，监听 `:2026`，提供页面渲染与 API |
| 构建前端工程 | `frontendBuild(env)` | webpack 多入口打包，产出 `.tpl` 与 `dist/prod` |
| 控制器基类 | `Controller.Base` | `success` / `fail` 统一返回结构 |
| 服务基类 | `Service.Base` | 注入 `app` / `config` / `curl` |
| DSL 配置驱动 | `model/` 目录约定 | 表格 / 搜索 / 表单 / 详情声明式生成 |
| 服务端分层扩展 | `app/` 目录约定 | controller / service / router / router-schema / middleware / extend |
| 前端扩展点 | 4 个配置文件 | 动态组件 / 表单控件 / 搜索控件 / dashboard 路由 |

---

## 安装

```bash
npm install @janice_wei/beeElpis
```

### 本地联调（npm link）

修改框架源码时，让业务仓指向本地包：

```bash
# 框架仓
cd /path/to/beeElpis
npm link

# 业务仓
cd /path/to/beeElpis-demo
npm link @janice_wei/beeElpis
```

**link 的注册端与使用端必须处于同一 Node/npm 环境**，否则业务仓会在自己的全局 `node_modules` 中找不到该包，报 `ENOENT: ... package.json`。

取消 link：

```bash
cd /path/to/beeElpis-demo && npm unlink @janice_wei/beeElpis && npm install
cd /path/to/beeElpis && npm unlink   # 可选
```

---

## API

### `serverStart(options)`

启动 Koa 服务，返回 app 实例。

```javascript
const { serverStart } = require('@janice_wei/beeElpis');

const app = serverStart({
  name: 'beeElpis',
  homePage: '/view/project-list', // 模板找不到时 302 重定向的目标
});
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `options.name` | string | 项目名，注入页面模板 |
| `options.homePage` | string | 页面模板缺失时的重定向地址 |

**装配顺序**：middleware → router-schema → controller → service → config → extend → 全局中间件 → 业务中间件 → router → listen。

**监听地址**：`process.env.PORT || 2026`，`process.env.IP || '127.0.0.1'`。

**页面路由**：`GET /view/:page` 与 `GET /view/:page/*` 渲染 `dist/entry.<page>.tpl`，模板注入 `projKey`、`name`、`env`、`options`。

### `frontendBuild(env)`

构建前端工程，无返回值。

```javascript
const { frontendBuild } = require('@janice_wei/beeElpis');

frontendBuild(process.env._ENV);
```

| `env` | 行为 |
|-------|------|
| `local` | webpack devServer（`:9002`）+ HMR，`.tpl` 落盘、其余资源在内存 |
| `production` | webpack build → `app/public/dist/prod`，并写出 `entry.*.tpl` |
| 其他 | 静默返回，不触发构建 |

构建器同时扫描**框架** `app/pages/**/entry.*.js` 与**业务** `app/pages/**/entry.*.js` 两棵树作为多入口。

### `Controller.Base`

控制器基类工厂：接收 `app`，返回可继承的基类。提供统一返回方法。

```javascript
const { Controller } = require('@janice_wei/beeElpis');

module.exports = app => {
  const BaseController = Controller.Base(app); // 注意：先传 app 得到基类

  return class MyController extends BaseController {
    async list(ctx) {
      // this.app / this.config / this.service 已注入
      this.success(ctx, { list: [] }, { total: 0 });
    }
  };
};
```

| 方法 | 签名 | 返回体 |
|------|------|--------|
| `success` | `success(ctx, data = {}, metadata = {})` | `{ success: true, data, metadata }`，status 200 |
| `fail` | `fail(ctx, message = {}, code)` | `{ success: false, message, code }` |

### `Service.Base`

服务基类工厂：接收 `app`，返回可继承的基类。构造函数注入 `this.app`、`this.config`、`this.curl`（superagent 实例）。

```javascript
const { Service } = require('@janice_wei/beeElpis');

module.exports = app => {
  const BaseService = Service.Base(app); // 注意：先传 app 得到基类

  return class MyService extends BaseService {
    async fetch() {
      return await this.curl.get('https://example.com/api');
    }
  };
};
```

### 关于 `bin` 字段

`package.json` 声明了 `bin: { beeElpis: "index.js" }`，但 `index.js` 目前只导出上述 API，没有实现命令行交互逻辑。请以模块导入方式使用。

---

## 消费方最小结构

业务仓只需以下几处：

```
beeElpis-demo/
├── server.js                  # 调 serverStart
├── build.js                   # 调 frontendBuild
├── package.json               # scripts 用 _ENV 指定环境
├── model/
│   └── <modelKey>/
│       ├── model.js           # 模型基础配置
│       └── project/<projKey>.js
├── app/
│   ├── router/                # 业务路由
│   ├── router-schema/         # AJV 校验 schema
│   ├── controller/
│   ├── service/
│   ├── middleware/
│   ├── extend/
│   ├── pages/                 # 业务前端入口与页面
│   └── public/                # 构建产物
└── config/                    # config.default / local / beta / prod.js
```

```javascript
// server.js
const { serverStart } = require('@janice_wei/beeElpis');
serverStart({ name: 'beeElpis', homePage: '/view/project-list' });

// build.js
const { frontendBuild } = require('@janice_wei/beeElpis');
frontendBuild(process.env._ENV);
```

```json
{
  "scripts": {
    "dev": "_ENV='local' nodemon ./server.js",
    "prod": "_ENV='production' node ./server.js",
    "build:dev": "_ENV='local' node ./build.js",
    "build:prod": "_ENV='production' node ./build.js"
  }
}
```

开发时两个终端分别跑 `build:dev` 与 `dev`：浏览器访问 Koa 的 `:2026/view/<page>`，页面脚本由 webpack devServer 的 `:9002` 提供。

---

## DSL 配置能力

`model/` 的目录结构决定项目与模型的继承关系：`model/<modelKey>/model.js` 是基础配置，`model/<modelKey>/project/<projKey>.js` 继承并覆盖它（数组按 `key` 合并）。加载器会注入 `model.key`、`project[projKey].key` 与 `modelKey`。

```javascript
{
  mode: 'dashboard', // 模板类型
  name: '', // 名称
  desc: '', // 描述
  icon: '', // icon
  homePage: '', // 首页
  menu: [{
    key: '', // 菜单唯一标识
    name: '', // 菜单名称
    menuType: '', // 枚举：group / module

    // menuType === group：可递归 menuItem
    subMenu: [{ /* menuItem */ }],

    // menuType === module
    moduleType: '', // 枚举：sider / iframe / custom / schema

    // moduleType === sider
    siderConfig: { menu: [{ /* 可递归，除 sider */ }] },

    // moduleType === iframe
    iframeConfig: { path: '' },

    // moduleType === custom
    customConfig: { path: '' },

    // moduleType === schema：表格/搜索/表单由 schema 生成
    schemaConfig: {
      api: '', // 数据源 API（RESTful）
      schema: {
        type: 'object',
        properties: {
          key: {
            type: '',  // 字段类型
            label: '', // 字段中文名

            // 表格列配置（透传 el-table-column）
            tableOption: {
              ...elTableColumnConfig,
              toFixed: 0,     // 保留小数位
              visible: true,  // false 时不显示
            },

            // 搜索栏配置
            searchOption: {
              ...elComponentConfig,
              comType: '',    // input / select / dynamicSelect / dateRange
              default: '',
              enumList: [],   // comType === 'select'
              api: '',        // comType === 'dynamicSelect'
            },

            // 对应 componentConfig.createForm
            createFormOption: {
              ...elComponentConfig,
              comType: '',          // input / select / inputNumber
              visible: true,
              disabled: false,
              default: '',
              enumList: [],
            },

            // 对应 componentConfig.editForm
            editFormOption: {
              ...elComponentConfig,
              comType: '',
              visible: true,
              disabled: false,
              default: '',
              enumList: [],
            },

            detailPanelOption: { ...elComponentConfig },
          },
        },
        required: [], // 必填字段名
      },

      tableConfig: {
        headerButtons: [{
          label: '',
          eventKey: 'showComponent',
          eventOption: { comName: '' },
          ...elButtonConfig,
        }],
        rowButtons: [{
          label: '',
          eventKey: '', // showComponent / remove
          eventOption: {
            comName: '', // eventKey === 'showComponent'
            params: { paramKey: 'schema::tableKey' }, // eventKey === 'remove'
          },
          ...elButtonConfig,
        }],
      },

      searchConfig: {},

      componentConfig: {
        createForm:  { title: '', saveButtonText: '' },
        editForm:    { mainKey: '', title: '', saveButtonText: '' },
        detailPanel: { mainKey: '', title: '' },
        // 支持业务动态扩展
      },
    },
  }],
}
```

> `componentConfig` 的 key 必须与业务组件表注册的 key **完全一致**（含大小写与单复数），否则渲染时会因 `componentConfig[key]` 为 `undefined` 报错。

---

## 扩展能力

### 服务端分层扩展

业务仓 `app/` 下按约定建目录，loader 扫描并与框架内置内容合并（业务后加载、覆盖同名）：

| 目录 | 作用 | 导出约定 |
|------|------|----------|
| `app/controller/` | 控制器 | `module.exports = app => class extends Controller.Base(app) {...}` |
| `app/service/` | 服务 | `module.exports = app => class extends Service.Base(app) {...}` |
| `app/router/` | 路由 | `module.exports = (app, router) => { router.get(...) }` |
| `app/router-schema/` | AJV 校验 | `module.exports = { '/api/xxx': { get: {...} } }` |
| `app/middleware/` | 局部中间件 | `module.exports = app => async (ctx, next) => {...}` |
| `app/extend/` | 扩展对象 | `module.exports = app => ({...})` |
| `app/middleware.js` | 全局中间件注册 | `module.exports = app => { app.use(...) }` |
| `config/` | 环境配置 | `config.default.js` / `config.local.js` / `config.beta.js` / `config.prod.js` |

### 前端扩展点

框架通过 webpack alias 注入业务配置，文件不存在时回退空模块：

| 能力 | 业务文件路径 | alias |
|------|--------------|-------|
| schema-view 动态组件 | `app/pages/dashboard/complex-view/schema-view/components/component-config.js` | `$bussinessComponentConfig` |
| schema-form 表单控件 | `app/pages/widgets/schema-form/form-item-config.js` | `$bussinessFormItemConfig` |
| schema-search-bar 搜索控件 | `app/pages/widgets/schema-search-bar/schema-item-config.js` | `$bussinessSearchItemConfig` |
| dashboard 路由 | `app/pages/dashboard/router.js` | `$bussinessDashboardConfigRouterPath` |

配置文件统一导出一个以组件名为 key 的对象：

```javascript
// component-config.js
export default {
  myComponent: { component: myComponent },
};
```

- 动态组件需 `defineExpose({ name, show })`，供表格按钮的 `showComponent` 事件调用
- 控件文件路径相对**业务仓 cwd**，均为 `app/pages/widgets/...`
- 自定义页面：在业务 `app/pages/` 下写 `entry.xxx.js`，构建器自动扫描为入口

---

## 请求约定

前端 `app/pages/common/curl.js` 统一封装请求：

- 所有请求附签名头 `s_t`（时间戳）与 `s_sign`（md5）；签名不合法返回 `445`
- 请求 `/api/proj/*` 时从 `window.projKey` 注入 `proj_key` **请求头**；缺失返回 `446`
- 参数经 AJV 校验，不通过返回 `442`
- 未捕获异常兜底返回 `50000`

返回结构：

```javascript
{ success: true, data, metadata }
{ success: false, message, code }
```

---

## 包内结构

| 路径 | 说明 |
|------|------|
| `index.js` | 对外入口：全部公开 API |
| `elpis-core/` | Koa 内核与 loader（config / controller / service / middleware / router / router-schema / extend） |
| `app/controller/` | 内置控制器（base / project / view） |
| `app/service/` | 内置服务（base / project） |
| `app/router/`、`app/router-schema/` | 内置路由与校验 schema |
| `app/middleware/`、`app/middleware.js` | 内置中间件与全局注册 |
| `app/extend/` | 内置扩展（logger） |
| `app/pages/` | 前端页面与组件（boot、dashboard、widgets、common、store） |
| `app/public/`、`app/view/` | 静态资源、`.tpl` 模板 |
| `app/webpack/` | 构建器 `dev.js` / `prod.js` 与 `config/` |
| `config/` | 框架默认配置 |
| `model/index.js` | model 加载器（继承合并） |
| `test/` | Mocha 回归测试 |
| `docs/` | 架构文档 |

---

## 框架仓开发

```bash
npm install
npm link          # 供业务仓本地联调
npm run lint      # ESLint（pre-commit 执行）
npm test          # Mocha 回归（_ENV=local）
```

提交信息由 `validate-commit-msg` 校验，允许类型见 `package.json` 的 `config.validate-commit-msg.types`（feat / fix / docs / refactor / chore 等）。

`.gitignore` 忽略：`node_modules`、`package-lock.json`、`yarn.lock`、`config.local.js`、`app/public/dist`、`.workbuddy/`。

更完整的架构说明见 `docs/beeElpis-architecture.md`。
