目标：在已有 Vite + Nest 之上，给 beeElpis 加一层可上线的 Agent Runtime Harness。
稳定面（合同）：
- serverStart() / frontendBuild() 不变
- POST /api/ai/agent/run → { runId, output, steps }，字段名锁死
- 流式端点的 done 事件与 JSON 端点同构
- /api/ai/* 走登录 + 验签，不进白名单
- 前端全部在 beeElpis-demo，页面走已有的 custom 扩展位，框架不新增 moduleType
禁止：
- demo 里自写 runAgent()
- 把「查项目」这类业务写进框架
- 为 Chat 另起 index.html 或独立前端工程
- 改 runId / output / steps 字段名
- 为演示关掉鉴权