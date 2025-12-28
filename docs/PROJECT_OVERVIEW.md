# Nasdaq AI-Quant Agent System - 项目总览

## 📂 完整项目结构

```
nasdaq-ai-agent/
│
├── 📄 核心文档
│   ├── README.md                    # 项目介绍和快速开始
│   ├── SPEC.md                      # 详细需求规格说明
│   ├── package.json                 # 项目配置和依赖
│   └── tsconfig.json                # TypeScript 配置
│
├── 📚 文档目录 (docs/)
│   ├── ARCHITECTURE.md              # 系统架构详解（含Mermaid图表）
│   ├── SUMMARY.md                   # 项目完成总结与优化策略
│   └── QUICK_REFERENCE.md           # 快速参考卡片
│
├── 💻 源代码 (src/)
│   │
│   ├── 🤖 智能体层 (agents/)
│   │   ├── researcher.ts            # Market Researcher - 数据收集
│   │   ├── analyst.ts               # Quantitative Analyst - AI分析
│   │   ├── risk_guardian.ts         # Risk Guardian - 风控评估
│   │   └── advisor.ts               # Investment Advisor - 报告生成
│   │
│   ├── 🛠️ 工具层 (tools/)
│   │   ├── market_data.ts           # Yahoo Finance + 指标计算
│   │   └── news_search.ts           # Tavily 新闻搜索
│   │
│   ├── 📝 类型定义 (types/)
│   │   └── state.ts                 # AgentState 类型定义
│   │
│   ├── ⚙️ 配置与编排
│   │   ├── config.ts                # 集中配置管理
│   │   ├── graph.ts                 # LangGraph 工作流编排
│   │   └── index.ts                 # CLI 入口
│   │
│   └── 🧪 测试工具
│       └── test-api.ts              # API 连接测试
│
├── 📊 输出目录 (reports/)
│   └── nasdaq-report-*.md           # 自动生成的分析报告
│
└── 🔐 环境配置
    └── .env                         # API Keys 配置（不提交到Git）
```

## 🎯 核心组件职责

```mermaid
graph LR
    subgraph "数据层"
        D1[Yahoo Finance<br/>市场数据]
        D2[Tavily<br/>新闻数据]
    end
    
    subgraph "计算层"
        C1[RSI 计算]
        C2[MA 计算]
        C3[周度分析]
    end
    
    subgraph "智能层"
        A1[Researcher<br/>数据收集]
        A2[Analyst<br/>AI分析]
        A3[Guardian<br/>风控]
        A4[Advisor<br/>建议]
    end
    
    subgraph "输出层"
        O1[终端显示]
        O2[文件保存]
    end
    
    D1 --> C1 & C2 & C3
    D2 --> A1
    C1 & C2 & C3 --> A1
    A1 --> A2 --> A3 --> A4
    A4 --> O1 & O2
    
    style A1 fill:#e1f5ff
    style A2 fill:#fff4e1
    style A3 fill:#ffe1e1
    style A4 fill:#e1ffe1
```

## 📊 技术架构分层

| 层级 | 职责 | 组件 | 技术栈 |
|------|------|------|--------|
| **表现层** | 用户交互 | CLI Interface | Node.js, TypeScript |
| **编排层** | 流程控制 | LangGraph | @langchain/langgraph |
| **业务层** | 核心逻辑 | 4个智能体 | TypeScript, AI |
| **服务层** | AI 服务 | Gemini API | @langchain/google-genai |
| **工具层** | 数据获取 | Yahoo/Tavily API | yahoo-finance2, @tavily/core |
| **数据层** | 存储输出 | 文件系统 | Markdown Files |

## 🔄 数据流转示意图

```
用户启动 (npm run dev)
         ↓
    ┌────────────┐
    │  CLI 入口  │ index.ts
    └────────────┘
         ↓
    ┌────────────┐
    │ LangGraph  │ graph.ts
    │  工作流    │
    └────────────┘
         ↓
    ┌─────────────────────────────────┐
    │  State: {                       │
    │    userQuery: string            │
    │    marketData?: {...}           │
    │    newsSummary?: string         │
    │    sentimentScore?: number      │
    │    riskLevel?: RiskLevel        │
    │    finalReport?: string         │
    │    messages: BaseMessage[]      │
    │  }                              │
    └─────────────────────────────────┘
         ↓
    ┌────────────────┐
    │ 🔍 Researcher  │ ← Yahoo Finance
    │   并行获取      │ ← Tavily Search
    │   市场数据      │ ← 计算指标
    └────────────────┘
         ↓ (State + marketData, newsSummary)
    ┌────────────────┐
    │ 📊 Analyst     │ → Google Gemini
    │   AI 情绪分析  │ → 规则引擎 (备用)
    └────────────────┘
         ↓ (State + sentimentScore)
    ┌────────────────┐
    │ 🛡️ Guardian    │ → 纯代码逻辑
    │   风险评估     │ → 多维度检查
    └────────────────┘
         ↓ (State + riskLevel)
    ┌────────────────┐
    │ 💼 Advisor     │ → Google Gemini
    │   生成报告     │ → 模板引擎 (备用)
    └────────────────┘
         ↓ (State + finalReport)
    ┌────────────────┐
    │  输出结果      │
    │  ├─ 终端显示   │
    │  └─ 保存文件   │
    └────────────────┘
         ↓
    reports/nasdaq-report-*.md
```

