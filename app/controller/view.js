module.exports = app => {
  return class ViewController {
    /**
     * 渲染页面
     * @param {object} ctx 上下文
     *
     */

    async renderPage (ctx) {
      const { query, params } = ctx.request;
      app.logger.info(`[ViewController] query:${JSON.stringify(query)}`);
      app.logger.info(`[ViewController] params:${JSON.stringify(params)}`);
      // const { proj_key: projKey } = ctx.query.proj_key;
      await ctx.render(`dist/entry.${ctx.params.page}`, {
        projKey: query?.proj_key,
        name: app.options?.name,
        env: app.env.getEnv(), // 环境变量
        options: JSON.stringify(app.options),
      });
    }
  };
};
