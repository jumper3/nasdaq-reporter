# Nasdaq AI-Quant Agent System

纳斯达克100定投策略分析系统 - 基于 AI 多智能体的投资决策辅助工具

## 📋 项目简介

这是一个基于 Node.js 和 LangGraph.js 的多智能体（Multi-Agent）系统，用于辅助纳斯达克（NDX/QQQ）指数的定投交易。系统通过整合实时新闻搜索和技术指标分析，提供"增强型定投"策略建议。

### 核心特性

- 🤖 **多智能体协作**：4个专业智能体协同工作
- 📊 **技术分析**：自动计算RSI、MA等技术指标
- 📰 **新闻追踪**：实时搜索相关市场新闻
- 🛡️ **风险控制**：纯代码风控层确保安全
- 📝 **周度报告**：自动生成Markdown格式的投资建议
- 💾 **报告存档**：自动保存历史分析报告

## 🏗️ 系统架构

### 整体架构图

```mermaid
graph TB
    Start([开始]) --> CLI[CLI 入口<br/>index.ts]
    CLI --> Graph[LangGraph 工作流<br/>graph.ts]
    
    Graph --> R[Market Researcher<br/>信息搜集员]
    Graph --> A[Quantitative Analyst<br/>量化分析师]
    Graph --> G[Risk Guardian<br/>风控守门员]
    Graph --> V[Investment Advisor<br/>投资顾问]
    
    R --> |并行执行| YF[Yahoo Finance API<br/>获取市场数据]
    R --> |并行执行| TV[Tavily API<br/>搜索新闻]
    
    YF --> |价格数据| RSI[RSI 计算<br/>14日相对强弱]
    YF --> |价格数据| MA[MA200 计算<br/>200日均线]
    YF --> |价格数据| WC[周度变化<br/>涨跌幅计算]
    
    RSI --> State1[State 更新<br/>marketData]
    MA --> State1
    WC --> State1
    TV --> |新闻摘要| State1
    
    State1 --> A
    
    A --> |使用| Gemini[Google Gemini AI<br/>情绪分析]
    A --> |备用| Rule1[规则引擎<br/>技术指标评分]
    
    Gemini --> State2[State 更新<br/>sentimentScore]
    Rule1 -.-> State2
    
    State2 --> G
    
    G --> |纯代码逻辑| Risk1[RSI 检查]
    G --> |纯代码逻辑| Risk2[趋势检查]
    G --> |纯代码逻辑| Risk3[波动检查]
    G --> |纯代码逻辑| Risk4[情绪检查]
    
    Risk1 --> State3[State 更新<br/>riskLevel]
    Risk2 --> State3
    Risk3 --> State3
    Risk4 --> State3
    
    State3 --> V
    
    V --> |使用| Gemini2[Google Gemini AI<br/>报告生成]
    V --> |备用| Rule2[规则引擎<br/>模板报告]
    
    Gemini2 --> State4[State 更新<br/>finalReport]
    Rule2 -.-> State4
    
    State4 --> Output[输出到终端]
    State4 --> Save[保存报告<br/>reports/]
    
    Output --> End([结束])
    Save --> End
    
    style R fill:#e1f5ff
    style A fill:#fff4e1
    style G fill:#ffe1e1
    style V fill:#e1ffe1
    style Gemini fill:#f0e1ff
    style Gemini2 fill:#f0e1ff
    style State1 fill:#fff9e1
    style State2 fill:#fff9e1
    style State3 fill:#fff9e1
    style State4 fill:#fff9e1
```

### 数据流转详解

