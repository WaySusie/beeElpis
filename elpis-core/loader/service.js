const glob = require('glob');
const path = require('path');
const { sep } = path;

/**
 * service loader
 * @param {object} app Koa 实例
 * 加载所有 service 'app.service.${目录}.${文件}' 的方式访问
 * @example app/service
 * |
 * | --custom - module
 * | -- custom - service.js
 * => app.service.customModule.customService
 */
module.exports = app => {
  const services = {};

  // 读取 业务/app/service/**/**.js
  const businesServicePath = path.resolve(app.businessPath, `.${sep}service`);
  const businesFileList = glob.sync(path.resolve(businesServicePath, `.${sep}**${sep}**.js`));
  businesFileList.forEach(file => handlerFile(file));

  // 读取 elpis/app/service/**/**.js
  const elpisServicePath = path.resolve(__dirname, `..${sep}..${sep}app${sep}service`);
  const elpisFileList = glob.sync(path.resolve(elpisServicePath, `.${sep}**${sep}**.js`));
  elpisFileList.forEach(file => handlerFile(file));

  // 遍历所有文件目录，把内容加载到 app.service 下
  function handlerFile (file) {
    let fileName = path.resolve(file);
    // 截取路径 app/service/view.js => view - xxx
    fileName = fileName.substring(
      fileName.lastIndexOf(`service${sep}`) + `service${sep}`.length,
      fileName.lastIndexOf('.'),
    );
    // 把 '-' 统一改为驼峰式
    fileName = fileName.replace(/[-_ ]+(\w)/g, (_, c) => (c ? c.toUpperCase() : ''));

    let tempService = services;
    const fileNames = fileName.split(sep);
    for (let i = 0; i < fileNames.length; i++) {
      if (i === fileNames.length - 1) {
        const ServiceModule = require(path.resolve(file))(app);
        tempService[fileNames[i]] = new ServiceModule();
      } else {
        if (!tempService[fileNames[i]]) {
          tempService[fileNames[i]] = {};
        }
        tempService = tempService[fileNames[i]];
      }
    }
  }

  app.service = services;
};
