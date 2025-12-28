import { BaseStrategy, TradeDecision, StrategyContext } from './BaseStrategy.js';
import { evaluateRisk } from '../../utils/riskEvaluation.js';

/**
 * 风险分级定投策略
 * 根据市场风险等级动态调整定投金额
 */
export class RiskBasedDCAStrategy extends BaseStrategy {
  
  decide(context: StrategyContext): TradeDecision {
    // 使用共享的风险评估逻辑
    const assessment = evaluateRisk(context.metrics);
    const { riskLevel } = assessment;
    
    let multiplier = 1.0;
    let reason = '';
    
    switch (riskLevel) {
      case 'LOW':
        multiplier = 2.0;  // 加倍定投
        reason = `市场健康(${context.metrics.rsi_14.toFixed(1)} RSI)，加倍投入`;
        break;
      case 'MEDIUM':
        multiplier = 1.0;  // 正常定投
        reason = `正常市场环境，维持定投`;
        break;
      case 'HIGH':
        multiplier = 0.5;  // 减半定投
        reason = `风险偏高(RSI ${context.metrics.rsi_14.toFixed(1)})，减半投入`;
        break;
      case 'CRITICAL':
        multiplier = 0.0;  // 停止定投
        reason = `极端风险，暂停定投`;
        break;
    }
    
    const amount = this.weeklyBudget * multiplier;
    
    return {
      action: amount > 0 ? 'BUY' : 'HOLD',
      amount,
      reason
    };
  }
  
  getDescription(): string {
    return `风险分级定投：根据RSI、MA200等指标动态调整定投金额(LOW=2x, MEDIUM=1x, HIGH=0.5x, CRITICAL=0x)，周预算$${this.weeklyBudget}`;
  }
}
