# 回测系统设计文档

> 设计时间: 2025-12-28  
> 版本: v1.0

## 📋 需求概述

### 目标
为纳斯达克定投策略系统添加回测功能，验证"风险分级定投"策略的历史表现，并与基准策略（简单定投、一次性买入）进行对比。

### 核心需求
- ✅ 支持自定义时间区间回测
- ✅ 对比多种策略（风险分级定投 vs 简单DCA vs 一次性买入）
- ✅ 输出 Markdown 格式报告（包含数据表格）
- ✅ 复用现有数据获取逻辑，避免重复代码
- ✅ 回测系统独立运行，不影响现有周报生成

---

## 🏗️ 整体架构

### 设计原则
1. **数据层统一**: `DataProvider` 作为唯一数据入口
2. **策略可扩展**: 所有策略继承 `BaseStrategy`
3. **回测独立运行**: 通过独立 CLI 启动
4. **代码复用最大化**: 技术指标、风控逻辑复用

### 目录结构
```
nasdaq-ai-agent/
├── src/
│   ├── data/                    # 🆕 统一数据层
│   │   ├── DataProvider.ts      # 数据提供者核心类
│   │   ├── YahooDataSource.ts   # Yahoo Finance 封装
│   │   └── indicators.ts        # 技术指标计算工具
│   │
│   ├── backtest/                # 🆕 回测子系统
│   │   ├── BacktestEngine.ts    # 核心回测引擎
│   │   ├── strategies/          # 策略定义
│   │   │   ├── BaseStrategy.ts  # 策略基类
│   │   │   ├── RiskBasedDCA.ts  # 风险分级定投策略
│   │   │   ├── SimpleDCA.ts     # 简单定投策略
│   │   │   └── LumpSum.ts       # 一次性买入策略
│   │   ├── ReportGenerator.ts   # 回测报告生成器
│   │   └── cli.ts               # 回测独立 CLI 入口
│   │
│   ├── agents/                  # 现有智能体（保持不变）
│   ├── tools/                   # 🔄 重构为使用统一数据层
│   │   ├── market_data.ts       # 适配器，调用 DataProvider
│   │   └── news_search.ts       # 保持不变
│   └── ...
│
├── reports/
│   ├── weekly/                  # 周报
│   └── backtests/               # 🆕 回测报告
│
└── package.json                 # 新增 backtest 命令
```

### 数据流对比

**现有周报生成流程**（轻微重构）:
```
CLI → Graph → Researcher → DataProvider.getCurrentMetrics()
                         ↓
                    返回 MarketData (单点数据)
```

**新回测流程**:
```
BacktestCLI → BacktestEngine → DataProvider.getHistoricalData(start, end)
                             ↓
                        返回完整历史数据数组
                             ↓
                    遍历每个时间点模拟交易
                             ↓
                        ReportGenerator 生成 Markdown
```

---

## 📦 模块详细设计

### 1. 统一数据层

#### 1.1 技术指标工具 (`src/data/indicators.ts`)

**职责**: 提供纯函数的技术指标计算工具

**核心函数**:
```typescript
// 计算 RSI (相对强弱指数)
export function calculateRSI(prices: number[], period: number = 14): number

// 计算 SMA (简单移动平均线)
export function calculateSMA(prices: number[], period: number): number

// 计算周度变化
export function calculateWeeklyChange(prices: number[]): number
```

**迁移说明**: 将现有 `src/tools/market_data.ts` 中的计算函数迁移到这里

---

#### 1.2 Yahoo 数据源 (`src/data/YahooDataSource.ts`)

**职责**: 封装 Yahoo Finance API 调用

**核心方法**:
```typescript
export class YahooDataSource {
  async fetchHistoricalData(
    ticker: string,
    startDate: Date,
    endDate: Date
  ): Promise<HistoricalDataPoint[]>
}
```

**数据结构**:
```typescript
export interface HistoricalDataPoint {
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}
```

---

#### 1.3 数据提供者 (`src/data/DataProvider.ts`)

**职责**: 统一数据访问接口，被现有系统和回测系统共享

**核心接口**:
```typescript
export class DataProvider {
  // 现有系统使用：获取当前指标
  async getCurrentMetrics(ticker: string): Promise<MarketMetrics>
  
  // 🆕 回测系统使用：获取历史数据
  async getHistoricalData(
    ticker: string,
    startDate: Date,
    endDate: Date
  ): Promise<HistoricalDataPoint[]>
  
  // 🆕 回测系统使用：为历史数据点计算指标
  calculateMetricsAt(
    historicalData: HistoricalDataPoint[],
    currentIndex: number
  ): MarketMetrics
}
```

**MarketMetrics 接口**:
```typescript
export interface MarketMetrics {
  currentPrice: number;
  rsi_14: number;
  ma_200: number;
  price_change_1w: number;
}
```

---

