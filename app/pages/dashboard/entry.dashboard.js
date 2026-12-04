import boot from '$elipsPages/boot.js';
import dashboardList from '$elipsPages/dashboard/dashboard.vue';
import bussinessDashboardConfigRouter from '$bussinessDashboardConfigRouterPath';

const routes = [];

// 头部菜单路由
routes.push({
  path: '/view/dashboard/iframe',
  component: () => import('./complex-view/iframe-view/iframe-view.vue'),
});

routes.push({
  path: '/view/dashboard/schema',
  component: () => import('./complex-view/schema-view/schema-view.vue'),
});

const siderRoutes = [
  {
    path: 'iframe',
    component: () => import('./complex-view/iframe-view/iframe-view.vue'),
  },
  {
    path: 'schema',
    component: () => import('./complex-view/schema-view/schema-view.vue'),
  },
];

// 侧边栏菜单路由
routes.push({
  path: '/view/dashboard/sider',
  component: () => import('./complex-view/sider-view/sider-view.vue'),
  children: siderRoutes,
});

// 业务拓展路由
if (typeof bussinessDashboardConfigRouter === 'function') {
  bussinessDashboardConfigRouter({ routes, siderRoutes });
}

// 侧边栏兜底策略
routes.push({
  path: '/view/dashboard/sider:chapters+',
  component: () => import('./complex-view/sider-view/sider-view.vue'),
});

boot(dashboardList, { routes });
