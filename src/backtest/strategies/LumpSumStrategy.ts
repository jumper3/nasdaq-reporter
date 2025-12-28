import { BaseStrategy, TradeDecision, StrategyContext } from './BaseStrategy.js';

/**
 * 一次性买入策略 (Lump Sum)
 * 在回测开始时一次性投入全部资金
 */
export class LumpSumStrategy extends BaseStrategy {
  private hasInvested = false;
  
  decide(context: StrategyContext): TradeDecision {
    if (!this.hasInvested && context.portfolio.cash > 0) {
      this.hasInvested = true;
      return {
        action: 'BUY',
        amount: context.portfolio.cash,
        reason: '一次性全额买入'
      };
    }
    
    return {
      action: 'HOLD',
      amount: 0,
      reason: '已完成投资，持有'
    };
  }
  
  getDescription(): string {
    return '一次性买入(Lump Sum)：回测开始时全额投入';
  }
  
  onBacktestStart(): void {
    this.hasInvested = false;  // 重置状态
  }
}
