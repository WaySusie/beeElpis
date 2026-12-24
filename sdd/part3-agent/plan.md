- 分层：llm / embedding / store / skill / tool / mcp / agent / runtime / rag /
  memory / guardrail / trace / eval
- 三种复用方式：扫描注册、接口 + 换实现、纯框架逻辑
- 框架无状态：Trace / 记忆 / 向量索引一律走 Store 接口，实现与路径由 demo 注入
- 模型接入不逐家写：一份 OpenAI 兼容 provider 覆盖大部分厂商，
  选型走 demo 的 config.default.js → ai.llm；框架没有的模型由 demo 实现 LlmProvider 注册进来