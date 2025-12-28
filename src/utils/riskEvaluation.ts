import { MarketData, RiskLevel } from '../types/state.js';

/**
 * 风险评估结果接口
 */
export interface RiskAssessment {
  riskLevel: RiskLevel;
  riskFactors: string[];
  warnings: string[];
}

/**
 * 评估市场风险等级
 * 这个函数被 risk_guardian.ts 和回测策略共享
 * 
 * @param marketData 市场数据
 * @param sentimentScore 市场情绪分数（可选）
 * @returns 风险评估结果
 */
export function evaluateRisk(
  marketData: MarketData,
  sentimentScore?: number
): RiskAssessment {
  let riskLevel: RiskLevel = 'MEDIUM';
  const riskFactors: string[] = [];
  const warnings: string[] = [];

  // 规则 1: RSI 极端值检查
  if (marketData.rsi_14 > 80) {
    riskLevel = 'CRITICAL';
    riskFactors.push('RSI 严重超买 (>80)');
    warnings.push('⚠️ CRITICAL: RSI 处于极度超买区间，市场可能面临剧烈回调');
  } else if (marketData.rsi_14 > 70) {
    riskLevel = 'HIGH';
    riskFactors.push('RSI 超买 (>70)');
    warnings.push('⚠️ 警告: RSI 显示超买状态，建议谨慎');
  } else if (marketData.rsi_14 < 20) {
    riskFactors.push('RSI 严重超卖 (<20)');
    warnings.push('📊 注意: RSI 极度超卖，可能是买入机会');
  } else if (marketData.rsi_14 < 30) {
    riskFactors.push('RSI 超卖 (<30)');
    warnings.push('📊 RSI 显示超卖状态，可能接近底部');
  }

  // 规则 2: 价格相对 200 日均线的位置
  const priceVsMA200Pct = ((marketData.currentPrice / marketData.ma_200) - 1) * 100;

  if (marketData.currentPrice < marketData.ma_200 * 0.90) {
    // 价格低于 200MA 10% 以上
    if (riskLevel !== 'CRITICAL') {
      riskLevel = 'HIGH';
    }
    riskFactors.push('价格远低于 200 日均线 (<90%)');
    warnings.push('⚠️ 市场处于明显熊市趋势，价格大幅低于长期均线');
  } else if (marketData.currentPrice < marketData.ma_200 * 0.95) {
    // 价格低于 200MA 5-10%
    if (riskLevel !== 'CRITICAL' && riskLevel !== 'HIGH') {
      riskLevel = 'MEDIUM';
    }
    riskFactors.push('价格低于 200 日均线 (90-95%)');
    warnings.push('📉 价格低于长期均线，市场趋势偏弱');
  } else if (marketData.currentPrice > marketData.ma_200 * 1.15) {
    // 价格高于 200MA 15% 以上
    if (riskLevel !== 'CRITICAL') {
      riskLevel = 'HIGH';
    }
    riskFactors.push('价格远高于 200 日均线 (>115%)');
    warnings.push('⚠️ 价格大幅偏离均线，可能存在泡沫风险');
  }

  // 规则 3: 周度波动检查
  if (Math.abs(marketData.price_change_1w) > 10) {
    if (riskLevel !== 'CRITICAL') {
      riskLevel = 'HIGH';
    }
    riskFactors.push(`周度剧烈波动 (${marketData.price_change_1w > 0 ? '+' : ''}${marketData.price_change_1w}%)`);
    warnings.push('⚠️ 市场波动剧烈，建议降低仓位或等待市场稳定');
  } else if (Math.abs(marketData.price_change_1w) > 5) {
    riskFactors.push(`周度波动较大 (${marketData.price_change_1w > 0 ? '+' : ''}${marketData.price_change_1w}%)`);
  }

  // 规则 4: 情绪分数检查（如果可用）
  if (sentimentScore !== undefined) {
    if (sentimentScore > 85) {
      if (riskLevel !== 'CRITICAL') {
        riskLevel = 'HIGH';
      }
      riskFactors.push('市场情绪极度贪婪');
      warnings.push('⚠️ 市场情绪过热，投资者过度乐观');
    } else if (sentimentScore < 15) {
      riskFactors.push('市场情绪极度恐惧');
      warnings.push('📊 市场情绪极度悲观，可能存在买入机会');
    }
  }

  // 规则 5: 综合评估 - 如果没有明显风险因素，可以降低风险等级
  if (riskFactors.length === 0 && riskLevel === 'MEDIUM') {
    // 检查是否是理想的买入环境
    if (
      marketData.rsi_14 >= 30 && marketData.rsi_14 <= 60 &&
      marketData.currentPrice >= marketData.ma_200 &&
      Math.abs(marketData.price_change_1w) < 3 &&
      (sentimentScore === undefined || (sentimentScore >= 40 && sentimentScore <= 70))
    ) {
      riskLevel = 'LOW';
      warnings.push('✅ 市场状态健康，技术指标良好');
    }
  }

  return {
    riskLevel,
    riskFactors,
    warnings
  };
}
