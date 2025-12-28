import { BaseStrategy, TradeDecision, StrategyContext } from './BaseStrategy.js';

/**
 * 简单定投策略 (Dollar-Cost Averaging)
 * 每周固定金额买入，不考虑市场状况
 */
export class SimpleDCAStrategy extends BaseStrategy {
  
  decide(context: StrategyContext): TradeDecision {
    return {
      action: 'BUY',
      amount: this.weeklyBudget,
      reason: '固定每周定投'
    };
  }
  
  getDescription(): string {
    return `简单定投(DCA)：每周固定投入 $${this.weeklyBudget}，不考虑市场波动`;
  }
}
