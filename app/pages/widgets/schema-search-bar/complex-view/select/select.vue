<template>
  <el-select v-model="dtoValue" v-bind="schema.option" class="select">
    <el-option
      v-for="item in schema.searchOption?.enumList"
      :key="item.value"
      :label="item.label"
      :value="item.value"
    ></el-option>
  </el-select>
</template>
<script setup>
import { ref, onMounted } from 'vue';

const { schemaKey, schema } = defineProps({
  schemaKey: String,
  schema: Object,
});

const emit = defineEmits(['loaded']);
const dtoValue = ref();

const getValue = () => {
  return dtoValue.value !== undefined
    ? {
        [schemaKey]: dtoValue.value,
      }
    : {};
};

const reset = () => {
  dtoValue.value = schema?.searchOption?.default ?? schema?.searchOption?.enumList[0]?.value;
};

onMounted(() => {
  reset();
  emit('loaded');
});
defineExpose({
  getValue,
  reset,
});
</script>
<style lang="less" scoped>
.select {
  width: 200px;
}
</style>
