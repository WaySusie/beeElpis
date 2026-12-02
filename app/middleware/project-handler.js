/**
 * projectHandler 处理项目相关内容
 * @param {*} app
 */
module.exports = app => {
  return async (ctx, next) => {
    // 只对业务 API 进行 projKey 处理
    if (ctx.path.indexOf('/api/proj/') < 0) {
      return await next();
    }

    // 获取 projKey
    const { proj_key: projKey } = ctx.request.headers;

    if (!projKey) {
      ctx.status = 200;
      ctx.body = {
        success: false,
        message: 'projKey not found',
        code: 446,
      };

      return;
    }

    ctx.projKey = projKey;

    await next();
  };
};
