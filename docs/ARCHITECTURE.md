# 系统架构文档

## 📐 架构概览

Nasdaq AI-Quant Agent System 采用**多智能体协作架构**，基于 LangGraph 编排框架，实现了模块化、可扩展、容错性强的投资分析系统。

## 🏛️ 分层架构

```mermaid
graph TB
    subgraph "表现层 Presentation Layer"
        CLI[命令行界面<br/>CLI Interface]
    end
    
    subgraph "编排层 Orchestration Layer"
        Graph[LangGraph 工作流引擎<br/>Workflow Engine]
        State[状态管理器<br/>State Manager]
    end
    
    subgraph "业务层 Business Layer"
        Agent1[Market Researcher]
        Agent2[Quantitative Analyst]
        Agent3[Risk Guardian]
        Agent4[Investment Advisor]
    end
    
    subgraph "服务层 Service Layer"
        LLM[AI 服务<br/>Google Gemini]
        Fallback[备用引擎<br/>Rule Engine]
    end
    
    subgraph "工具层 Tool Layer"
        Yahoo[Yahoo Finance API]
        Tavily[Tavily Search API]
        Calc[计算模块<br/>RSI/MA/etc]
    end
    
    subgraph "数据层 Data Layer"
        Files[文件系统<br/>reports/*.md]
        Config[配置文件<br/>config.ts]
    end
    
    CLI --> Graph
    Graph --> State
    State --> Agent1 & Agent2 & Agent3 & Agent4
    
    Agent1 --> Yahoo & Tavily & Calc
    Agent2 --> LLM
    Agent2 -.-> Fallback
    Agent4 --> LLM
    Agent4 -.-> Fallback
    
    Agent4 --> Files
    Graph --> Config
    
    style CLI fill:#e3f2fd
    style Graph fill:#f3e5f5
    style State fill:#fff9c4
    style Agent1 fill:#e1f5ff
    style Agent2 fill:#fff4e1
    style Agent3 fill:#ffe1e1
    style Agent4 fill:#e1ffe1
    style LLM fill:#f0e1ff
    style Fallback fill:#fafafa
```

## 🔄 核心流程

### 1. 主流程图

```mermaid
flowchart TD
    Start([用户启动系统]) --> Init[初始化配置]
    Init --> CreateGraph[创建 LangGraph]
    CreateGraph --> InitState[初始化状态]
    
    InitState --> Step1[Step 1: 数据收集]
    
    Step1 --> Parallel{并行执行}
    Parallel -->|线程1| YF[获取市场数据]
    Parallel -->|线程2| News[搜索新闻]
    
    YF --> CalcRSI[计算 RSI]
    CalcRSI --> CalcMA[计算 MA200]
    CalcMA --> CalcWeekly[计算周涨跌]
    CalcWeekly --> Merge1[合并结果]
    
    News --> Format[格式化新闻]
    Format --> Merge1
    
    Merge1 --> Update1[更新 State]
    Update1 --> Step2[Step 2: 量化分析]
    
    Step2 --> CallAI1{AI 可用?}
    CallAI1 -->|是| Gemini1[Gemini 分析]
    CallAI1 -->|否| Rule1[规则引擎]
    
    Gemini1 --> Parse1{解析成功?}
    Parse1 -->|是| Update2[更新 State]
    Parse1 -->|否| Rule1
    Rule1 --> Update2
    
    Update2 --> Step3[Step 3: 风险评估]
    
    Step3 --> CheckRSI[检查 RSI]
    CheckRSI --> CheckMA[检查 MA 偏离]
    CheckMA --> CheckVol[检查波动率]
    CheckVol --> CheckSent[检查情绪]
    CheckSent --> CalcRisk[计算风险等级]
    CalcRisk --> Update3[更新 State]
    
    Update3 --> Step4[Step 4: 生成报告]
    
    Step4 --> CallAI2{AI 可用?}
    CallAI2 -->|是| Gemini2[Gemini 生成报告]
    CallAI2 -->|否| Template[模板引擎]
    
    Gemini2 --> Format2[格式化报告]
    Template --> Format2
    Format2 --> Update4[更新 State]
    
    Update4 --> Output[输出到终端]
    Output --> Save[保存到文件]
    Save --> End([完成])
    
    style Start fill:#4caf50,color:#fff
    style End fill:#4caf50,color:#fff
    style Parallel fill:#2196f3,color:#fff
    style CallAI1 fill:#ff9800,color:#fff
    style CallAI2 fill:#ff9800,color:#fff
```

