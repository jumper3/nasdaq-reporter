import { AgentState, RiskLevel } from '../types/state.js';
import { HumanMessage } from '@langchain/core/messages';

/**
 * Risk Guardian Agent
 * 职责：纯代码风控层，基于硬性规则评估风险等级
 * 
 * 这是一个非 LLM 节点，使用确定性逻辑来保护用户免受极端市场条件的影响
 * 
 * @param state 当前状态
 * @returns 更新后的状态
 */
export async function riskGuardian(state: AgentState): Promise<Partial<AgentState>> {
  console.log('\n=== Risk Guardian Agent ===');
  console.log('执行风险评估...\n');

  if (!state.marketData) {
    throw new Error('市场数据未收集，无法进行风险评估');
  }

  const { marketData, sentimentScore } = state;
  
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

  // 构建风险报告
  const riskReport = generateRiskReport(riskLevel, riskFactors, warnings, marketData, sentimentScore);

  console.log(`风险等级: ${riskLevel}`);
  console.log(`风险因素数量: ${riskFactors.length}`);
  if (warnings.length > 0) {
    console.log('警告信息:');
    warnings.forEach(w => console.log(`  ${w}`));
  }

  // 添加消息到历史记录
  const newMessages = [
    new HumanMessage({
      content: `Risk Guardian 完成风险评估：

风险等级: ${riskLevel}
风险因素: ${riskFactors.length > 0 ? riskFactors.join('; ') : '无重大风险因素'}

${riskReport}`
    })
  ];

  return {
    riskLevel,
    messages: [...state.messages, ...newMessages]
  };
}

/**
 * 生成详细的风险报告
 */
function generateRiskReport(
  riskLevel: RiskLevel,
  riskFactors: string[],
  warnings: string[],
  marketData: NonNullable<AgentState['marketData']>,
  sentimentScore?: number
): string {
  let report = `## 风险评估报告\n\n`;
  report += `**风险等级**: ${getRiskLevelEmoji(riskLevel)} ${riskLevel}\n\n`;

  // 技术指标快照
  report += `### 技术指标\n`;
  report += `- RSI(14): ${marketData.rsi_14} ${getRSIStatus(marketData.rsi_14)}\n`;
  report += `- 价格 vs MA(200): ${((marketData.currentPrice / marketData.ma_200 - 1) * 100).toFixed(2)}% ${getTrendStatus(marketData.currentPrice, marketData.ma_200)}\n`;
  report += `- 周涨跌幅: ${marketData.price_change_1w > 0 ? '+' : ''}${marketData.price_change_1w}%\n`;
  if (sentimentScore !== undefined) {
    report += `- 市场情绪: ${sentimentScore}/100 ${getSentimentStatus(sentimentScore)}\n`;
  }
  report += `\n`;

  // 风险因素
  if (riskFactors.length > 0) {
    report += `### 识别的风险因素\n`;
    riskFactors.forEach((factor, index) => {
      report += `${index + 1}. ${factor}\n`;
    });
    report += `\n`;
  }

  // 警告信息
  if (warnings.length > 0) {
    report += `### 风险提示\n`;
    warnings.forEach(warning => {
      report += `${warning}\n`;
    });
    report += `\n`;
  }

  return report;
}

/**
 * 获取风险等级对应的 emoji
 */
function getRiskLevelEmoji(level: RiskLevel): string {
  const emojiMap: Record<RiskLevel, string> = {
    'LOW': '🟢',
    'MEDIUM': '🟡',
    'HIGH': '🟠',
    'CRITICAL': '🔴'
  };
  return emojiMap[level];
}

/**
 * 获取 RSI 状态描述
 */
function getRSIStatus(rsi: number): string {
  if (rsi > 80) return '🔴 严重超买';
  if (rsi > 70) return '🟠 超买';
  if (rsi < 20) return '🟢 严重超卖';
  if (rsi < 30) return '🟡 超卖';
  return '⚪ 中性';
}

/**
 * 获取趋势状态描述
 */
function getTrendStatus(price: number, ma200: number): string {
  const diff = (price / ma200 - 1) * 100;
  if (diff > 15) return '🔴 严重偏离';
  if (diff > 5) return '🟢 强势上涨';
  if (diff > 0) return '🟢 牛市趋势';
  if (diff > -5) return '🟠 弱势';
  return '🔴 熊市趋势';
}

/**
 * 获取情绪状态描述
 */
function getSentimentStatus(score: number): string {
  if (score > 85) return '🔴 极度贪婪';
  if (score > 70) return '🟠 贪婪';
  if (score > 55) return '🟢 乐观';
  if (score > 45) return '⚪ 中性';
  if (score > 30) return '🟡 谨慎';
  if (score > 15) return '🟠 恐惧';
  return '🔴 极度恐惧';
}
