<template>
  <el-card class="search-panel">
    <schema-search-bar :schema="searchSchema" @load="onLoad" @search="onSearch" @reset="onReset">
    </schema-search-bar>
  </el-card>
</template>
<script setup>
import { inject } from 'vue';
import SchemaSearchBar from '$elipsWidgets/schema-search-bar/schema-search-bar.vue';
const { searchSchema } = inject('schemaViewData');

const emit = defineEmits(['search']);

const onLoad = searchVaObj => {
  emit('search', searchVaObj);
};

const onSearch = searchVaObj => {
  emit('search', searchVaObj);
};

const onReset = () => {
  emit('search', {});
};
</script>
<style lang="less" scoped>
.search-panel {
  margin: 10px 10px 0 10px;
  padding-bottom: 20px;
}
</style>