### 2. 状态生命周期

```mermaid
stateDiagram-v2
    [*] --> Empty: 系统启动
    
    state Empty {
        [*] --> userQuery
        userQuery --> messages
        messages --> [*]
    }
    
    Empty --> WithMarketData: Researcher 完成
    
    state WithMarketData {
        [*] --> marketData
        marketData --> newsSummary
        newsSummary --> [*]
    }
    
    WithMarketData --> WithSentiment: Analyst 完成
    
    state WithSentiment {
        [*] --> sentimentScore
        sentimentScore --> [*]
    }
    
    WithSentiment --> WithRisk: Guardian 完成
    
    state WithRisk {
        [*] --> riskLevel
        riskLevel --> [*]
    }
    
    WithRisk --> Complete: Advisor 完成
    
    state Complete {
        [*] --> finalReport
        finalReport --> [*]
    }
    
    Complete --> [*]: 输出结果
    
    note right of Empty
        初始状态
        只包含用户查询
    end note
    
    note right of WithMarketData
        包含市场数据
        和新闻摘要
    end note
    
    note right of WithSentiment
        添加情绪分数
        0-100
    end note
    
    note right of WithRisk
        添加风险等级
        CRITICAL/HIGH/MEDIUM/LOW
    end note
    
    note right of Complete
        最终状态
        包含完整报告
    end note
```

## 🧩 模块详解

### Agent 1: Market Researcher

```mermaid
graph TB
    subgraph "Market Researcher"
        Input1[输入: AgentState] --> Process1{并行处理}
        
        Process1 -->|任务1| Yahoo[Yahoo Finance]
        Process1 -->|任务2| Tavily[Tavily Search]
        
        Yahoo --> Fetch[获取300天数据]
        Fetch --> Extract[提取收盘价]
        Extract --> RSI[计算 RSI 14]
        Extract --> MA[计算 MA 200]
        Extract --> Weekly[计算周涨跌]
        
        Tavily --> Query1[查询1: Nasdaq展望]
        Tavily --> Query2[查询2: 美联储政策]
        Tavily --> Query3[查询3: 科技股财报]
        
        Query1 --> Aggregate[聚合新闻]
        Query2 --> Aggregate
        Query3 --> Aggregate
        Aggregate --> FormatNews[格式化摘要]
        
        RSI --> Merge[合并结果]
        MA --> Merge
        Weekly --> Merge
        FormatNews --> Merge
        
        Merge --> Output1[输出: Updated State]
    end
    
    style Input1 fill:#e1f5ff
    style Output1 fill:#e1f5ff
    style Process1 fill:#fff9c4
```

**关键代码**:
```typescript
// src/agents/researcher.ts
const [marketData, newsSummary] = await Promise.all([
  getMarketMetrics('QQQ'),     // 并行任务1
  searchMarketNews([...])      // 并行任务2
]);
```

### Agent 2: Quantitative Analyst

```mermaid
graph TB
    subgraph "Quantitative Analyst"
        Input2[输入: State + marketData] --> Build[构建 Prompt]
        
        Build --> Prompt1[系统 Prompt<br/>分析师角色]
        Build --> Prompt2[数据 Prompt<br/>技术指标+新闻]
        
        Prompt1 --> AI{调用 Gemini}
        Prompt2 --> AI
        
        AI -->|成功| Parse[解析 JSON]
        AI -->|失败| Fallback[规则引擎]
        
        Parse -->|有效| Validate[Zod 验证]
        Parse -->|无效| Fallback
        
        Validate --> Score[sentimentScore]
        Validate --> Analysis[analysis 说明]
        
        Fallback --> CalcScore[基于指标计算]
        CalcScore --> Score
        CalcScore --> GenAnalysis[生成说明]
        GenAnalysis --> Analysis
        
        Score --> Output2[输出: Updated State]
        Analysis --> Output2
    end
    
    style Input2 fill:#fff4e1
    style Output2 fill:#fff4e1
    style AI fill:#f0e1ff
    style Fallback fill:#fafafa
```

**AI Prompt 策略**:
```typescript
const systemPrompt = `你是严谨的量化分析师
任务: 分析市场数据并评估情绪
输出: JSON格式 {sentimentScore: 0-100, analysis: string}

