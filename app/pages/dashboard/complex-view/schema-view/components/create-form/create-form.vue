<template>
  <el-drawer
    direction="rtl"
    :destroy-on-close="true"
    title="创建表单"
    v-model="isShow"
    size="500"
  ></el-drawer>
</template>
<script setup>
import { ref } from 'vue';

// 接受的参数
// const { components } = inject('schemaViewData');

const name = ref('createForm');

const isShow = ref(false);
const show = rewData => {
  isShow.value = true;
  console.log('show', rewData);
};

defineExpose({
  name,
  show,
});
</script>
<style lang="less" scoped></style>
