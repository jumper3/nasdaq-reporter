import { AgentState } from '../types/state.js';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { HumanMessage, AIMessage } from '@langchain/core/messages';
import { formatMarketData } from '../tools/market_data.js';
import dotenv from 'dotenv';
import { CONFIG } from '../config.js';

dotenv.config();

/**
 * Investment Advisor Agent
 * 职责：基于所有分析结果生成最终的投资建议报告
 * 
 * @param state 当前状态
 * @returns 更新后的状态
 */
export async function investmentAdvisor(state: AgentState): Promise<Partial<AgentState>> {
  console.log('\n=== Investment Advisor Agent ===');
  console.log('生成投资建议报告...\n');

  if (!state.marketData || !state.riskLevel) {
    throw new Error('缺少必要数据，无法生成投资建议');
  }

  const { marketData, newsSummary, sentimentScore, riskLevel } = state;

  try {
    // 初始化 Google Gemini 模型
    const model = new ChatGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_API_KEY,
      model: CONFIG.GEMINI.MODEL_NAME,
      temperature: CONFIG.GEMINI.TEMPERATURE_ADVISOR,
    });

    // 构建系统提示词
    const systemPrompt = `你是用户的私人理财顾问，专注于纳斯达克100指数（QQQ）的定投策略。

你的任务是根据市场分析和风险评估，为用户生成一份清晰、可操作的周度投资建议报告。

**策略核心原则**：
1. CRITICAL 风险等级：停止定投，甚至考虑止盈/减仓
2. HIGH 风险等级：减半定投金额，保持谨慎
3. MEDIUM 风险等级：正常定投，维持计划
4. LOW 风险等级（且基本面良好）：可考虑加倍定投

**报告要求**：
- 使用 Markdown 格式
- 语气专业但易懂
- 包含明确的操作建议和理由
- 必须包含风险提示

**报告结构**：
1. 📊 市场现状（简要总结当前市场状况）
2. 🎯 本周操作建议（明确的买入/持有/减仓建议及金额建议）
3. ⚠️ 风险提示（基于风险等级的具体警告）
4. 📈 后市展望（简要说明未来可能的趋势）

请生成一份完整的投资建议报告。`;

    const dataPrompt = `
当前数据汇总：

${formatMarketData(marketData)}

风险等级：${riskLevel}
市场情绪分数：${sentimentScore !== undefined ? `${sentimentScore}/100` : '未评估'}

市场新闻摘要：
${newsSummary}

请根据以上信息生成本周的投资建议报告。`;

    console.log('正在调用 LLM 生成报告...');

    // 调用模型生成报告
    const response = await model.invoke([
      new HumanMessage(systemPrompt),
      new HumanMessage(dataPrompt)
    ]);

    let finalReport = response.content.toString();

    // 如果响应不包含 Markdown 格式，添加基本结构
    if (!finalReport.includes('#')) {
      finalReport = generateFallbackReport(marketData, riskLevel, sentimentScore, newsSummary);
    }

    // 添加报告元数据
    const reportWithMetadata = `# 纳斯达克100定投策略 - 周度报告
生成时间：${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}

---

${finalReport}

---

*本报告由 AI 生成，仅供参考，不构成投资建议。投资有风险，入市需谨慎。*
`;

    console.log('\n✅ 报告生成完成！');

    // 添加消息到历史记录
    const newMessages = [
      new AIMessage({
        content: 'Investment Advisor 已生成完整的投资建议报告。'
      })
    ];

    return {
      finalReport: reportWithMetadata,
      messages: [...state.messages, ...newMessages]
    };

  } catch (error) {
    console.error('❌ Investment Advisor 出错:', error);
    
    // 发生错误时，使用备用报告生成器
    const fallbackReport = generateFallbackReport(marketData, riskLevel, sentimentScore, newsSummary);
    
    const reportWithMetadata = `# 纳斯达克100定投策略 - 周度报告（备用模式）
生成时间：${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}

*注意：由于 AI 服务暂时不可用，本报告由规则引擎生成*

---

${fallbackReport}

---

*本报告由规则引擎生成，仅供参考，不构成投资建议。投资有风险，入市需谨慎。*
`;

    const errorMessage = new AIMessage({
      content: `Investment Advisor 使用备用报告生成器（LLM 调用失败）`
    });

    return {
      finalReport: reportWithMetadata,
      messages: [...state.messages, errorMessage]
    };
  }
}

/**
 * 生成备用投资建议报告（当 LLM 不可用时）
 */
function generateFallbackReport(
  marketData: NonNullable<AgentState['marketData']>,
  riskLevel: NonNullable<AgentState['riskLevel']>,
  sentimentScore: number | undefined,
  newsSummary: string | undefined
): string {
  const priceVsMA = ((marketData.currentPrice / marketData.ma_200 - 1) * 100).toFixed(2);
  const isPriceBelowMA = marketData.currentPrice < marketData.ma_200;
  
  let report = `## 📊 市场现状\n\n`;
  report += `当前 QQQ 价格为 $${marketData.currentPrice}，`;
  report += isPriceBelowMA 
    ? `低于200日移动平均线 $${marketData.ma_200}（${priceVsMA}%），显示熊市趋势。\n\n`
    : `高于200日移动平均线 $${marketData.ma_200}（+${priceVsMA}%），显示牛市趋势。\n\n`;
  
  report += `RSI(14) 为 ${marketData.rsi_14}，`;
  if (marketData.rsi_14 > 70) {
    report += `处于超买区间，市场可能存在回调压力。\n`;
  } else if (marketData.rsi_14 < 30) {
    report += `处于超卖区间，可能接近阶段性底部。\n`;
  } else {
    report += `处于中性区间。\n`;
  }
  
  report += `本周涨跌幅为 ${marketData.price_change_1w > 0 ? '+' : ''}${marketData.price_change_1w}%。\n\n`;

  // 操作建议
  report += `## 🎯 本周操作建议\n\n`;
  report += `**风险等级**: ${getRiskLevelEmoji(riskLevel)} ${riskLevel}\n\n`;
  
  const advice = getInvestmentAdvice(riskLevel, marketData, sentimentScore);
  report += advice;

  // 风险提示
  report += `\n## ⚠️ 风险提示\n\n`;
  const warnings = getRiskWarnings(riskLevel, marketData);
  report += warnings;

  // 后市展望
  report += `\n## 📈 后市展望\n\n`;
  const outlook = getMarketOutlook(marketData, sentimentScore);
  report += outlook;

  return report;
}

