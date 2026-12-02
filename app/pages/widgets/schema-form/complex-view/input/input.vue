<template>
  <el-row type="flex" align="middle" class="form-item">
    <!-- label -->
    <el-row justify="end" class="item-label">
      <el-row v-if="schema?.option?.required" type="flex" class="required">*</el-row>
      {{ schema.label }}
    </el-row>
    <!-- value -->
    <el-row class="item-value">
      <el-input
        v-bind="schema?.option"
        v-model="dtoValue"
        :placeholder="placeholder"
        class="component"
        :class="validTips ? 'valid-border' : ''"
        @focus="onFocus"
        @blur="onBlur"
      ></el-input>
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

const name = ref('input');

const dtoValue = ref('');
const placeholder = ref('');
const validTips = ref('');

const initData = () => {
  validTips.value = null;
  dtoValue.value = model.value ?? schema?.default;

  const { minLength, maxLength, pattern } = schema;

  const ruleList = [];

  if (schema.option?.placeholder) {
    ruleList.push(schema.option.placeholder);
  }

  if (minLength) {
    ruleList.push(`最小长度: ${minLength}个字符`);
  }

  if (maxLength) {
    ruleList.push(`最大长度: ${maxLength}个字符`);
  }

  if (pattern) {
    ruleList.push(`格式: ${pattern}`);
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
      } else if (keyword === 'maxLength') {
        validTips.value = `长度不能超过 ${params.limit} 个字符`;
      } else if (keyword === 'minLength') {
        validTips.value = `长度不能少于 ${params.limit} 个字符`;
      } else if (keyword === 'pattern') {
        validTips.value = `格式不正确${params.pattern}`;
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
<style lang="less" scoped></style>
