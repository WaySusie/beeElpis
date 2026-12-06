<template>
  <el-card class="table-panel">
    <!-- operation-panel -->
    <el-row v-if="tableConfig?.headerButtons?.length > 0" justify="end" class="operation-panel">
      <el-button
        v-for="item in tableConfig.headerButtons"
        :key="item.eventKey"
        v-bind="item"
        @click="operationHandler({ btnConfig: item })"
        >{{ item.label }}</el-button
      >
    </el-row>

    <!-- schema-table(组件 widget) -->
    <schema-table
      ref="schemaTableRef"
      :api="api"
      :schema="tableSchema"
      :buttons="tableConfig?.rowButtons ?? []"
      @operation="operationHandler"
      :api-params="apiParams"
    ></schema-table>
  </el-card>
</template>
<script setup>
import { ref, inject } from 'vue';
import { ElMessageBox, ElNotification } from 'element-plus';
import $curl from '$elipsCommon/curl.js';
import SchemaTable from '$elipsWidgets/schema-table/schema-table.vue';
// import SearchPanel from '$elipsWidgets/search-panel/search-panel.vue';

const emit = defineEmits(['operate']);

const { api, tableSchema, tableConfig, apiParams } = inject('schemaViewData');

const schemaTableRef = ref(null);

const EventHandlerMap = {
  remove: removeData,
};

const operationHandler = async ({ btnConfig, rowData }) => {
  const { eventKey } = btnConfig;

  if (EventHandlerMap[eventKey]) {
    EventHandlerMap[eventKey]({ btnConfig, rowData });
  } else {
    emit('operate', { btnConfig, rowData });
  }
};

async function removeData({ btnConfig, rowData }) {
  if (!btnConfig?.eventOption?.params) {
    return;
  }

  const { params } = btnConfig?.eventOption;

  const removeKey = Object.keys(params)[0];

  let removeValue;
  const removeValueList = params[removeKey].split('::');

  if (removeValueList[0] === 'schema' && removeValueList[1]) {
    removeValue = rowData[removeValueList[1]];
  }

  ElMessageBox.confirm(`确定删除${removeKey}为：${removeValue}的数据吗？`, 'Warning', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    schemaTableRef.value.showLoading();
    const res = await $curl({
      method: 'delete',
      url: api.value,
      data: {
        [removeKey]: removeValue,
      },
      errorMessages: '删除失败',
    });

    schemaTableRef.value.hideLoading();

    if (!res || !res.success || !res.data) {
      return;
    }

    ElNotification({
      title: '成功',
      message: '删除成功',
      type: 'success',
    });

    await initTableData();
  });
}

const initTableData = async () => {
  await schemaTableRef.value.loadTableData();
};

const loadTableData = async () => {
  await schemaTableRef.value.loadTableData();
};

defineExpose({
  loadTableData,
});
</script>
<style lang="less" scoped>
.table-panel {
  flex: 1;
  margin: 10px;

  .operation-panel {
    margin-bottom: 10px;
  }
}
:deep(.el-card__body) {
  height: 100%;
  display: flex;
  flex-direction: column;
}
</style>
