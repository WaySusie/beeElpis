<template>
  <el-drawer direction="rtl" :destroy-on-close="true" v-model="isShow" :size="550">
    <template #title>
      <h3>{{ title }}</h3>
    </template>
    <template #default>
      <el-card v-loading="loading" shadow="always" class="detail-panel">
        <el-row
          v-for="(item, key) in components[name]?.schema?.properties"
          :key="key"
          class="row-item"
        >
          <el-row class="item-label">{{ item.label }}：</el-row>
          <el-row class="item-value">{{ dtoModel[key] }}</el-row>
        </el-row>
      </el-card>
    </template>
    <template #footer>
      <el-button @click="closeModel">关闭</el-button>
    </template>
  </el-drawer>
</template>
<script setup>
import { ref, inject } from 'vue';
import $curl from '$elipsCommon/curl';

// 接受的参数
const { components, api } = inject('schemaViewData');

const name = ref('detailPanel');

const isShow = ref(false);
const loading = ref(false);
const title = ref('');
const mainKey = ref('');
const mainValue = ref();
const dtoModel = ref({});

// 请求表单数据
const fetchFormData = async () => {
  if (loading.value) {
    return;
  }

  loading.value = true;

  const res = await $curl({
    method: 'get',
    url: api.value,
    query: {
      [mainKey.value]: mainValue.value,
    },
  });

  loading.value = false;
  if (!res || !res.success || !res.data) {
    return;
  }

  dtoModel.value = res.data;
};

const show = rowData => {
  const { config } = components.value[name.value];
  mainKey.value = config.mainKey; // 表单主键
  mainValue.value = rowData[mainKey.value]; // 表单主键值
  dtoModel.value = {};

  title.value = config.title;

  isShow.value = true;

  fetchFormData();
};

const closeModel = () => {
  isShow.value = false;
};

defineExpose({
  name,
  show,
});
</script>
<style lang="less" scoped>
.detail-panel {
  border: 1px solid #a6a6a6;
  padding: 30px;
  .row-item {
    height: 40px;
    line-height: 40px;
    font-size: 16px;
    .item-label {
      font-weight: 500;
      width: 90px;
      text-align: right;
      margin-right: 20px;
      display: flex;
      justify-content: right;
    }
    .item-value {
      color: #d2dae4;
    }
  }
}
</style>
