const glob = require('glob');
const path = require('path');

const { sep } = path;

/**
 * middleware loader
 * @param {object} app Koa 实例 
 * 
 * 加载所有 middleware，可以通过 ‘app.middleware.${目录}.${文件}’ 的方式访问'
 *
 * @example app/middleware
    |
    | --custom - module 
          | -- custom-middleware.js

    => app.middleware.customModule.customMiddleware
 *
 */
module.exports = app => {
  const middlewares = {};
  // 读取 beeElpis/app/middleware/**/**.js
  const elpisMiddlewarePath = path.resolve(__dirname, `..${sep}..${sep}app${sep}middleware`);
  // 提取所有的文件
  const elpisFileList = glob.sync(path.resolve(elpisMiddlewarePath, `.${sep}**${sep}**.js`));

  elpisFileList.forEach(file => {
    handleFile(file);
  });

  // 读取 app/middleware/**/**.js
  const businesMiddlewarePath = path.resolve(app.businessPath, `.${sep}middleware`);
  // 提取所有的文件
  const businesFileList = glob.sync(path.resolve(businesMiddlewarePath, `.${sep}**${sep}**.js`));

  businesFileList.forEach(file => {
    handleFile(file);
  });

  // 遍历所有文件目录，把内容加载到app.middlewares下
  // fileList.forEach(file => {});
  function handleFile (file) {
    // 提取文件名称
    let fileName = path.resolve(file);

    // 截取路径 app/middlewares/custom-module/custom-middleware => custom-module/custom-middleware
    fileName = fileName.substring(
      fileName.lastIndexOf(`middleware${sep}`) + `middleware${sep}`.length,
      fileName.lastIndexOf('.'),
    );

    // 把‘-’统一改为驼峰式， custom-module/middleware.js => customModule.customMiddleware
    fileName = fileName.replace(/[-_ ][a-z]/gi, s => s.substring(1).toUpperCase());

    // 挂在middlewares 到内存app 对象中
    let tempMiddleware = middlewares;
    const fileNameArr = fileName.split(sep);

    for (let i = 0; i < fileNameArr.length; i++) {
      if (i === fileNameArr.length - 1) {
        tempMiddleware[fileNameArr[i]] = require(path.resolve(file))(app);
      } else {
        if (!tempMiddleware[fileNameArr[i]]) {
          tempMiddleware[fileNameArr[i]] = {};
        }
        tempMiddleware = tempMiddleware[fileNameArr[i]];
      }
    }
  }

  // 挂载
  app.middlewares = middlewares;
};
