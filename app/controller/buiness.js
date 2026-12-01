module.exports = app => {
  const baseController = require('./base')(app);

  return class BusinessController extends baseController {
    /**
     * 删除
     * @param {*} ctx
     */
    remove (ctx) {
      const { product_id } = ctx.request.body;

      // 获取 projKey
      // 根据 projKey 获取项目列表 做不一样的数据提取

      if (!product_id) {
        return this.fail('缺少参数');
      }
      this.success(ctx, { product_id, projKey: ctx.projKey });
    }

    /**
     * 获取项目列表
     * @param {*} ctx
     */
    getList (ctx) {
      const { page, size } = ctx.request.query;

      this.success(
        ctx,
        [
          {
            product_id: '1',
            product_name: `${ctx.projKey} - 视频号陪跑`,
            price: 899,
            inventory: 99999,
            create_time: '2024-01-01 00:00:00',
          },
          {
            product_id: '2',
            product_name: `${ctx.projKey} - 跨境电商陪跑`,
            price: 699,
            inventory: 1000000,
            create_time: '2025-01-01 00:00:00',
          },
          {
            product_id: '3',
            product_name: `${ctx.projKey} - 抖音电商陪跑`,
            price: 999,
            inventory: 99999,
            create_time: '2023-01-01 00:00:00',
          },
        ],
        { total: 3, page, size },
      );
    }
  };
};