```mermaid
sequenceDiagram
    participant User as 用户
    participant CLI as CLI 入口
    participant Graph as LangGraph
    participant R as Researcher
    participant A as Analyst
    participant G as Guardian
    participant V as Advisor
    participant YF as Yahoo Finance
    participant TV as Tavily
    participant AI as Gemini AI
    
    User->>CLI: npm run dev
    CLI->>Graph: 初始化工作流
    
    Graph->>R: 启动数据收集
    
    par 并行数据获取
        R->>YF: 获取300天历史数据
        YF-->>R: 返回价格数据
        R->>R: 计算RSI/MA/周涨跌
    and
        R->>TV: 搜索3个查询
        TV-->>R: 返回9条新闻
        R->>R: 格式化新闻摘要
    end
    
    R-->>Graph: 更新State<br/>(marketData, newsSummary)
    
    Graph->>A: 启动量化分析
    A->>AI: 发送市场数据+新闻
    AI-->>A: 返回情绪分数+分析
    A-->>Graph: 更新State<br/>(sentimentScore)
    
    Graph->>G: 启动风险评估
    G->>G: RSI规则检查
    G->>G: 趋势规则检查
    G->>G: 波动规则检查
    G->>G: 计算风险等级
    G-->>Graph: 更新State<br/>(riskLevel)
    
    Graph->>V: 启动报告生成
    V->>AI: 发送完整分析数据
    AI-->>V: 返回投资建议报告
    V-->>Graph: 更新State<br/>(finalReport)
    
    Graph->>CLI: 返回最终结果
    CLI->>User: 显示报告
    CLI->>CLI: 保存到reports/
```

### 智能体职责分工

```mermaid
mindmap
  root((Nasdaq AI-Quant<br/>Agent System))
    Market Researcher
      数据源
        Yahoo Finance
          历史价格
          技术指标原始数据
        Tavily API
          市场新闻
          宏观动态
      计算模块
        RSI 计算器
        MA200 计算器
        周度变化计算
      输出
        marketData
        newsSummary
    
    Quantitative Analyst
      输入分析
        技术指标解读
        新闻情绪提取
      AI 引擎
        Google Gemini
        Prompt Engineering
      备用方案
        规则引擎
        技术指标评分
      输出
        sentimentScore 0-100
        analysis 分析说明
    
    Risk Guardian
      检查规则
        RSI 极值检查
        趋势偏离检查
        波动率检查
        情绪极端检查
      风险等级
        CRITICAL 停止定投
        HIGH 减半定投
        MEDIUM 正常定投
        LOW 考虑加仓
      输出
        riskLevel
        风险因素列表
        警告信息
    
    Investment Advisor
      策略制定
        基于风险等级
        结合市场环境
        个性化建议
      AI 报告
        Google Gemini
        专业金融语言
      备用方案
        模板报告
        规则化建议
      输出
        finalReport MD格式
        操作建议
        风险提示
```

### 核心设计原则

1. **智能体独立性**
   - 每个智能体职责单一，便于测试和维护
   - 通过 State 传递数据，解耦合
   - 支持独立替换或升级

2. **容错与降级**
   - AI 服务不可用时自动切换到规则引擎
   - 关键逻辑（风控）使用纯代码实现
   - 保证系统基本可用性

3. **可扩展性**
   - 基于 LangGraph 的图状架构
   - 易于添加新的智能体节点
   - 支持条件分支和循环（未来扩展）

4. **数据驱动**
   - 所有决策基于真实市场数据
   - 技术指标计算透明可验证
   - 支持历史报告追溯

### 智能体流程

**线性流程**: START → Market Researcher → Quantitative Analyst → Risk Guardian → Investment Advisor → END

1. **Market Researcher** (信息搜集)
   - 获取QQQ历史价格数据
   - 搜索最新市场新闻
   - 并行执行，提高效率

2. **Quantitative Analyst** (量化分析)
   - 分析技术指标（RSI、MA200）
   - 评估市场情绪（0-100分）
   - 使用AI进行综合判断

3. **Risk Guardian** (风控守门员)
   - 纯代码逻辑，无AI干预
   - 基于硬性规则评估风险等级
   - 强制执行安全策略

4. **Investment Advisor** (投资顾问)
   - 生成最终投资建议
   - 根据风险等级给出操作方案
   - 输出专业的周度报告

### 技术栈

- **Runtime**: Node.js v20+ (TypeScript)
- **AI 框架**: @langchain/langgraph, @langchain/core
- **LLM**: Google Gemini (通过 @langchain/google-genai)
- **数据源**:
  - Yahoo Finance (yahoo-finance2) - 市场数据
  - Tavily API (@tavily/core) - 新闻搜索
- **工具**: zod, date-fns, dotenv

## 🚀 快速开始

### 1. 环境要求

- Node.js >= 20.0.0
- npm 或 yarn

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

创建 `.env` 文件：

```env
# Google Gemini API Key (必需)
GOOGLE_API_KEY=your_google_api_key_here

# Tavily Search API Key (必需)
TAVILY_API_KEY=your_tavily_api_key_here
```

