<template>
  <el-row type="flex" align="middle" class="form-item">
    <!-- label -->
    <el-row justify="end" class="item-label">
      <el-row v-if="schema?.option?.required" type="flex" class="required"></el-row>
      {{ schema.label }}
    </el-row>
    <!-- value -->
    <el-row class="item-value">
      <el-select
        v-model="dtoValue"
        v-bind="schema?.option"
        class="component"
        :class="validTips ? 'valid-border' : ''"
        @change="onChange"
      >
        <el-option
          v-for="item in schema?.option?.enumList"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        >
        </el-option>
      </el-select>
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

const name = ref('select');

const dtoValue = ref('');

const validTips = ref('');

const initData = () => {
  validTips.value = null;
  dtoValue.value = model.value ?? schema?.default;
};

const validate = () => {
  validTips.value = null;

  // 检查是否必填
  if (schema?.option?.required && !dtoValue.value) {
    validTips.value = '不能为空';
    return false;
  }

  // ajv 校验 schema
  if (dtoValue.value) {
    let dtoEnumList = [];

    if (schema?.option?.enumList) {
      dtoEnumList = schema.option.enumList.map(item => item.value);
    }

    const validate = ajv.compile({
      schema,
      ...{ enum: dtoEnumList },
    });
    const valid = validate(dtoValue.value);
    if (!valid && validate.errors && validate.errors[0]) {
      const { keyword } = validate.errors[0];

      if (keyword === 'enum') {
        validTips.value = `取值超出枚举范围`;
      } else {
        console.log('validate errors is: ', validate.errors[0]);
        validTips.value = '不符合要求';
      }
      return false;
    }
  }
  return true;
};

const getValue = () => {
  return dtoValue.value !== undefined
    ? {
        [schemaKey]: dtoValue.value,
      }
    : {};
};

const onChange = () => {
  validate();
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
