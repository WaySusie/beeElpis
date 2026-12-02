<template>
  <el-row type="flex" align="middle" class="form-item">
    <!-- label -->
    <el-row justify="end" class="item-label">
      <el-row v-if="schema?.option?.required" type="flex" class="required"></el-row>
      {{ schema.label }}
    </el-row>
    <!-- value -->
    <el-row class="item-value">
      <el-input-number
        v-bind="schema?.option"
        v-model="dtoValue"
        :controls="false"
        :placeholder="placeholder"
        class="component"
        :class="validTips ? 'valid-border' : ''"
        @focus="onFocus"
        @blur="onBlur"
      ></el-input-number>
    </el-row>
    <!-- 错误信息 -->
    <el-row v-if="validTips" class="item-error">{{ validTips }}</el-row>
  </el-row>
</template>
<script setup>
import { ref, toRef, watch, inject, onMounted } from 'vue';

const ajv = inject('ajv');

const props = defineProps({
  schema: Object,
  schemaKey: String,
  model: Object,
});

const { schema, schemaKey } = props;
const model = toRef(props, 'model');
const name = ref('inputNumber');

const dtoValue = ref();
const placeholder = ref('');
const validTips = ref('');

const initData = () => {
  validTips.value = null;
  dtoValue.value = model.value ?? schema?.default;

  const { minimum, maximum } = schema;

  const ruleList = [];

  if (minimum !== undefined) {
    ruleList.push(`最小值: ${minimum}`);
  }

  if (maximum !== undefined) {
    ruleList.push(`最大值: ${maximum}`);
  }

  placeholder.value = ruleList.join('|');
};

const validate = () => {
  validTips.value = null;

  const { type } = schema;

  // 检查是否必填
  if (schema?.option?.required && !dtoValue.value) {
    validTips.value = '不能为空';
    return false;
  }

  // ajv 校验 schema
  if (dtoValue.value) {
    const validate = ajv.compile(schema);
    const valid = validate(dtoValue.value);
    if (!valid && validate.errors && validate.errors[0]) {
      const { keyword, params } = validate.errors[0];

      if (keyword === 'type') {
        validTips.value = `类型必须为 ${type}`;
      } else if (keyword === 'minmum') {
        validTips.value = `最小值应为: ${params.limit}`;
      } else if (keyword === 'maxmum') {
        validTips.value = `最大值应为: ${params.limit}`;
      } else {
        console.log('validate errors is: ', validate.errors[0]);
        validTips.value = '不符合要求';
      }
      return false;
    }
  }
  return true;
};

const onFocus = () => {
  validTips.value = null;
};

const onBlur = () => {
  validate();
};

const getValue = () => {
  return dtoValue.value !== undefined
    ? {
        [schemaKey]: dtoValue.value,
      }
    : {};
};

onMounted(() => {
  initData();
});

watch(
  [model, schema],
  () => {
    initData();
  },
  { deep: true },
);

defineExpose({
  validate,
  getValue,
  name,
});
</script>
<style lang="less" scoped>
:deep(.el-input-number .el-input__inner) {
  text-align: left;
}
</style>