#### 1.4 现有系统适配 (`src/tools/market_data.ts`)

**重构策略**: 将实现逻辑替换为调用 `DataProvider`，保持对外接口不变

```typescript
import { dataProvider } from '../data/DataProvider.js';

export async function getMarketMetrics(ticker: string = 'QQQ') {
  return await dataProvider.getCurrentMetrics(ticker);
}
```

**影响范围**: Researcher Agent 无需修改

---

### 2. 回测系统

#### 2.1 策略基类 (`src/backtest/strategies/BaseStrategy.ts`)

**设计模式**: 策略模式（Strategy Pattern）

**核心接口**:
```typescript
export interface TradeDecision {
  action: 'BUY' | 'HOLD' | 'SELL';
  amount: number;  // 美元金额
  reason: string;  // 决策原因
}

export interface StrategyContext {
  currentDate: Date;
  currentPrice: number;
  metrics: MarketMetrics;
  portfolio: {
    cash: number;
    shares: number;
    totalValue: number;
  };
}

export abstract class BaseStrategy {
  constructor(
    public name: string,
    protected weeklyBudget: number
  ) {}
  
  abstract decide(context: StrategyContext): TradeDecision;
  abstract getDescription(): string;
}
```

---

#### 2.2 策略 A: 风险分级定投 (`RiskBasedDCA.ts`)

**核心逻辑**:
```typescript
switch (riskLevel) {
  case 'LOW':      multiplier = 2.0;  // 加倍定投
  case 'MEDIUM':   multiplier = 1.0;  // 正常定投
  case 'HIGH':     multiplier = 0.5;  // 减半定投
  case 'CRITICAL': multiplier = 0.0;  // 停止定投
}
```

**风控逻辑复用**: 
- 将 `src/agents/risk_guardian.ts` 中的风险评估逻辑抽离为独立函数
- 在回测和实时系统中共享

**关键规则**:
1. RSI > 80 → CRITICAL
2. RSI > 70 → HIGH
3. 价格 < MA200 * 0.9 → HIGH
4. 周度波动 > 10% → HIGH
5. 情绪分数 > 85 → HIGH

---

#### 2.3 策略 B: 简单定投 (`SimpleDCA.ts`)

**核心逻辑**: 每周固定投入 `weeklyBudget`，无条件执行

```typescript
decide(context: StrategyContext): TradeDecision {
  return {
    action: 'BUY',
    amount: this.weeklyBudget,
    reason: '固定每周定投'
  };
}
```

---

#### 2.4 策略 C: 一次性买入 (`LumpSum.ts`)

**核心逻辑**: 在回测开始时一次性投入全部资金

```typescript
decide(context: StrategyContext): TradeDecision {
  if (!this.hasInvested && context.portfolio.cash > 0) {
    this.hasInvested = true;
    return {
      action: 'BUY',
      amount: context.portfolio.cash,
      reason: '一次性全额买入'
    };
  }
  return { action: 'HOLD', amount: 0, reason: '已完成投资' };
}
```

---

#### 2.5 回测引擎 (`BacktestEngine.ts`)

**核心流程**:
```
1. 获取历史数据 (DataProvider.getHistoricalData)
2. 初始化投资组合 (cash, shares)
3. 按周遍历 (每7天一次决策)
   - 计算当前指标 (DataProvider.calculateMetricsAt)
   - 策略决策 (strategy.decide)
   - 执行交易 (更新 cash/shares)
   - 记录组合价值
4. 计算性能指标
   - 总收益率
   - 年化收益率
   - 最大回撤
   - 夏普比率
```

**回测结果接口**:
```typescript
export interface BacktestResult {
  strategy: string;
  startDate: Date;
  endDate: Date;
  initialCash: number;
  finalValue: number;
  totalReturn: number;        // 总收益率 %
  annualizedReturn: number;   // 年化收益率 %
  maxDrawdown: number;        // 最大回撤 %
  sharpeRatio: number;        // 夏普比率
  totalInvested: number;      // 总投入金额
  trades: TradeRecord[];      // 交易记录
}
```

**性能指标计算**:

- **年化收益率**:
  ```
  annualizedReturn = ((finalValue / initialCash) ^ (365 / days)) - 1
  ```

- **最大回撤**:
  ```
  maxDrawdown = max((peak - trough) / peak)
  ```

- **夏普比率**:
  ```
  sharpeRatio = (平均收益率 - 无风险利率) / 收益率标准差
  ```

---

#### 2.6 报告生成器 (`ReportGenerator.ts`)

**输出内容**:
1. **策略对比总览表** (Markdown Table)
   - 总收益率、年化收益、最大回撤、夏普比率、总投入、最终价值

2. **最优策略推荐**
   - 综合考虑年化收益和夏普比率

3. **各策略详细分析**
   - 投资概况
   - 风险指标
   - 交易统计

4. **风险提示**