指标解读:
- RSI > 70: 超买
- RSI < 30: 超卖
- 价格 vs MA200: 趋势判断`;
```

### Agent 3: Risk Guardian

```mermaid
graph TB
    subgraph "Risk Guardian"
        Input3[输入: State + sentiment] --> Init[初始化 MEDIUM]
        
        Init --> Rule1{RSI 检查}
        Rule1 -->|> 80| Set1[CRITICAL]
        Rule1 -->|> 70| Set2[HIGH]
        Rule1 -->|< 20| Flag1[标记超卖]
        Rule1 -->|其他| Next1[下一步]
        
        Set1 --> Rule2{价格 vs MA}
        Set2 --> Rule2
        Flag1 --> Rule2
        Next1 --> Rule2
        
        Rule2 -->|< 90%| Upgrade1[升级 HIGH]
        Rule2 -->|> 115%| Upgrade2[升级 HIGH]
        Rule2 -->|其他| Next2[下一步]
        
        Upgrade1 --> Rule3{波动检查}
        Upgrade2 --> Rule3
        Next2 --> Rule3
        
        Rule3 -->|> 10%| Upgrade3[升级 HIGH]
        Rule3 -->|其他| Next3[下一步]
        
        Upgrade3 --> Rule4{情绪检查}
        Next3 --> Rule4
        
        Rule4 -->|> 85| Upgrade4[升级 HIGH]
        Rule4 -->|其他| Final[最终等级]
        
        Upgrade4 --> Final
        Final --> Report[生成风险报告]
        Report --> Output3[输出: Updated State]
    end
    
    style Input3 fill:#ffe1e1
    style Output3 fill:#ffe1e1
    style Set1 fill:#f44336,color:#fff
    style Rule1 fill:#fff9c4
    style Rule2 fill:#fff9c4
    style Rule3 fill:#fff9c4
    style Rule4 fill:#fff9c4
```

**风控规则表**:
| 条件 | 风险等级 | 操作 |
|-----|---------|------|
| RSI > 80 | CRITICAL | 停止定投 |
| RSI > 70 | HIGH | 减半定投 |
| 价格 < MA * 0.9 | HIGH | 减半定投 |
| \|周涨跌\| > 10% | HIGH | 减半定投 |
| 情绪 > 85 | HIGH | 减半定投 |
| 其他健康 | LOW | 考虑加仓 |

### Agent 4: Investment Advisor

```mermaid
graph TB
    subgraph "Investment Advisor"
        Input4[输入: Complete State] --> Strategy[确定策略]
        
        Strategy --> Map{风险映射}
        Map -->|CRITICAL| S1[停止定投]
        Map -->|HIGH| S2[减半定投]
        Map -->|MEDIUM| S3[正常定投]
        Map -->|LOW| S4[考虑加仓]
        
        S1 --> Build[构建 Prompt]
        S2 --> Build
        S3 --> Build
        S4 --> Build
        
        Build --> AI2{调用 Gemini}
        
        AI2 -->|成功| MD[Markdown 报告]
        AI2 -->|失败| Template[模板报告]
        
        Template --> Render[渲染模板]
        Render --> MD
        
        MD --> AddMeta[添加元数据]
        AddMeta --> Format[格式化]
        Format --> Output4[输出: finalReport]
    end
    
    style Input4 fill:#e1ffe1
    style Output4 fill:#e1ffe1
    style AI2 fill:#f0e1ff
    style Template fill:#fafafa
```

## 🔐 容错设计

### 降级策略

```mermaid
graph TD
    Start[开始] --> Try[尝试 AI 服务]
    
    Try --> Check{连接成功?}
    
    Check -->|是| Parse{解析成功?}
    Check -->|否| Log1[记录错误]
    
    Parse -->|是| UseAI[使用 AI 结果]
    Parse -->|否| Log2[记录警告]
    
    Log1 --> Fallback[启用备用方案]
    Log2 --> Fallback
    
    Fallback --> Rules[规则引擎]
    Rules --> Template[模板系统]
    Template --> BasicResult[基础结果]
    
    UseAI --> End[返回结果]
    BasicResult --> End
    
    style Check fill:#fff9c4
    style Parse fill:#fff9c4
    style Fallback fill:#ffccbc
    style UseAI fill:#c8e6c9
    style BasicResult fill:#f0f4c3
```

