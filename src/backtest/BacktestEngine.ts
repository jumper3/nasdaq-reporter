import { DataProvider } from '../data/DataProvider.js';
import { BaseStrategy, StrategyContext } from './strategies/BaseStrategy.js';
import { HistoricalDataPoint } from '../data/YahooDataSource.js';
import { calculateReturns, calculateStandardDeviation } from '../data/indicators.js';
import { differenceInDays } from 'date-fns';

/**
 * 交易记录接口
 */
export interface TradeRecord {
  date: Date;
  action: 'BUY' | 'SELL' | 'HOLD';
  price: number;
  shares: number;
  amount: number;
  reason: string;
}

/**
 * 回测结果接口
 */
export interface BacktestResult {
  strategy: string;
  ticker: string;
  startDate: Date;
  endDate: Date;
  initialCash: number;
  finalValue: number;
  finalCash: number;
  finalShares: number;
  totalReturn: number;        // 总收益率 %
  annualizedReturn: number;   // 年化收益率 %
  maxDrawdown: number;        // 最大回撤 %
  sharpeRatio: number;        // 夏普比率
  totalInvested: number;      // 总投入金额
  trades: TradeRecord[];      // 交易记录
  portfolioHistory: Array<{date: Date, value: number}>;  // 组合价值历史
}

/**
 * 回测引擎
 * 负责执行回测逻辑并计算性能指标
 */
export class BacktestEngine {
  constructor(private dataProvider: DataProvider) {}
  
  /**
   * 运行回测
   * @param ticker 股票代码
   * @param strategy 交易策略
   * @param startDate 开始日期
   * @param endDate 结束日期
   * @param initialCash 初始资金
   * @returns 回测结果
   */
  async run(
    ticker: string,
    strategy: BaseStrategy,
    startDate: Date,
    endDate: Date,
    initialCash: number
  ): Promise<BacktestResult> {
    console.log(`\n▶️  回测策略: ${strategy.name}`);
    console.log(`   时间范围: ${startDate.toISOString().split('T')[0]} 至 ${endDate.toISOString().split('T')[0]}`);
    
    // 调用策略初始化回调
    strategy.onBacktestStart?.();
    
    // 1. 获取历史数据（包含额外的200天用于计算指标）
    const historicalData = await this.dataProvider.getHistoricalData(
      ticker,
      startDate,
      endDate
    );
    
    // 找到实际开始日期的索引
    let actualStartIndex = -1;
    for (let i = 0; i < historicalData.length; i++) {
      if (historicalData[i].date >= startDate && i >= 200) {
        actualStartIndex = i;
        break;
      }
    }
    
    if (actualStartIndex === -1) {
      throw new Error(`历史数据不足，需要开始日期前至少200天的数据用于计算技术指标`);
    }
    
    console.log(`   数据准备: 共${historicalData.length}天数据，从第${actualStartIndex}天开始回测\n`);
    
    // 2. 初始化投资组合
    let cash = initialCash;
    let shares = 0;
    const trades: TradeRecord[] = [];
    const portfolioHistory: Array<{date: Date, value: number}> = [];
    
    let weekNumber = 0;
    let lastTradeIndex = actualStartIndex;
    
    // 3. 按周遍历（每7天一次决策）
    for (let i = actualStartIndex; i < historicalData.length; i += 7) {
      const dataPoint = historicalData[Math.min(i, historicalData.length - 1)];
      const metrics = this.dataProvider.calculateMetricsAt(historicalData, i);
      
      weekNumber++;
      
      // 构建策略上下文
      const context: StrategyContext = {
        currentDate: dataPoint.date,
        currentPrice: dataPoint.close,
        metrics,
        portfolio: {
          cash,
          shares,
          totalValue: cash + shares * dataPoint.close
        },
        weekNumber
      };
      
      // 4. 策略决策
      const decision = strategy.decide(context);
      
      // 5. 执行交易
      if (decision.action === 'BUY' && decision.amount > 0 && cash >= decision.amount) {
        const sharesToBuy = decision.amount / dataPoint.close;
        shares += sharesToBuy;
        cash -= decision.amount;
        
        trades.push({
          date: dataPoint.date,
          action: 'BUY',
          price: dataPoint.close,
          shares: sharesToBuy,
          amount: decision.amount,
          reason: decision.reason
        });
        
        lastTradeIndex = i;
      } else if (decision.action === 'SELL' && decision.amount > 0 && shares > 0) {
        const sharesToSell = Math.min(shares, decision.amount / dataPoint.close);
        const saleAmount = sharesToSell * dataPoint.close;
        shares -= sharesToSell;
        cash += saleAmount;
        
        trades.push({
          date: dataPoint.date,
          action: 'SELL',
          price: dataPoint.close,
          shares: sharesToSell,
          amount: saleAmount,
          reason: decision.reason
        });
      }
      
      // 6. 记录组合价值
      const currentValue = cash + shares * dataPoint.close;
      portfolioHistory.push({
        date: dataPoint.date,
        value: currentValue
      });
    }
    
    // 调用策略结束回调
    strategy.onBacktestEnd?.();
    
    // 7. 计算最终指标
    const finalDataPoint = historicalData[historicalData.length - 1];
    const finalValue = cash + shares * finalDataPoint.close;
    const totalInvested = trades
      .filter(t => t.action === 'BUY')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const totalReturn = ((finalValue - initialCash) / initialCash) * 100;
    const annualizedReturn = this.calculateAnnualizedReturn(
      initialCash,
      finalValue,
      startDate,
      endDate
    );
    const maxDrawdown = this.calculateMaxDrawdown(portfolioHistory);
    const sharpeRatio = this.calculateSharpeRatio(portfolioHistory);
    
    console.log(`   ✅ 完成 - 总收益: ${totalReturn.toFixed(2)}%, 年化: ${annualizedReturn.toFixed(2)}%`);
    
    return {
      strategy: strategy.name,
      ticker,
      startDate,
      endDate,
      initialCash,
      finalValue,
      finalCash: cash,
      finalShares: shares,
      totalReturn,
      annualizedReturn,
      maxDrawdown,
      sharpeRatio,
      totalInvested,
      trades,
      portfolioHistory
    };
  }
  
