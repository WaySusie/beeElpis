import input from './complex-view/input/input.vue';
import inputNumber from './complex-view/input-number/input-number.vue';
import select from './complex-view/select/select.vue';

// 业务拓展表单组件 form-item 配置
import BussinessFormItemConfig from '$bussinessFormItemConfig';

const FormItemConfig = {
  input: {
    component: input,
  },
  textarea: {
    component: input,
  },
  select: {
    component: select,
  },
  inputNumber: {
    component: inputNumber,
  },
};

export default {
  ...FormItemConfig,
  ...BussinessFormItemConfig,
};
