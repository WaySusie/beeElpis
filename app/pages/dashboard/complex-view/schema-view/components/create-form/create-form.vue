<template>
  <el-drawer direction="rtl" :destroy-on-close="true" title="创建表单" v-model="isShow" :size="500">
    <template #header>
      <h2 class="title">{{ title }}</h2>
    </template>
    <template #default>
      <schema-form v-loading="loading" ref="schemaFormRef" :schema="components[name]?.schema">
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

const emit = defineEmits(['command', 'cancel']);

const name = ref('createForm');
const loading = ref(false);
const schemaFormRef = ref(null);

const isShow = ref(false);
const title = ref('');
const saveBtnText = ref('');
const show = rewData => {
  const { config } = components.value[name.value];

  title.value = config.title;
  saveBtnText.value = config.saveButtonText;

  isShow.value = true;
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
    data,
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
    title: '创建成功',
    message: '创建成功',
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
