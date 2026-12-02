<template>
  <el-container class="sider-container">
    <el-aside width="200px" class="sider-container__aside">
      <slot name="menu-content"> </slot>
    </el-aside>
    <el-main class="sider-container__main">
      <slot name="main-content"> </slot>
    </el-main>
  </el-container>
</template>
<script setup></script>
<style lang="less" scoped>
.sider-container {
  height: 100%;
  .sider-container__aside {
    border-right: 1px solid #e8e8e8;
  }
  .sider-container__main {
    border-right: 0;
  }
}
</style>