### 错误处理层级

1. **第一层: Try-Catch**
```typescript
try {
  const result = await gemini.invoke(prompt);
} catch (error) {
  console.error('AI调用失败:', error);
  return fallbackAnalysis();
}
```

2. **第二层: 备用引擎**
```typescript
function fallbackAnalysis() {
  const score = calculateSentimentFromIndicators();
  const analysis = generateRuleBasedAnalysis();
  return { score, analysis };
}
```

3. **第三层: 默认值**
```typescript
const sentimentScore = result?.score ?? 50; // 中性
const riskLevel = result?.risk ?? 'MEDIUM';  // 中等风险
```

## 📊 性能优化

### 并发策略

```mermaid
gantt
    title 智能体执行时间线
    dateFormat  ss
    axisFormat %S秒
    
    section Researcher
    获取市场数据     :a1, 00, 3s
    搜索新闻        :a2, 00, 2s
    计算指标        :a3, after a1, 1s
    
    section Analyst
    AI分析          :b1, after a3, 2s
    
    section Guardian
    风险评估        :c1, after b1, 1s
    
    section Advisor
    AI报告生成      :d1, after c1, 3s
    
    section 总计
    串行执行        :crit, 00, 12s
    并行优化        :milestone, 10s, 0s
```

**优化前**: 12秒（串行）
**优化后**: 10秒（并行数据获取）

### 缓存机制（未来）

```typescript
interface CacheStrategy {
  // 市场数据缓存5分钟
  marketData: {
    ttl: 300,
    key: (ticker) => `market:${ticker}:${currentMinute}`
  },
  
  // 新闻缓存15分钟
  news: {
    ttl: 900,
    key: (query) => `news:${hash(query)}`
  },
  
  // AI分析缓存1小时（相同输入）
  aiAnalysis: {
    ttl: 3600,
    key: (data) => `ai:${hash(data)}`
  }
}
```

## 🔌 可扩展性设计

### 插件式智能体

```typescript
// 定义智能体接口
interface Agent {
  name: string;
  execute(state: AgentState): Promise<Partial<AgentState>>;
  dependencies?: string[];  // 依赖的其他智能体
}

// 动态注册
class AgentRegistry {
  private agents = new Map<string, Agent>();
  
  register(agent: Agent) {
    this.agents.set(agent.name, agent);
  }
  
  build(): CompiledGraph {
    // 根据依赖关系自动构建图
    const graph = new StateGraph(GraphState);
    
    for (const [name, agent] of this.agents) {
      graph.addNode(name, agent.execute);
    }
    
    // 自动连接边
    this.resolveEdges(graph);
    
    return graph.compile();
  }
}
```

### 扩展点

```mermaid
mindmap
  root((扩展点))
    新增智能体
      Portfolio Manager
      Macro Analyst
   Event Monitor
    新增工具
      更多数据源
      社交媒体
      财报分析
    新增指标
      MACD
      布林带
      ATR
    新增输出
      We 邮件通知
      Webhook
```

## 📚 最佳实践

### 1. 状态不可变性
```typescript
// ❌ 错误: 直接修改
function badAgent(state: AgentState) {
  state.riskLevel = 'HIGH';  // 不要这样做
  return state;
}

// ✅ 正确: 返回新对象
function goodAgent(state: AgentState) {
  return {
    ...state,
    riskLevel: 'HIGH'
  };
}
```

### 2. 类型安全
```typescript
//义
export async function analyst(
  state: AgentState
): Promise<Partial<AgentState>> {
  // TypeScript 会检查返回值
  return {	imentScore: 78,
    // riskLevel: 'INVALID'  // ❌ 编译错误
  };
}
```

### 3. 错误边界
```typescript
function withErrorBoundary<T>(
  fn: () => Promise<T>,
  fallback: () => T
): Promise<T> {
  return fn().catch((error) => {
    console.rror:', error);
    return fallback();
  });
}
```

---

## 📖 相关文档

- [README.md](../README.md) - 项目介绍
- [USAGE.GE.md) - 使用指南
- [SPEC.md](SPEC.md) - 需求规格
- [SUMMARY.md](SUMMARY.md) - 完成总结

---

**文档版本**: 1.0
**5-12-28
**维护者**: Development Team
