<template>
  <el-drawer direction="rtl" :destroy-on-close="true" title="创建表单" v-model="isShow" :size="500">
    <template #header>
      <h2>{{ title }}</h2>
    </template>
    <template #default>
      <schema-form
        v-loading="loading"
        ref="schemaFormRef"
        :schema="components[name]?.schema"
        :model="dtoModel"
      >
      </schema-form>
    </template>
    <template #footer>
      <el-button type="primary" @click="onSave">{{ saveBtnText }}</el-button>
    </template>
  </el-drawer>
</template>
<script setup>
import { ref, inject } from 'vue';
import $curl from '$elipsCommon/curl';
import { ElNotification } from 'element-plus';
import SchemaForm from '$elipsWidgets/schema-form/schema-form.vue';

// 接受的参数
const { components, api } = inject('schemaViewData');

const emit = defineEmits(['command']);

const name = ref('editForm');
const loading = ref(false);
const schemaFormRef = ref(null);

const isShow = ref(false);
const title = ref('');
const saveBtnText = ref('');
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
  mainKey.value = config.mainKey || 'product_id'; // 表单主键
  mainValue.value = rowData[mainKey.value] || '1'; // 表单主键值
  dtoModel.value = {};

  title.value = config.title;
  saveBtnText.value = config.saveButtonText;

  isShow.value = true;

  fetchFormData();
};

const closeModel = () => {
  isShow.value = false;
};

const onSave = async () => {
  if (loading.value) {
    return;
  }
  // 校验表单
  if (!schemaFormRef.value.validate()) {
    return;
  }

  const data = schemaFormRef.value.getValue();
  loading.value = true;

  const res = await $curl({
    method: 'post',
    url: api.value,
    data: {
      ...data,
      [mainKey.value]: mainValue.value,
    },
  });

  loading.value = false;

  if (!res || !res.success) {
    ElNotification({
      title: '错误',
      message: res?.message || '保存失败',
      type: 'error',
    });
    return;
  }

  ElNotification({
    title: '修改成功',
    message: '修改成功',
    type: 'success',
  });

  loading.value = false;

  closeModel();

  emit('command', {
    event: 'loadTableData',
  });
};

defineExpose({
  name,
  show,
});
</script>
<style lang="less" scoped>
.title {
  font-size: 20px;
}
</style>
