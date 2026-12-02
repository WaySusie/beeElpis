module.exports = {
  mode: 'dashboard',
  name: '电商系统',
  menu: [
    {
      key: 'product',
      name: '商品管理',
      menuType: 'module',
      moduleType: 'schema',
      schemaConfig: {
        api: '/api/proj/product',
        schema: {
          type: 'object',
          properties: {
            product_id: {
              type: 'string',
              label: '商品ID',
              tableOption: {
                width: 300,
                'show-overflow-tooltip': true,
              },
              editFormOption: {
                comType: 'input',
                disabled: true,
              },
              detailPanelOption: {},
            },
            product_name: {
              type: 'string',
              label: '商品名称',
              tableOption: {
                width: 200,
              },
              searchOption: {
                comType: 'dynamicSelect',
                api: '/api/proj/product_enum/list',
              },
              createFormOption: {
                comType: 'input',
                required: true,
              },
              editFormOption: {
                comType: 'input',
              },
              detailPanelOption: {},
            },
            price: {
              type: 'number',
              label: '商品价格',
              tableOption: {
                width: 200,
              },
              searchOption: {
                comType: 'select',
                enumList: [
                  {
                    label: '全部',
                    value: -1,
                  },
                  {
                    label: '¥899',
                    value: 1,
                  },
                  {
                    label: '¥699',
                    value: 2,
                  },
                  {
                    label: '¥999',
                    value: 3,
                  },
                ],
              },
              createFormOption: {
                comType: 'inputNumber',
                // required: true,
              },
              editFormOption: {
                comType: 'inputNumber',
              },
              detailPanelOption: {},
            },
            inventory: {
              type: 'number',
              label: '库存',
              tableOption: {
                width: 200,
              },
              searchOption: {
                comType: 'input',
              },
              createFormOption: {
                comType: 'select',
                enumList: [
                  {
                    value: 100,
                    label: '100',
                  },
                  {
                    value: 200,
                    label: '200',
                  },
                ],
              },
              editFormOption: {
                comType: 'select',
                enumList: [
                  {
                    value: 100,
                    label: '100',
                  },
                  {
                    value: 200,
                    label: '200',
                  },
                ],
              },
              detailPanelOption: {},
            },
            create_time: {
              type: 'string',
              label: '创建时间',
              tableOption: {
                width: 300,
              },
              searchOption: {
                comType: 'dateRange',
              },
              detailPanelOption: {},
            },
          },
          tableConfig: {
            // 表格配置
            headerButtons: [
              {
                label: '新增',
                eventKey: 'showComponent',
                eventOption: {
                  comName: 'createForm',
                },
                type: 'primary',
                plain: true,
              },
            ],
            rowButtons: [
              {
                label: '查看详情',
                eventKey: 'showComponent',
                eventOption: {
                  comName: 'detailPanel',
                },
                type: 'primary',
                plain: true,
              },
              {
                label: '编辑',
                eventKey: 'showComponent',
                eventOption: {
                  comName: 'editForm',
                },
                type: 'warning',
                plain: true,
              },
              {
                label: '删除',
                eventKey: 'remove',
                type: 'danger',
                eventOption: {
                  params: {
                    product_id: 'schema::product_id',
                  },
                },
              },
            ],
          },
        },
        componentConfig: {
          createForm: {
            title: '新增商品',
            saveButtonText: '新增商品',
          },
          editForm: {
            title: '修改商品',
            saveButtonText: '修改商品',
            mainKey: 'product_id',
          },
          detailPanel: {
            title: '商品详情',
            mainKey: 'product_id',
          },
        },
      },
    },
    {
      key: 'order',
      name: '订单管理',
      menuType: 'module',
      moduleType: 'custom',
      customConfig: {
        path: '/todo',
      },
    },
    {
      key: 'client',
      name: '客户管理',
      menuType: 'module',
      moduleType: 'custom',
      customConfig: {
        path: '/todo',
      },
    },
  ],
};
