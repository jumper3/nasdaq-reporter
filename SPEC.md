Project Specification: Nasdaq AI-Quant Agent System (MVP)1. 项目概述 (Overview)本项目旨在构建一个基于 Node.js 和 LangGraph.js 的多智能体（Multi-Agent）系统，用于辅助纳斯达克（NDX/QQQ）指数的定投交易。系统通过整合实时新闻搜索和技术指标分析，提供“增强型定投”策略建议，而非高频交易。核心目标：实现一个 CLI 工具，输入指令后自动输出当周的投资建议报告（买入/持有/减仓及具体理由）。2. 技术栈 (Tech Stack)Runtime: Node.js >= 22.0.0 (TypeScript)Orchestration: @langchain/langgraph, @langchain/coreLLM Interface: @langchain/google-genai (使用 Google Gemini)Tools:@tavily/core: 用于实时网络搜索（宏观新闻）。yahoo-finance2: 用于获取历史价格、计算技术指标。Validation: zod (用于结构化输出验证)。Utils: date-fns, dotenv.3. 系统架构 (System Architecture)3.1 目录结构/src
  /agents       # 智能体定义 (Prompts & Logic)
    - researcher.ts
    - analyst.ts
    - risk_guardian.ts  # 纯代码风控层
    - advisor.ts
  /tools        # 外部工具封装
    - market_data.ts    # Yahoo Finance 封装
    - news_search.ts    # Tavily 封装
  /types        # TypeScript 接口定义
    - state.ts
  - graph.ts    # LangGraph 组装与编译
  - index.ts    # 入口文件 (CLI)
.env            # 环境变量
package.json
tsconfig.json
3.2 状态定义 (State Schema)LangGraph 中的状态（State）将在各节点间流转。// src/types/state.ts

export interface AgentState {
  // 用户输入
  userQuery: string; 
  
  // 1. 搜集到的原始数据
  marketData?: {
    currentPrice: number;
    rsi_14: number;        // 14日相对强弱指数
    ma_200: number;        // 200日移动平均线
    price_change_1w: number; // 周涨跌幅
  };
  newsSummary?: string;    // 最近一周的关键宏观新闻摘要
  
  // 2. 分析结果
  sentimentScore?: number; // 0-100 (0=极度恐惧, 100=极度贪婪)
  riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  
  // 3. 最终产出
  finalReport?: string;    // Markdown 格式的建议报告
  messages: BaseMessage[]; // LangChain 消息历史
}
4. 智能体节点详述 (Agent Specifications)节点 1: Market Researcher (信息搜集)职责: 获取“硬数据”和“软信息”。工具: TavilySearch, YahooFinance.逻辑:并行调用工具。Tavily 搜索关键词: "Nasdaq 100 outlook this week", "Fed interest rate news", "Tech sector earnings".Yahoo Finance 获取 QQQ 最近 200 天数据，计算 RSI 和 MA200。输出: 更新 State 中的 marketData 和 newsSummary。节点 2: Quantitative Analyst (量化分析)职责: 将数据转化为洞察。System Prompt:"你是一名严谨的量化分析师。你不需要给出建议，只需要分析现状。根据提供的 RSI 指数（>70为超买，<30为超卖）和 200日均线（价格在均线上方为牛市，下方为熊市），结合新闻摘要判断当前市场情绪。输出一个 JSON 对象，包含 sentimentScore 和简短的 analysis。"节点 3: Risk Guardian (风控守门员 - 关键)职责: 非 LLM 节点。这是纯代码逻辑，用于强制执行安全策略。逻辑:if (marketData.rsi_14 > 80) {
    state.riskLevel = 'CRITICAL'; // 强制禁止买入
} else if (marketData.currentPrice < marketData.ma_200 * 0.95) {
    state.riskLevel = 'HIGH';     // 熊市趋势，谨慎
} else {
    state.riskLevel = 'MEDIUM';
}
// 将此状态写入 State
节点 4: Investment Advisor (投顾总结)职责: 生成最终给用户的可读报告。System Prompt:"作为用户的私人理财顾问，根据 Analyst 的分析和 Risk Guardian 的风险评级生成周报。策略核心：CRITICAL: 停止定投，甚至考虑止盈。HIGH: 减半定投金额。MEDIUM: 正常定投。LOW (且基本面良好): 加倍定投。请用 Markdown 格式输出，包含‘市场现状’、‘风险提示’和‘本周操作建议’。"5. 工作流图 (Graph Workflow)我们将构建一个顺序执行流 (Sequential Flow)，因为对于 MVP 来说，线性逻辑最稳健。START -> Market Researcher -> Quantitative Analyst -> Risk Guardian -> Investment Advisor -> END6. 环境配置 (.env)GOOGLE_API_KEY=sk-...
TAVILY_API_KEY=tvly-...
# 如果需要，可添加
# ANTHROPIC_API_KEY=...
7. 开发与测试计划 (Step-by-Step Implementation)初始化:npm init -y安装依赖: npm install @langchain/langgraph @langchain/openai @langchain/core yahoo-finance2 @tavily/core dotenv zod工具层实现:编写 src/tools/market_data.ts: 实现一个函数 getMarketMetrics(ticker: string)，返回 RSI 和 MA。构建节点:依次实现 4 个节点的函数。确保 Risk Guardian 节点不调用 LLM，只运行 if/else。组装图:在 src/graph.ts 中使用 StateGraph 串联节点。CLI 入口:编写 src/index.ts，接收命令行参数，运行图，并打印 finalReport。8. 给 AI 助手 (Cursor/Windsurf) 的指令Prompt to start coding:"User has provided a SPEC.md file.Setup a TypeScript Node.js project structure as defined in section 3.1.Install the dependencies listed in section 7.Create the AgentState interface first.Implement the getMarketMetrics tool using yahoo-finance2 (calculate RSI manually or find a lightweight library).Implement the Risk Guardian node (pure logic) as defined in section 4.Scaffold the LangGraph structure connecting these nodes."
