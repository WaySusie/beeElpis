// 引入前端工程化构建方法
const FEBuildDev = require('./app/vite/dev.js');
const FEBuildProd = require('./app/vite/prod.js');

module.exports = {
  /**
   * 前端工程化构建
   * @param {*} env 环境变量 local/prod
   */
  frontendBuild (env) {
    if (env === 'local') {
      FEBuildDev();
    } else if (env === 'production') {
      FEBuildProd();
    }
  },
  /**
   * 启动 elpis
   * @param {*} options  项目配置，透传到 Nest
   */
  serverStart (options = {}) {
    const { bootstrap } = require('./dist/main');
    return bootstrap(options);
  },
};
