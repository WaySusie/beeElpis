module.exports = app => {
  const baseController = require('./base')(app);

  return class BusinessController extends baseController {
    /**
     * 获取项目枚举列表
     * @param {*} ctx
     */
    getProjectEnumList (ctx) {
      this.success(ctx, [
        { value: 'all', label: '全部' },
        { value: '视频号陪跑', label: '视频号陪跑' },
        { value: '跨境电商陪跑', label: '跨境电商陪跑' },
        { value: '抖音电商陪跑', label: '抖音电商陪跑' },
      ]);
    }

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
      const { page, size, product_name: productName } = ctx.request.query;

      let productList = [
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
      ];

      if (productName && productName !== 'all') {
        // 根据项目名称获取数据
        productList = productList.filter(item => item.product_name.includes(productName));
      }

      this.success(ctx, productList, { total: 3, page, size });
    }
  };
};
