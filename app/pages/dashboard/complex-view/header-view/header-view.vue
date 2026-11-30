<template>
  <header-container :title="projName">
    <template #menu-container>
      <!-- 根据 menustore.projectList 渲染  -->
      <el-menu
        :default-active="activeKey"
        :ellipsis="false"
        mode="horizontal"
        @select="onMenuSelect"
      >
        <template v-for="item in menuStore.menuList">
          <sub-menu
            :key="item.key"
            v-if="item.subMenu && item.subMenu.length > 0"
            :menu-item="item"
          >
          </sub-menu>
          <el-menu-item v-else :index="item.key">{{ item.name }}</el-menu-item>
        </template>
      </el-menu>
    </template>
    <template #setting-container>
      <!-- 根据 projstore.projectList 渲染 -->
      <el-dropdown @command="handleProjectCommand">
        <span class="project-list">{{ projName }}</span>
        <el-icon v-if="projectStore?.projectList?.length > 1" class="el-icon--right">
          <ArrowDown />
        </el-icon>
        <template v-if="projectStore?.projectList?.length" #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item
              :key="item.key"
              v-for="item in projectStore.projectList"
              @command="item.key"
              :disabled="item.name === projName"
            >
              {{ item.name }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </template>
    <template #main-content>
      <slot name="main-content">
        <router-view></router-view>
      </slot>
    </template>
  </header-container>
</template>
<script setup>
import { ref, watch, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { ArrowDown } from '@element-plus/icons-vue';
import HeaderContainer from '$widgets/header-container/header-container.vue';
import SubMenu from './complex-view/sub-menu/sub-menu.vue';
import { useProjectStore } from '$store/project.js';
import { useMenuStore } from '$store/menu.js';

const route = useRoute();

defineProps({
  projName: {
    type: String,
    default: '项目名称',
  },
});

const emit = defineEmits(['menu-select']);

const projectStore = useProjectStore();
const menuStore = useMenuStore();

const activeKey = ref('');

watch(
  () => route.query.key,
  () => {
    setActiveKey();
  },
);

watch(
  () => menuStore.menuList,
  () => {
    setActiveKey();
  },
);

onMounted(() => {
  setActiveKey();
});

const setActiveKey = () => {
  const menuItem = menuStore.findMenuItem({
    key: 'key',
    value: route.query.key,
  });

  activeKey.value = menuItem?.key || '';
};

const onMenuSelect = menuKey => {
  const menuItem = menuStore.findMenuItem({
    key: 'key',
    value: menuKey,
  });

  emit('menu-select', menuItem);
};

const handleProjectCommand = command => {
  const projectItem = projectStore.projectList.find(item => item.key === command);
  if (!projectItem || !projectItem.homepage) {
    return;
  }

  const { origin, pathname } = window.location;

  window.location.replace(`${origin}${pathname}#${projectItem.homepage}`);

  window.location.reload();
};
</script>
<style lang="less" scoped>
:deep(.el-menu--horizontal.el-menu) {
  border-bottom: 0;
}
.project-list {
  cursor: pointer;
  color: var(--el-color-primary);
  display: flex;
  align-content: center;
  font-size: 16px;
  font-weight: 600;
  line-height: 60px;
  margin-right: 10px;
  outline: none;
}
</style>