**报告示例**:
```markdown
# 📊 QQQ 回测分析报告

生成时间: 2025-12-28 21:30:00
回测区间: 2022-01-01 至 2024-12-28

## 📈 策略表现对比

| 策略 | 总收益率 | 年化收益 | 最大回撤 | 夏普比率 | 总投入 | 最终价值 |
|------|----------|----------|----------|----------|--------|----------|
| 风险分级定投 | 28.50% | 9.12% | -18.20% | 1.35 | $76,000 | $97,660 |
| 简单定投 | 22.30% | 7.15% | -22.50% | 1.08 | $78,000 | $95,394 |
| 一次性买入 | 31.20% | 9.95% | -28.30% | 0.92 | $26,000 | $34,112 |

## 🏆 推荐策略

**风险分级定投** 表现最优

- ✅ 总收益: 28.50%
- ✅ 风险调整后收益(夏普比率): 1.35
- ✅ 最大回撤控制: -18.20%
```

---

#### 2.7 回测 CLI (`src/backtest/cli.ts`)

**命令参数**:
```bash
npm run backtest [options]

Options:
  -t, --ticker <symbol>    股票代码 (默认: QQQ)
  -s, --start <date>       开始日期 YYYY-MM-DD (默认: 2022-01-01)
  -e, --end <date>         结束日期 YYYY-MM-DD (默认: 今天)
  -b, --budget <amount>    每周定投金额 (默认: 500)
  -i, --initial <amount>   初始资金 (默认: 26000)
```

**使用示例**:
```bash
# 默认参数
npm run backtest

# 自定义时间范围
npm run backtest -- --start 2020-03-01 --end 2023-12-31

# 自定义投资额度
npm run backtest -- --budget 1000 --initial 52000

# 回测其他标的
npm run backtest -- --ticker SPY
```

**执行流程**:
1. 解析命令行参数
2. 创建 3 个策略实例
3. 依次运行回测
4. 生成 Markdown 报告
5. 保存到 `reports/backtests/backtest_{ticker}_{startDate}-{endDate}.md`
6. 输出到终端

---

## 🔧 实施计划

### 阶段 1: 数据层重构 (1-2天)
- [ ] 创建 `src/data/indicators.ts`
- [ ] 创建 `src/data/YahooDataSource.ts`
- [ ] 创建 `src/data/DataProvider.ts`
- [ ] 重构 `src/tools/market_data.ts`
- [ ] 测试现有周报生成流程

### 阶段 2: 回测核心 (2-3天)
- [ ] 实现 `BaseStrategy.ts`
- [ ] 抽离风控逻辑为独立函数
- [ ] 实现 `RiskBasedDCAStrategy.ts`
- [ ] 实现 `SimpleDCAStrategy.ts`
- [ ] 实现 `LumpSumStrategy.ts`
- [ ] 实现 `BacktestEngine.ts`

### 阶段 3: 报告与CLI (1天)
- [ ] 实现 `ReportGenerator.ts`
- [ ] 实现 `cli.ts`
- [ ] 添加 `package.json` 脚本

### 阶段 4: 测试与优化 (1-2天)
- [ ] 端到端测试
- [ ] 性能指标验证
- [ ] 边界情况处理
- [ ] 文档更新

**预计总工时**: 5-8天

---

## ⚠️ 注意事项

### 技术债务
- **风控逻辑重构**: 需要将 `risk_guardian.ts` 中的评估逻辑抽离为独立函数，避免代码重复

### 潜在风险
1. **数据质量**: Yahoo Finance API 可能返回不完整数据（节假日、停牌）
2. **性能**: 长时间范围回测可能较慢，需考虑进度提示
3. **策略复杂度**: 当前风险分级逻辑较简单，未来可能需要更复杂的规则

### 未来扩展
- [ ] 支持更多股票/ETF
- [ ] 支持自定义策略参数（如 RSI 阈值）
- [ ] 参数优化功能（网格搜索最优参数）
- [ ] 蒙特卡洛模拟
- [ ] Web UI 展示回测结果

---

## 📚 参考资料

### 相关文档
- [README.md](../README.md) - 项目总览
- [ARCHITECTURE.md](./ARCHITECTURE.md) - 系统架构
- [SUMMARY.md](./SUMMARY.md) - 项目总结

### 技术指标
- **RSI**: https://www.investopedia.com/terms/r/rsi.asp
- **移动平均线**: https://www.investopedia.com/terms/m/movingaverage.asp
- **夏普比率**: https://www.investopedia.com/terms/s/sharperatio.asp

### 策略参考
- **Dollar-Cost Averaging**: https://www.investopedia.com/terms/d/dollarcostaveraging.asp
- **Lump Sum Investing**: https://www.investopedia.com/articles/stocks/08/lump-sum-investing.asp

---

**文档版本**: v1.0  
**最后更新**: 2025-12-28  
**设计者**: AI Assistant with User Collaboration
