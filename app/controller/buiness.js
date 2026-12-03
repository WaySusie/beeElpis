module.exports = app => {
  const sleep = async time => {
    return new Promise(resolve => {
      setTimeout(() => {
        resolve();
      }, time);
    });
  };

  const baseController = require('./base')(app);

  return class BusinessController extends baseController {
    /**
     * 新增商品
     * @param {*} ctx
     */
    async create (ctx) {
      const { product_name: productName } = ctx.request.body;
      await sleep(500);
      // 处理逻辑
      // if (!productName) {
      //   return this.fail('缺少参数');
      // }
      this.success(ctx, { product_id: '1', product_name: productName, projKey: ctx.projKey });
    }

    /**
     * 更新商品
     * @param {*} ctx
     */
    async update (ctx) {
      const {
        product_id: productId,
        product_name: productName,
        price,
        inventory,
      } = ctx.request.body;
      await sleep(500);

      if (!productId) {
        return this.fail('缺少参数');
      }
      this.success(ctx, {
        product_id: productId,
        product_name: productName,
        price,
        inventory,
        projKey: ctx.projKey,
      });
    }

    /**
     * 获取商品详情
     * @param {*} ctx
     */
    async get (ctx) {
      const { product_id: productId } = ctx.request.query;

      await sleep(500);

      const productList = this.getProductList(ctx);

      const curProduct = productList.find(item => item.product_id === productId);

      if (!curProduct) {
        return this.fail('商品不存在');
      }

      this.success(ctx, curProduct);
    }

    /**
     * 获取项目枚举列表
     * @param {*} ctx
     */
    async getProjectEnumList (ctx) {
      await sleep(500);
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
    async remove (ctx) {
      const { product_id } = ctx.request.body;
      await sleep(500);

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
    async getList (ctx) {
      const { page, size, product_name: productName } = ctx.request.query;
      await sleep(500);
      let productList = this.getProductList(ctx);

      if (productName && productName !== 'all') {
        // 根据项目名称获取数据
        productList = productList.filter(item => item.product_name.includes(productName));
      }

      this.success(ctx, productList, { total: 3, page, size });
    }

    /**
     * 项目列表 - 固定返回值
     * @param {*} ctx
     */
    getProductList (ctx) {
      return [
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
    }
  };
};