/**
 * 根据风险等级获取投资建议
 */
function getInvestmentAdvice(
  riskLevel: AgentState['riskLevel'],
  marketData: NonNullable<AgentState['marketData']>,
  sentimentScore?: number
): string {
  switch (riskLevel) {
    case 'CRITICAL':
      return `**建议：🛑 停止定投，考虑减仓**

市场处于极高风险状态。建议：
- 暂停本周定投
- 评估现有持仓，考虑减仓 20-30%
- 保持现金观望，等待风险释放
- 设置止损位，保护已有收益`;

    case 'HIGH':
      return `**建议：⚠️ 减半定投，保持谨慎**

市场风险偏高。建议：
- 本周定投金额减半（如原计划 $1000，建议 $500）
- 不建议增加仓位
- 密切关注市场波动
- 做好进一步回调的心理准备`;

    case 'MEDIUM':
      return `**建议：✅ 正常定投，维持计划**

市场处于正常波动范围。建议：
- 按原定计划执行定投（如 $1000）
- 保持投资纪律，不要情绪化操作
- 继续观察市场变化
- 维持长期投资策略`;

    case 'LOW':
      // 额外检查基本面是否良好
      const fundamentalsGood = marketData.currentPrice > marketData.ma_200 
        && marketData.rsi_14 >= 30 && marketData.rsi_14 <= 60
        && (sentimentScore === undefined || (sentimentScore >= 40 && sentimentScore <= 70));
      
      if (fundamentalsGood) {
        return `**建议：🚀 考虑加倍定投**

市场状态健康，风险较低。建议：
- 本周可考虑加倍定投（如原计划 $1000，可投 $1500-2000）
- 当前是较好的建仓/加仓时机
- 技术面和基本面均显示良好信号
- 保持长期持有心态`;
      } else {
        return `**建议：✅ 正常定投**

风险等级较低。建议：
- 按原定计划执行定投
- 虽然风险较低，但仍需谨慎观察
- 保持投资纪律`;
      }

    default:
      return `**建议：✅ 正常定投**`;
  }
}

/**
 * 获取风险警告
 */
function getRiskWarnings(
  riskLevel: AgentState['riskLevel'],
  marketData: NonNullable<AgentState['marketData']>
): string {
  const warnings: string[] = [];

  if (marketData.rsi_14 > 70) {
    warnings.push('- 📊 RSI 超买：市场可能面临技术性回调');
  }
  
  if (marketData.currentPrice < marketData.ma_200 * 0.95) {
    warnings.push('- 📉 趋势偏弱：价格明显低于长期均线，熊市风险');
  }
  
  if (Math.abs(marketData.price_change_1w) > 5) {
    warnings.push('- 🌊 波动加剧：市场波动性增大，注意风险管理');
  }

  if (riskLevel === 'CRITICAL' || riskLevel === 'HIGH') {
    warnings.push('- ⚡ 高风险环境：建议优先保护本金，避免追涨杀跌');
  }

  warnings.push('- 💡 定投建议：本报告仅供参考，请结合个人财务状况决策');

  return warnings.join('\n');
}

/**
 * 获取后市展望
 */
function getMarketOutlook(
  marketData: NonNullable<AgentState['marketData']>,
  sentimentScore?: number
): string {
  let outlook = '';

  // 基于趋势
  if (marketData.currentPrice > marketData.ma_200) {
    outlook += '技术面显示牛市格局仍在，长期趋势向上。';
  } else {
    outlook += '技术面显示市场处于调整阶段，需要时间修复。';
  }

  // 基于 RSI
  if (marketData.rsi_14 > 70) {
    outlook += '短期内可能面临技术性回调压力，建议耐心等待更好的买入时机。';
  } else if (marketData.rsi_14 < 30) {
    outlook += '短期超卖状态可能孕育反弹机会，但需确认市场企稳。';
  } else {
    outlook += '短期技术指标处于中性，关注基本面变化。';
  }

  // 基于情绪
  if (sentimentScore !== undefined) {
    if (sentimentScore > 70) {
      outlook += '市场情绪偏热，注意防范非理性繁荣风险。';
    } else if (sentimentScore < 30) {
      outlook += '市场情绪悲观，可能为长期投资者提供机会。';
    }
  }

  outlook += '\n\n建议继续关注美联储政策动向、科技股财报表现和宏观经济数据。';

  return outlook;
}

/**
 * 获取风险等级对应的 emoji
 */
function getRiskLevelEmoji(level: AgentState['riskLevel']): string {
  const emojiMap = {
    'LOW': '🟢',
    'MEDIUM': '🟡',
    'HIGH': '🟠',
    'CRITICAL': '🔴'
  };
  return emojiMap[level || 'MEDIUM'];
}
