module.exports = {
  mode: 'dashboard',
  name: '课程系统',
  menu: [
    {
      key: 'video',
      name: '视频管理',
      menuType: 'module',
      moduleType: 'custom',
      customConfig: {
        path: '/video',
      },
    },
    {
      key: 'customer',
      name: '用户管理',
      menuType: 'module',
      moduleType: 'custom',
      customConfig: {
        path: '/customer',
      },
    },
  ],
};
