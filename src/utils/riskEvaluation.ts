import { MarketData, RiskLevel } from '../types/state.js';

/**
 * 风险评估结果
 */
export interface RiskAssessment {
  riskLevel: RiskLevel;
  riskFactors: string[];
  warnings: string[];
}

/**
 * 评估风险的输入参数
 */
export interface RiskMetrics {
  rsi_14: number;
  currentPrice: number;
  ma_200: number;
  price_change_1w: number;
  sentimentScore?: number;
}

/**
 * 统一的风险评估函数
 * 
 * 该函数封装了风控的核心规则逻辑，供 risk_guardian agent 和回测策略共同使用。
 * 
 * @param metrics 市场指标数据
 * @returns 风险评估结果
 */
export function evaluateRisk(metrics: RiskMetrics): RiskAssessment {
  let riskLevel: RiskLevel = 'MEDIUM';
  const riskFactors: string[] = [];
  const warnings: string[] = [];

  const { rsi_14, currentPrice, ma_200, price_change_1w, sentimentScore } = metrics;
  const priceVsMA200Pct = ((currentPrice / ma_200) - 1) * 100;

  // ====== 规则 1: RSI 极端值检查 ======
  if (rsi_14 > 80) {
    riskLevel = 'CRITICAL';
    riskFactors.push('RSI 严重超买 (>80)');
    warnings.push('⚠️ CRITICAL: RSI 处于极度超买区间，市场可能面临剧烈回调');
  } else if (rsi_14 > 70) {
    riskLevel = 'HIGH';
    riskFactors.push('RSI 超买 (>70)');
    warnings.push('⚠️ 警告: RSI 显示超买状态，建议谨慎');
  } else if (rsi_14 < 20) {
    riskFactors.push('RSI 严重超卖 (<20)');
    warnings.push('📊 注意: RSI 极度超卖，可能是买入机会');
  } else if (rsi_14 < 30) {
    riskFactors.push('RSI 超卖 (<30)');
    warnings.push('📊 RSI 显示超卖状态，可能接近底部');
  }

  // ====== 规则 2: 价格相对 200 日均线的位置 ======
  if (currentPrice < ma_200 * 0.90) {
    // 价格低于 200MA 10% 以上
    if (riskLevel !== 'CRITICAL') {
      riskLevel = 'HIGH';
    }
    riskFactors.push('价格远低于 200 日均线 (<90%)');
    warnings.push('⚠️ 市场处于明显熊市趋势，价格大幅低于长期均线');
  } else if (currentPrice < ma_200 * 0.95) {
    // 价格低于 200MA 5-10%
    if (riskLevel !== 'CRITICAL' && riskLevel !== 'HIGH') {
      riskLevel = 'MEDIUM';
    }
    riskFactors.push('价格低于 200 日均线 (90-95%)');
    warnings.push('📉 价格低于长期均线，市场趋势偏弱');
  } else if (currentPrice > ma_200 * 1.15) {
    // 价格高于 200MA 15% 以上
    if (riskLevel !== 'CRITICAL') {
      riskLevel = 'HIGH';
    }
    riskFactors.push('价格远高于 200 日均线 (>115%)');
    warnings.push('⚠️ 价格大幅偏离均线，可能存在泡沫风险');
  }

  // ====== 规则 3: 周度波动检查 ======
  if (Math.abs(price_change_1w) > 10) {
    if (riskLevel !== 'CRITICAL') {
      riskLevel = 'HIGH';
    }
    riskFactors.push(`周度剧烈波动 (${price_change_1w > 0 ? '+' : ''}${price_change_1w}%)`);
    warnings.push('⚠️ 市场波动剧烈，建议降低仓位或等待市场稳定');
  } else if (Math.abs(price_change_1w) > 5) {
    riskFactors.push(`周度波动较大 (${price_change_1w > 0 ? '+' : ''}${price_change_1w}%)`);
  }

  // ====== 规则 4: 情绪分数检查 ======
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

  // ====== 规则 5: 综合评估降级条件 ======
  // 条件一：无明显风险因素 + 健康市场环境 → LOW
  if (riskFactors.length === 0 && riskLevel === 'MEDIUM') {
    if (
      rsi_14 >= 30 && rsi_14 <= 60 &&
      currentPrice >= ma_200 &&
      Math.abs(price_change_1w) < 3 &&
      (sentimentScore === undefined || (sentimentScore >= 40 && sentimentScore <= 70))
    ) {
      riskLevel = 'LOW';
      warnings.push('✅ 市场状态健康，技术指标良好');
    }
  }

  // ====== 规则 6 (新增): RSI 超卖 + 趋势健康 → 买入机会 → LOW ======
  // 修复原有逻辑缺陷：超卖被识别为买入机会，但风险等级未降低
  if (rsi_14 < 30 && currentPrice >= ma_200) {
    // 超卖但价格仍在均线上方，说明是健康调整
    // 只有在没有更严重的风险因素时才降级
    if (riskLevel === 'MEDIUM' || riskLevel === 'HIGH') {
      // 检查是否有其他严重风险因素(排除超卖本身)
      const severeRiskFactors = riskFactors.filter(f => 
        !f.includes('超卖') && 
        !f.includes('恐惧')
      );
      if (severeRiskFactors.length === 0) {
        riskLevel = 'LOW';
        warnings.push('📊 RSI 超卖且价格在均线上方，可能是加仓机会');
      }
    }
  }

  // ====== 规则 7 (新增): MA200 "甜蜜区间" - 价格在均线上方 5-10% ======
  if (
    priceVsMA200Pct >= 5 && priceVsMA200Pct <= 10 &&
    rsi_14 >= 40 && rsi_14 <= 65 &&
    Math.abs(price_change_1w) < 3 &&
    riskLevel === 'MEDIUM'
  ) {
    riskLevel = 'LOW';
    warnings.push('✅ 价格处于 MA200 上方 5-10% 的健康区间');
  }

  return { riskLevel, riskFactors, warnings };
}

/**
 * 从 MarketData 对象创建 RiskMetrics
 */
export function marketDataToRiskMetrics(
  marketData: MarketData, 
  sentimentScore?: number
): RiskMetrics {
  return {
    rsi_14: marketData.rsi_14,
    currentPrice: marketData.currentPrice,
    ma_200: marketData.ma_200,
    price_change_1w: marketData.price_change_1w,
    sentimentScore
  };
}
