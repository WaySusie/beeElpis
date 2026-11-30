module.exports = {
  name: '拼多多',
  desc: '拼多多电商系统',
  homepage: '/todo?proj_key=pdd&key=order',
  menu: [
    {
      key: 'order',
      name: '商品管理（拼多多）',
      menuType: 'module',
      moduleType: 'custom',
      customConfig: {
        path: '/todo',
      },
    },
    {
      key: 'client',
      name: '客户管理（拼多多）',
      moduleType: 'schema',
      schemaConfig: {
        api: '/api/client',
        schemaConfig: {},
      },
    },
    {
      key: 'data',
      name: '数据分析',
      menuType: 'module',
      moduleType: 'sider',
      siderConfig: {
        menu: [
          {
            key: 'analysis',
            name: '电商罗盘',
            menuType: 'module',
            moduleType: 'custom',
            customConfig: {
              path: '/todo',
            },
          },
          {
            key: 'sider-search',
            name: '信息查询',
            moduleType: 'iframe',
            menuType: 'module',
            iframeConfig: {
              path: 'https://www.baidu.com',
            },
          },

          {
            key: 'categories',
            name: '分类数据',
            menuType: 'group',
            moduleType: 'iframe',
            subMenu: [
              {
                key: 'category-1',
                name: '一级分类',
                menuType: 'module',
                moduleType: 'custom',
                customConfig: {
                  path: '/todo',
                },
              },
              {
                key: 'category-2',
                name: '二级分类',
                menuType: 'module',
                moduleType: 'iframe',
                iframeConfig: {
                  path: 'www.baidu.com',
                },
              },
              {
                key: 'tags',
                name: '标签',
                menuType: 'module',
                moduleType: 'schema',
                schemaConfig: {
                  api: '/api/client',
                  schemaConfig: {},
                },
              },
            ],
          },
        ],
      },
    },
    {
      key: 'search',
      name: '信息查询',
      menuType: 'module',
      moduleType: 'custom',
      customConfig: {
        path: '/todo',
      },
    },
  ],
};
