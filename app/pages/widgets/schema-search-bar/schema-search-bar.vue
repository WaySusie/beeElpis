<template>
  <el-form v-if="schema && schema.properties" :inline="true" class="schema-search-bar">
    <!-- 动态组件 -->
    <el-form-item
      v-for="(schemaItem, key) in schema.properties"
      :key="key"
      :label="schemaItem.label"
    >
      <!-- 展示子组件 -->
      <component
        :ref="handleSearchComList"
        :is="SearchItemConfig[schemaItem.searchOption.comType].component"
        :schemaKey="key"
        :schema="schemaItem"
        @loaded="handleChildLoaded"
      />
    </el-form-item>

    <!-- 操作区域 -->
    <el-form-item>
      <el-button type="primary" plain class="search-btn" @click="search">搜索</el-button>
      <el-button type="primary" plain class="reset-btn" @click="reset">重置</el-button>
    </el-form-item>
  </el-form>
</template>
<script setup>
import { ref, toRefs } from 'vue';
import SearchItemConfig from './schema-item-config';

const props = defineProps({
  /**
  * schema 结构如下：
    schema: {//板块数据结构
                type: 'object', // 数据类型
                properties: {
                    key: {
                        ...schema,
                        type: 'string', // 字段类型
                        label: '', // 字段的中文名
                        tableOption:{
                            ...elTableColumnConfig, // 标准 el-table-column 配置
                            toFixed: 0,
                            visiable: true, // 是否在表格中展示 默认为 true 枚举：true/false

                        }, // 字段在表格中的配置
                        searchOption:{// 字段在搜索栏中的配置
                            ...elComponentConfig, // 标准 el-component-column 配置
                            comType: '', // 配置控件类型，枚举值：input/select/checkbox/radio/datePicker/dateTimePicker/timePicker/switch/cascader/treeSelect
                            defaultValue: '', // 默认值

                        },
                        formOption:{}, // 字段在表单中的配置
                    },
                    ...
                }
            },
    */
  schema: Object,
});

const { schema } = toRefs(props);

const emit = defineEmits(['load', 'search', 'reset']);

const searchComList = ref([]);
const handleSearchComList = el => {
  searchComList.value.push(el);
};

const getValue = () => {
  let dtoObj = {};

  searchComList.value.forEach(component => {
    dtoObj = {
      ...dtoObj,
      ...component.getValue(),
    };
  });

  return dtoObj;
};

let childComLoadedCount = 0;
const handleChildLoaded = () => {
  childComLoadedCount++;
  if (childComLoadedCount === Object.keys(schema?.value?.properties).length) {
    emit('load', getValue());
  }
};

const search = () => {
  emit('search', getValue());
};

const reset = () => {
  searchComList.value.forEach(component => component.reset());
  emit('reset');
};

defineExpose({
  search,
  reset,
  getValue,
});
</script>
<style lang="less" scoped>
.schema-search-bar {
  min-width: 500px;
  .search-btn {
    width: 100px;
  }

  .reset-btn {
    width: 100px;
  }
}
</style>
