<template>
  <el-container class="header-container">
    <el-header class="header">
      <!-- 左上方 title -->
      <el-row type="flex" align="middle" class="header-row">
        <el-row align="middle" type="flex" class="title-panel">
          <img src="./asserts/logo-icon.png" class="logo" />
          <el-row class="text">{{ title }}</el-row>
        </el-row>
        <!-- 插槽 - 菜单区域 -->
        <slot name="menu-container"></slot>
        <!-- 插槽 - 右上方区域 -->
        <el-row type="flex" align="middle" justify="end" class="setting-panel">
          <slot name="setting-container"></slot>
          <img src="./asserts/avatar.png" class="avatar" />
          <el-dropdown trigger="click">
            <span class="user-name">
              {{ userName }}
              <i class="el-icon-arrow-down el-icon-right"> </i>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </el-row>
      </el-row>
    </el-header>
    <el-main class="main-container">
      <!-- 插槽 - 核心内容填充区 -->
      <slot name="main-content"></slot>
    </el-main>
  </el-container>
</template>
<script setup>
import { ref } from 'vue';
import md5 from 'md5';

defineProps({
  title: {
    type: String,
    default: '标题',
  },
});

const userName = ref('张三');

const logout = async () => {
  const st = Date.now();
  const request = fetch('/api/auth/logout', {
    method: 'GET',
    credentials: 'include',
    headers: {
      s_t: String(st),
      s_sign: md5(`klx05hb3n1c9ujp8uhxbs2ikkiowp212_${st}`),
    },
    redirect: 'manual',
  }).catch(() => {});

  await Promise.race([
    request,
    new Promise(resolve => setTimeout(resolve, 800)),
  ]);

  localStorage.removeItem('nickname');
  window.location.assign('/view/auth/login');
};
</script>
<style lang="less" scoped>
.header-container {
  height: 100%;
  min-width: 1000px;
  overflow: hidden;
  .header {
    max-height: 120px;
    background-color: var(--el-bg-color, #141414);
    border-bottom: 1px solid #e8e8e8;
    .header-row {
      height: 60px;
      padding: 0 20px;
      flex-wrap: nowrap;
      .title-panel {
        width: 180px;
        min-width: 180px;
        flex-shrink: 0;
        .logo {
          margin-right: 10px;
          width: 25px;
          height: 25px;
          border-radius: 50%;
        }
        .text {
          font-size: 15px;
          font-weight: 500;
        }
      }
    }

    .setting-panel {
      margin-left: auto;
      flex-shrink: 0;
      flex-wrap: nowrap;
      max-width: none;
      .avatar {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        margin-right: 12px;
      }
      .user-name {
        font-size: 16px;
        font-weight: 500;
        cursor: pointer;
        height: 60px;
        line-height: 60px;
        outline: none;
        //   color: #333;
      }
    }
  }
  .main-container {
  }
}
:deep(.el-header) {
  padding: 0;
}
:deep(.header-row > .el-menu--horizontal) {
  flex: 1;
  min-width: 0;
  border-bottom: none;
}
</style>
