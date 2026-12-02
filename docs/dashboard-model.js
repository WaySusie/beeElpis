import { ElTableColumn } from "element-plus"

{
    mode: 'dashboard', // 模板类型，不同模板类型对应不一样的模板数据结构
    name: '', // 模板名称
    desc: '', // 模板描述
    icon: '', // 模板图标
    homePage: '', // 模板首页
    // 头部菜单
    menu: [
        {
            key: '', // 菜单唯一标识
            name: '', // 菜单名称
            menuType: '', // 菜单类型，枚举值，group / module
            // 当 menuType === group 时，可填
            subMenu: [
                {
                    // 可递归 menuItem
                },
                ...
            ],
            // 当 menuType === module 时，可填
            moduleType: '', // 模块类型，枚举值: sider/iframe/custom/schema

            // 当 moduleType === sider 时，可填
            siderConfig:{
                menu:[{
                    // 可递归的 menuItem （除 moduleType === sider ）
                }]
            },

            // 当 moduleType === iframe 时，可填
            iframeConfig:{},
            
            // 当 moduleType === custom 时，可填
            customConfig:{
                path: '',//自定义路由路径
            },
            
            // 当 moduleType === schema 时，可填
            schemaConfig:{
                api: '/api/user', // 数据源 API（遵循 RESTFUL 规范）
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
                                visible: true, // 是否在表格中展示 默认为 true 枚举：true/false

                            }, // 字段在表格中的配置
                            searchOption:{// 字段在搜索栏中的配置
                                ...elComponentConfig, // 标准 el-component-column 配置
                                comType: '', // 配置控件类型，枚举值：input/select/checkbox/radio/datePicker/dateTimePicker/timePicker/switch/cascader/treeSelect
                                defaultValue: '', // 默认值

                                // comType === select 时
                                enumList: [], // 下拉框 - 枚举列表

                                // comType === dynamicSelect 时
                                api: '',
                                
                            }, 
                            formOption:{}, // 字段在表单中的配置
                            // 字段在不同动态component表单中的配置，前缀对应不同动态 componentConfig 中的键值
                            // 例如：componentConfig.createForm，这里对应 createFormOption
                            // 字段在 createForm 中相关的配置
                            createFormOption:{
                                ...elComponentConfig, // 标准 el-component 配置
                                comType: '', // 配置控件类型，枚举值：input/select/checkbox/radio/datePicker/dateTimePicker/timePicker/switch/cascader/treeSelect
                                visible: true, // 是否在表单中展示 默认为 true 枚举：true/false
                                disabled: true, // 是否在表单中禁用 默认为 false 枚举：true/false
                                defaultValue: '', // 默认值

                                // comType === select 时
                                enumList: [], // 下拉框 - 枚举列表
                            }, 
                            detailPanelOption:{
                                ...elComponentConfig, // 标准 el-component 配置
                            }
                        },
                        ...
                    },
                    required: [], // 必填字段
                }, 
            }, 
            tableConfig:{ // table 相关配置
                headerButtons:[
                    {
                        label: '', // 按钮名称
                        eventKey: '', // 按钮事件唯一标识
                        eventOption:{// el-button 事件具体配置
                            // 当 eventKey === 'showComponent' 时
                            comName: '', // 动态组件名称
                        }, 
                        ...elButtonConfig, // 标准 el-button 配置
                    }
                ], // 表格头部按钮
                rowButtons:[{
                    label: '', // 按钮名称
                    eventKey: '', // 按钮事件唯一标识
                    eventOption:{// el-button 事件具体配置
                        // 当 eventKey === 'showComponent' 时
                        comName: '', // 动态组件名称
                    }, 
                    ...elButtonConfig, // 标准 el-button 配置
                }] // 表格行内按钮
            },
            searchConfig:{ // search 相关配置
                
            },
            componentConfig: { // 动态组件相关配置
                // creat-form 表单相关配置
                createForm:{
                    title: '', // 表单标题
                    saveBtnText: '', // 保存按钮文本
                },
                // edit-form 表单相关配置
                editForm:{
                    mainKey: '', // 表单主键字段
                    title: '', // 表单标题
                    saveBtnText: '', // 保存按钮文本
                },
                // 查看详情
                detailPanel:{
                    mainKey: '', // 表单主键字段
                    title: '', // 表单标题
                    saveBtnText: '', // 保存按钮文本
                }

                // 支持用户动态扩展

            },            
        },
        ...
    ],

}