  /**
   * 计算年化收益率
   */
  private calculateAnnualizedReturn(
    initialValue: number,
    finalValue: number,
    startDate: Date,
    endDate: Date
  ): number {
    const days = differenceInDays(endDate, startDate);
    const years = days / 365;
    
    if (years === 0 || initialValue === 0) {
      return 0;
    }
    
    const totalReturn = finalValue / initialValue;
    const annualized = (Math.pow(totalReturn, 1 / years) - 1) * 100;
    
    return parseFloat(annualized.toFixed(2));
  }
  
  /**
   * 计算最大回撤
   */
  private calculateMaxDrawdown(
    portfolioHistory: Array<{date: Date, value: number}>
  ): number {
    if (portfolioHistory.length === 0) {
      return 0;
    }
    
    let maxDrawdown = 0;
    let peak = portfolioHistory[0].value;
    
    for (const point of portfolioHistory) {
      if (point.value > peak) {
        peak = point.value;
      }
      
      const drawdown = ((peak - point.value) / peak) * 100;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    }
    
    return parseFloat(maxDrawdown.toFixed(2));
  }
  
  /**
   * 计算夏普比率
   * 假设无风险利率为 2%
   */
  private calculateSharpeRatio(
    portfolioHistory: Array<{date: Date, value: number}>
  ): number {
    if (portfolioHistory.length < 2) {
      return 0;
    }
    
    // 计算周收益率
    const weeklyReturns: number[] = [];
    for (let i = 1; i < portfolioHistory.length; i++) {
      const returnPct = (portfolioHistory[i].value - portfolioHistory[i - 1].value) / 
                       portfolioHistory[i - 1].value;
      weeklyReturns.push(returnPct);
    }
    
    if (weeklyReturns.length === 0) {
      return 0;
    }
    
    // 计算平均周收益率和标准差
    const avgWeeklyReturn = weeklyReturns.reduce((sum, r) => sum + r, 0) / weeklyReturns.length;
    const stdDev = calculateStandardDeviation(weeklyReturns);
    
    if (stdDev === 0) {
      return 0;
    }
    
    // 无风险利率（年化2% 转换为周利率）
    const riskFreeRate = 0.02 / 52;
    
    // 夏普比率 = (平均收益 - 无风险利率) / 标准差
    // 年化：乘以 sqrt(52)
    const sharpe = ((avgWeeklyReturn - riskFreeRate) / stdDev) * Math.sqrt(52);
    
    return parseFloat(sharpe.toFixed(2));
  }
}
