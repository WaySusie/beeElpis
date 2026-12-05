import { ref, watch, onMounted, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import { useMenuStore } from '$elipsStore/menu.js';

export function useSchema () {
  const route = useRoute();
  const menuStore = useMenuStore();

  const api = ref('');
  const apiParams = ref({});
  const tableSchema = ref({});
  const tableConfig = ref();
  const searchSchema = ref({});
  const searchConfig = ref();

  const components = ref({});

  // 构造 schema Config 相关配置，输送给 schemaView 组件使用
  const buildData = function () {
    const { key, sider_key: siderKey } = route.query;

    const menuItem = menuStore.findMenuItem({
      key: 'key',
      value: siderKey ?? key,
    });

    if (menuItem && menuItem.schemaConfig) {
      const { schemaConfig: sConfig } = menuItem;

      const configSchema = JSON.parse(JSON.stringify(sConfig));

      api.value = sConfig.api ?? '';

      tableSchema.value = {};
      tableConfig.value = undefined;
      searchSchema.value = {};
      searchConfig.value = undefined;
      // comSchema.value = {};
      // comConfig.value = undefined;

      nextTick(() => {
        // 处理构造table-schema和table-config
        tableSchema.value = buildDtoSchema(configSchema.schema, 'table');
        tableConfig.value = configSchema.tableConfig || configSchema.schema?.tableConfig;
        // 处理构造search-schema和search-config
        const dotSearchSchema = buildDtoSchema(configSchema.schema, 'search');
        for (const key in dotSearchSchema.properties) {
          if (route.query[key] !== undefined) {
            dotSearchSchema.properties[key].searchOption.default = route.query[key];
          }
        }

        searchSchema.value = dotSearchSchema;
        searchConfig.value = sConfig.searchConfig;

        // 构造component = { key: { schema, config } }
        const { componentConfig } = sConfig;

        if (componentConfig && Object.keys(componentConfig).length > 0) {
          const dtoComponents = {};

          for (const comName in componentConfig) {
            dtoComponents[comName] = {
              schema: buildDtoSchema(configSchema.schema, comName),
              config: componentConfig[comName],
            };
          }

          components.value = dtoComponents;
        }
      });
    }
  };

  // 通用构建 schema 方法（清除噪音）
  const buildDtoSchema = (_schema, comName) => {
    if (!_schema?.properties) {
      return {};
    }

    const dtoSchema = {
      type: 'object',
      properties: {},
    };

    // 提取有效 schema 字段信息
    for (const key in _schema.properties) {
      const props = _schema.properties[key];

      if (props[`${comName}Option`]) {
        let dtoProps = {};

        // 提取 props 中有效字段，存放到 dtoProps 中
        for (const pKey in props) {
          if (pKey.indexOf('Option') < 0) {
            dtoProps[pKey] = props[pKey];
          }
        }

        // 处理 comName Option 字段
        // dtoProps = Object.assign({}, dtoProps, { [`${comName}Option`]: props[`${comName}Option`] });
        dtoProps = Object.assign({}, dtoProps, {
          [`${comName}Option`]: props[`${comName}Option`],
          option: props[`${comName}Option`], // 子组件统一读 option
        });

        // 处理 required 字段
        const { required } = _schema;
        if (required && required.find(pk => pk === key)) {
          dtoProps.option.required = true;
        }

        dtoSchema.properties[key] = dtoProps;
      }
    }

    return dtoSchema;
  };

  onMounted(() => {
    buildData();
  });

  watch(
    [() => route.query.key, () => route.query.sider_key, () => menuStore.menuList],
    () => {
      buildData();
    },
    { deep: true },
  );

  return {
    api,
    apiParams,
    tableSchema,
    tableConfig,
    searchSchema,
    searchConfig,
    components,
  };
}
