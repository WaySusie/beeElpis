import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useProjectStore = defineStore('project', () => {
  // menu 菜单列表
  const projectList = ref([]);

  // 设置菜单列表
  const setProjectList = list => {
    projectList.value = list;
  };

  return {
    projectList,
    setProjectList,
  };
});
