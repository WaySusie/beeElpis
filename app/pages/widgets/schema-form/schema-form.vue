<template>
  <el-row v-if="schema && schema.properties" class="schema-form">
    <!-- <template v-for="(itemSchema, key) in schema.properties" :key="key"> -->
    <component
      v-for="(itemSchema, key) in schema.properties"
      :key="key"
      v-show="itemSchema?.option?.visible !== false"
      ref="formComList"
      :is="FormItemConfig[itemSchema?.option?.comType]?.component"
      :schemaKey="key"
      :schema="itemSchema"
      :model="model ? model[key] : undefined"
    ></component>
    <!-- </template> -->
  </el-row>
</template>
<script setup>
import { ref, toRef, provide } from 'vue';
import FormItemConfig from './form-item-config';

const Ajv = require('ajv');
const ajv = new Ajv();
provide('ajv', ajv);

const props = defineProps({
  schema: Object,
  model: Object,
});

/**
 * 表单数据
 */
const schema = toRef(props, 'schema');

const formComList = ref([]);

// 表单校验
const validate = () => {
  return formComList.value.every(component => {
    if (!component || typeof component.validate !== 'function') {
      return true;
    }
    return component.validate();
  });
};

// 获取表单数据
const getValue = () => {
  return formComList.value.reduce((dtoObj, component) => {
    if (!component || typeof component.getValue !== 'function') {
      return dtoObj;
    }
    return {
      ...dtoObj,
      ...component.getValue(),
    };
  }, {});
};

defineExpose({
  validate,
  getValue,
});
</script>
<style lang="less">
.schema-form {
  .form-item {
    margin-bottom: 20px;
    min-width: 500px;
    .item-label {
      margin-right: 15px;
      min-width: 70px;
      font-size: 14px;
      color: #fff;
      word-break: break-all;
      .required {
        margin-right: 5px;
        top: 2px;
        padding-left: 4px;
        color: #f56c6c;
        font-size: 20px;
      }
    }
    .item-value {
      .component {
        width: 320px;
      }
      .valid-border {
        .el-input__wrapper {
          border: 1px solid #f93f3f;
          border-shadow: 0;
        }

        .el-select__wrapper {
          border: 1px solid #f93f3f;
          border-shadow: 0;
        }
      }
    }
    .item-error {
      color: #f93f3f;
      font-size: 12px;
      margin-top: 5px;
      margin-left: 10px;
      height: 36px;
      line-height: 36px;
      overflow: hidden;
    }
  }
}
</style>