## 🎨 代码组织原则

### 1. 单一职责
每个智能体只负责一个明确的任务：
- **Researcher**: 只收集数据
- **Analyst**: 只分析情绪
- **Guardian**: 只评估风险
- **Advisor**: 只生成建议

### 2. 状态驱动
通过 `AgentState` 在智能体间传递数据：
```typescript
// 每个智能体的函数签名
async function agent(
  state: AgentState
): Promise<Partial<AgentState>>
```

### 3. 容错设计
关键功能都有备用方案：
- AI 分析失败 → 规则引擎
- AI 报告失败 → 模板引擎
- 数据获取失败 → 错误提示

### 4. 配置化
所有阈值和参数都在 `config.ts` 集中管理：
```typescript
export const CONFIG = {
  GEMINI: { ... },
  MARKET_DATA: { ... },
  NEWS: { ... },
  RISK: { ... }
};
```

## 📈 关键算法

### RSI 计算 (Wilder's Smoothing)
```typescript
// src/tools/market_data.ts
function calculateRSI(prices: number[], period: number = 14) {
  // 1. 计算价格变化
  const changes = prices.map((p, i) => i > 0 ? p - prices[i-1] : 0);
  
  // 2. 计算初始平均涨跌
  let avgGain = 0, avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    changes[i] > 0 ? avgGain += changes[i] : avgLoss += Math.abs(changes[i]);
  }
  avgGain /= period;
  avgLoss /= period;
  
  // 3. Wilder's Smoothing
  for (let i = period + 1; i < changes.length; i++) {
    avgGain = (avgGain * (period - 1) + Math.max(changes[i], 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.abs(Math.min(changes[i], 0))) / period;
  }
  
  // 4. 计算 RSI
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}
```

### 风险等级评估
```typescript
// src/agents/risk_guardian.ts
function assessRisk(state: AgentState): RiskLevel {
  let level: RiskLevel = 'MEDIUM';
  
  // 规则1: RSI 检查
  if (marketData.rsi_14 > 80) level = 'CRITICAL';
  else if (marketData.rsi_14 > 70) level = 'HIGH';
  
  // 规则2: 趋势检查
  if (marketData.currentPrice < marketData.ma_200 * 0.9) level = 'HIGH';
  
  // 规则3: 波动检查
  if (Math.abs(marketData.price_change_1w) > 10) level = 'HIGH';
  
  // 规则4: 情绪检查
  if (sentimentScore > 85) level = 'HIGH';
  
  return level;
}
```

## 🔌 扩展点说明

### 1. 添加新智能体
```typescript
// src/agents/my_agent.ts
export async function myAgent(state: AgentState) {
  // 你的逻辑
  return { /* 更新的状态 */ };
}

// src/graph.ts
workflow.addNode("my_agent", myAgent as any);
workflow.addEdge("previous" as any, "my_agent" as any);
```

### 2. 添加新工具
```typescript
// src/tools/my_tool.ts
export async function myTool(params) {
  // 你的工具逻辑
}

// 在智能体中使用
const result = await myTool(params);
```

### 3. 添加新配置
```typescript
// src/config.ts
export const CONFIG = {
  // ...existing config
  MY_MODULE: {
    PARAM1: value1,
    PARAM2: value2,
  }
};
```

## 📚 文档导航

### 新手入门
1. **[README.md](../README.md)** - 从这里开始
2. **运行系统** - `npm run dev`
3. **查看报告** - `reports/`目录

### 开发者
1. **[SPEC.md](../SPEC.md)** - 需求规格
2. **[docs/ARCHITECTURE.md](./ARCHITECTURE.md)** - 架构详解
3. **[docs/QUICK_REFERENCE.md](./QUICK_REFERENCE.md)** - 快速参考

### 贡献者
1. **[docs/SUMMARY.md](./SUMMARY.md)** - 项目总结
2. **优化策略** - 查看 SUMMARY.md 末尾
3. **提交 PR** - 遵循代码规范

## 🎯 项目亮点

### ✨ 技术亮点
- ✅ 多智能体协作架构
- ✅ LangGraph 流程编排
- ✅ AI + 规则引擎双保险
- ✅ TypeScript 类型安全
- ✅ 并行数据获取优化
- ✅ 完整的容错机制

### 💼 业务亮点
- ✅ 真实市场数据分析
- ✅ 多维度风险评估
- ✅ 专业投资建议
- ✅ 自动化周报生成
- ✅ 历史报告追溯

### 📖 文档亮点
- ✅ 完整的 Mermaid 架构图
- ✅ 详细的代码注释
- ✅ 丰富的使用示例
- ✅ 清晰的优化路线图

## 🚀 快速链接

- 🏠 [项目首页](../README.md)
- 📐 [架构文档](./ARCHITECTURE.md)
- 📊 [项目总结](./SUMMARY.md)
- 📖 [快速参考](./QUICK_REFERENCE.md)
- 📋 [需求规格](../SPEC.md)

---

**版本**: 1.0.0  
**最后更新**: 2025-12-28  
**维护者**: Development Team

**⭐ 如果这个项目对你有帮助，请给个 Star！**
