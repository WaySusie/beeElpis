<template>
  <sider-container>
    <template #menu-content>
      <el-menu :default-active="activeKey" :ellipsis="false" @select="onMenuSelect">
        <template v-for="item in menuList">
          <!-- group  -->
          <sub-menu
            :key="item.key"
            v-if="item.subMenu && item.subMenu.length > 0"
            :menu-item="item"
          ></sub-menu>
          <el-menu-item :key="item.path" v-else :index="item.key">{{ item.name }}</el-menu-item>

          <!-- module -->
        </template>
      </el-menu>
    </template>
    <template #main-content>
      <router-view></router-view>
    </template>
  </sider-container>
</template>
<script setup>
import { ref, watch, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useMenuStore } from '$elipsStore/menu.js';
import SiderContainer from '$elipsWidgets/sider-container/sider-container.vue';
import SubMenu from './complex-view/sub-menu/sub-menu.vue';

const router = useRouter();
const route = useRoute();
const menuStore = useMenuStore();

const activeKey = ref('');
const setActiveKey = () => {
  let siderMenuItem = menuStore.findMenuItem({
    key: 'key',
    value: route.query.sider_key,
  });

  // 如果首次加载sider-view，用户未选中左侧菜单，则默认选中第一个菜单
  if (!siderMenuItem) {
    const hMenuItem = menuStore.findMenuItem({
      key: 'key',
      value: route.query.key,
    });

    if (hMenuItem && hMenuItem.siderConfig && hMenuItem.siderConfig.menu) {
      const siderMenuList = hMenuItem.siderConfig.menu;

      siderMenuItem = menuStore.findFirstMenuItem(siderMenuList);

      if (siderMenuItem) {
        hanleMenuSelect(siderMenuItem.key);
      }
    }
  }

  activeKey.value = siderMenuItem?.key;
};

const menuList = ref([]);
const setMenuList = () => {
  const menuItem = menuStore.findMenuItem({
    key: 'key',
    value: route.query.key,
  });

  if (menuItem && menuItem.siderConfig && menuItem.siderConfig.menu) {
    menuList.value = menuItem.siderConfig.menu;
  }
};

watch(
  () => route.query.key,
  () => {
    setMenuList();
    setActiveKey();
  },
);

watch(
  () => menuStore.menuList,
  () => {
    setMenuList();
    setActiveKey();
  },
  { deep: true },
);

watch(() => {
  setMenuList();
  setActiveKey();
});

onMounted(() => {
  setMenuList();
  setActiveKey();
});

function hanleMenuSelect(menuKey) {
  const menuItem = menuStore.findMenuItem({
    key: 'key',
    value: menuKey,
  });

  if (!menuItem) {
    return;
  }

  const { moduleType, key, customConfig } = menuItem;

  // 如果是当前页面，不处理
  if (key === route.query.sider_key) {
    return;
  }

  const pathMap = {
    iframe: '/iframe',
    schema: '/schema',
    custom: customConfig?.path,
  };

  router.push({
    path: `/view/dashboard/sider${pathMap[moduleType]}`,
    query: {
      key: route.query.key,
      sider_key: key,
      proj_key: route.query.proj_key,
    },
  });
}

const onMenuSelect = menuKey => {
  hanleMenuSelect(menuKey);
};
</script>
<style lang="less" scoped></style>
