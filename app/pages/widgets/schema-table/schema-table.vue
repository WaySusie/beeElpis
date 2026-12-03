<template>
  <div class="schema-table">
    <el-table
      v-if="schema && schema.properties"
      v-loading="loading"
      :data="tableData"
      class="table"
    >
      <template v-for="(schemaItem, key) in schema.properties">
        <el-table-column
          v-if="schemaItem.tableOption?.visiable !== false"
          :key="key"
          :prop="key"
          :label="schemaItem.label"
          v-bind="schemaItem.tableOption"
        ></el-table-column>
      </template>
      <el-table-column
        v-if="buttons?.length > 0"
        label="操作"
        fixed="right"
        :width="operationWidth"
      >
        <template #default="scoped">
          <el-button
            link
            v-for="button in buttons"
            :key="button.eventKey"
            v-bind="button"
            @click="operationHandler({ btnConfig: button, rowData: scoped.row })"
          >
            {{ button.label }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-row class="pagination">
      <el-pagination
        :current-page="currentPage"
        :page-size="pageSize"
        :page-sizes="[10, 20, 50, 100, 500]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @current-change="onCurrentPageChange"
        @size-change="onCurrentSizeChange"
      ></el-pagination>
    </el-row>
  </div>
</template>
<script setup>
import { ref, toRefs, computed, watch, nextTick, onMounted } from 'vue';
import $curl from '$elipsCommon/curl.js';

const props = defineProps({
  /**
   * schema 表格配置, 结构如下：
    {
        type: 'object', // 数据类型
        properties: {
        key: {
            ...schema,
            type: 'string', // 字段类型
            label: '', // 字段的中文名
            tableOption:{
            ...elTableColumnConfig, // 标准 el-table-column 配置
            visible: true, // 是否在表格中展示 默认为 true 枚举：true/false
         }, // 字段在表格中的配置
         searchOption:{}, // 字段在搜索栏中的配置
         formOption:{}, // 字段在表单中的配置
        },
            ...
      }
    }
   */
  schema: Object,
  /**
   * 表格数据源 api
   */
  api: String,
  /**
   * api 请求参数，请求 api 时携带
   */
  apiParams: Object,
  /**
   * buttons 操作按钮相关配置，结构如下：
    [{
        label: '', // 按钮名称
        eventKey: '', // 按钮事件唯一标识
        eventOption:{}, // 标准el-button 配置
        ...elButtonConfig, // 标准 el-button 配置
    }]
   */
  buttons: Array,
});

const { schema, api, apiParams, buttons } = toRefs(props);

const emit = defineEmits(['operation']);

const operationWidth = computed(() => {
  return buttons?.value?.length > 0
    ? buttons.value.reduce((pre, cur) => {
        return pre + cur.label.length * 18;
      }, 50)
    : 50;
});

const loading = ref(false);

const tableData = ref([]);
const currentPage = ref(1);
const pageSize = ref(50);
const total = ref(0);

onMounted(() => {
  initData();
});

watch(
  [schema, api, apiParams],
  () => {
    initData();
  },
  { deep: true },
);

const initData = () => {
  currentPage.value = 1;
  pageSize.value = 50;
  nextTick(async () => {
    await loadTableData();
  });
};

let timerId = null;
const loadTableData = () => {
  clearTimeout(timerId);
  timerId = setTimeout(() => {
    fetchTableData();
    timerId = null;
  }, 100);
};

const fetchTableData = async () => {
  if (!api.value) {
    return;
  }

  showLoading();

  // 请求 table 数据
  const res = await $curl({
    method: 'get',
    url: `${api.value}/list`,
    query: {
      page: currentPage.value,
      size: pageSize.value,
      ...apiParams.value,
    },
  });

  hideLoading();

  if (!res || !res.success || !Array.isArray(res.data)) {
    tableData.value = [];
    total.value = 0;
    return;
  }

  tableData.value = buildTableData(res.data);
  total.value = res.metadata.total;
};

/**
 * 对后端返回的数据进行渲染前的预处理
 * @param data 列表数据
 */
const buildTableData = listData => {
  if (!schema.value?.properties) {
    return listData;
  }

  return listData.map(rowData => {
    for (const dKey in rowData) {
      const schemaItem = schema.value.properties[dKey];

      if (schemaItem?.tableOption?.toFixed) {
        // 处理 tofixed 配置
        rowData[dKey] =
          rowData[dKey].toFixed && rowData[dKey].toFixed(schemaItem.tableOption.toFixed);
      }
    }
    return rowData;
  });
};

const showLoading = () => {
  loading.value = true;
};

const hideLoading = () => {
  loading.value = false;
};

const onCurrentPageChange = async page => {
  currentPage.value = page;
  await loadTableData();
};

const onCurrentSizeChange = async size => {
  pageSize.value = size;
  await loadTableData();
};

/**
 *
 * @param param0
 */
const operationHandler = ({ btnConfig, rowData }) => {
  emit('operation', { btnConfig, rowData });
};

defineExpose({
  initData,
  loadTableData,
  showLoading,
  hideLoading,
});
</script>
<style lang="less" scoped>
.schema-table {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: auto;
}
.table {
  flex: 1;
}
.pagination {
  margin: 20px 0 30px;
  text-align: right;
  :deep(.el-pagination) {
    margin-left: auto;
  }
}
</style>
