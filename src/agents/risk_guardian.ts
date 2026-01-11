import { AgentState, RiskLevel } from '../types/state.js';
import { HumanMessage } from '@langchain/core/messages';
import { evaluateRisk, marketDataToRiskMetrics } from '../utils/riskEvaluation.js';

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
  
  // 使用共享的风险评估逻辑
  const metrics = marketDataToRiskMetrics(marketData, sentimentScore);
  const { riskLevel, riskFactors, warnings } = evaluateRisk(metrics);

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