**获取API Keys**:
- Google Gemini: https://ai.google.dev/
- Tavily: https://tavily.com/

### 4. 编译项目

```bash
npm run build
```

### 5. 运行分析

```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

## 📖 使用示例

### 基础使用

运行默认的周度报告生成：

```bash
npm run dev
```

### 自定义查询

可以传递自定义查询（虽然当前版本主要用于生成标准周报）：

```bash
npm run dev -- "分析当前市场趋势"
```

### 输出示例

系统会在终端输出完整的分析报告，并自动保存到 `reports/` 目录：

```
纳斯达克100定投策略 - 周度报告
生成时间：2025/12/28 20:07:43

=== 市场现状 ===
当前 QQQ 价格为 $623.89，高于200日移动平均线...

=== 本周操作建议 ===
**风险等级**: 🟠 HIGH
建议：⚠️ 减半定投，保持谨慎

=== 风险提示 ===
...

=== 后市展望 ===
...
```

## 📊 技术指标说明

### RSI (相对强弱指数)
- \> 70: 超买区间，可能回调
- 30-70: 中性区间
- < 30: 超卖区间，可能反弹

### MA200 (200日移动平均线)
- 价格 > MA200: 牛市趋势
- 价格 < MA200: 熊市趋势
- 偏离度反映趋势强度

## 🛡️ 风险等级

系统根据市场状况自动评估风险等级：

- 🟢 **LOW**: 市场健康，可考虑加倍定投
- 🟡 **MEDIUM**: 正常波动，维持定投计划
- 🟠 **HIGH**: 风险偏高，建议减半定投
- 🔴 **CRITICAL**:高风险，停止定投，考虑减仓

## 📚 文档

- **README.md** (本文档) - 项目介绍和快速开始
- **[SPEC.md](./SPEC.md)** - 详细需求规格说明
- **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)** - 系统架构详解
- **[docs/SUMMARY.md](./docs/SUMMARY.md)** - 项目完成总结与优化策略

## 📁 项目结构

```
nasdaq-ai-agent/
├── src/
│   ├── agents/          # 智能体实现
│   │   ├── researcher.ts    # 信息搜集
│   │   ├── analyst.ts       # 量化分析
│   │   ├── risk_guardian.ts # 风控守门
│   │   └── advisor.ts       # 投资顾问
│   ├── tools/           # 工具封装
│   │   ├── market_data.ts   # Yahoo Finance
│   │   └── news_search.ts   # Tavily 搜索
│   ├── types/           # 类型定义
│   │   └── state.ts
│   ├── graph.ts         # LangGraph 组装
│   └── index.ts         # CLI 入口
├── reports/             # 生成的报告（自动创建）
├── .env                 # 环境变量
├── package.json
├── tsconfig.json
├── SPEC.md             # 详细规格说明
└── README.md
```

## 🔧 开发指南

### 本地开发

```bash
# 开发模式（支持热重载）
npm run dev

# 测试 API 连接
npm run test-api
```

### 代码格式

项目使用 TypeScript，确保代码通过类型检查：

```bash
npm run build
```

### 自定义智能体

可以在 `src/agents/` 目录下修改或添加新的智能体。每个智能体都是一个异步函数，接收和返回 `AgentState`。

示例：

```typescript
export async function myCustomAgent(state: AgentState): Promise<Partial<AgentState>> {
  // 你的逻辑
  return {
    // 更新的状态字段
  };
}
```

## ⚠️ 免责声明

**本系统仅供学习和参考使用，不构成任何投资建议。**

- 所有分析结果基于历史数据和AI模型，不保证未来表现
- 投资有风险，入市需谨慎
- 请根据个人财务状况和风险承受能力做出投资决策
- 建议咨询专业的金融顾问

## 📝 待办事项

- [ ] 支持更多股票/ETF分析
- [ ] 添加回测功能
- [ ] 集成更多技术指标（MACD、布林带等）
- [ ] 支持自定义风险偏好设置
- [ ] Web UI 界面
- [ ] 邮件/通知推送功能

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

## 📧 联系方式

如有问题或建议，请通过 ues 联系。

---

**⭐ 如果这个项目对你有帮助，请给个 Star！**
