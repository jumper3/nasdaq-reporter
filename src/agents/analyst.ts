import { AgentState, AnalysisOutput } from '../types/state.js';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { HumanMessage, AIMessage } from '@langchain/core/messages';
import { z } from 'zod';
import dotenv from 'dotenv';
import { CONFIG } from '../config.js';

dotenv.config();

// 定义分析输出的 Zod schema
const AnalysisOutputSchema = z.object({
  sentimentScore: z.number().min(0).max(100).describe('市场情绪分数，0=极度恐惧，100=极度贪婪'),
  analysis: z.string().describe('简短的市场分析说明')
});

/**
 * Quantitative Analyst Agent
 * 职责：分析市场数据和新闻，评估市场情绪
 * 
 * @param state 当前状态
 * @returns 更新后的状态
 */
export async function quantitativeAnalyst(state: AgentState): Promise<Partial<AgentState>> {
  console.log('\n=== Quantitative Analyst Agent ===');
  console.log('开始分析市场数据...\n');

  if (!state.marketData) {
    throw new Error('市场数据未收集，无法进行分析');
  }

  const { marketData, newsSummary } = state;

  try {
    // 初始化 Google Gemini 模型
    const model = new ChatGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_API_KEY,
      model: CONFIG.GEMINI.MODEL_NAME,
      temperature: CONFIG.GEMINI.TEMPERATURE_ANALYST,
    });

    // 构建系统提示词
    const systemPrompt = `你是一名严谨的量化分析师。你的任务是分析市场数据并评估当前市场情绪。

你不需要给出投资建议，只需要分析现状。

技术指标解读：
- RSI (相对强弱指数)：
  * > 70: 超买状态，可能回调
  * 30-70: 中性区间
  * < 30: 超卖状态，可能反弹
  
- 200日移动平均线 (MA200)：
  * 价格在均线上方：牛市趋势
  * 价格在均线下方：熊市趋势
  * 价格距离均线的百分比反映趋势强度

请根据以下数据给出你的分析：`;

    const dataPrompt = `
当前市场数据：
- 当前价格: $${marketData.currentPrice}
- RSI(14): ${marketData.rsi_14}
- MA(200): $${marketData.ma_200}
- 价格相对MA200: ${((marketData.currentPrice / marketData.ma_200 - 1) * 100).toFixed(2)}%
- 周涨跌幅: ${marketData.price_change_1w}%

市场新闻摘要：
${newsSummary}

请以 JSON 格式输出，包含以下字段：
- sentimentScore: 数字，0-100之间，表示市场情绪（0=极度恐惧，50=中性，100=极度贪婪）
- analysis: 字符串，简短说明你的分析理由（200字以内）

只输出 JSON 对象，不要包含其他文字。`;

    console.log('正在调用 LLM 进行分析...');

    // 调用模型
    const response = await model.invoke([
      new HumanMessage(systemPrompt),
      new HumanMessage(dataPrompt)
    ]);

    const responseText = response.content.toString();
    console.log('LLM 原始响应:', responseText);

    // 解析 JSON 响应
    let analysisResult: AnalysisOutput;
    
    try {
      // 尝试从响应中提取 JSON
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('响应中未找到 JSON 格式');
      }
      
      const jsonStr = jsonMatch[0];
      const parsed = JSON.parse(jsonStr);
      
      // 使用 Zod 验证
      analysisResult = AnalysisOutputSchema.parse(parsed);
      
    } catch (parseError) {
      console.error('解析 LLM 响应失败，使用默认值:', parseError);
      
      // 如果解析失败，基于技术指标计算默认值
      const rsiScore = marketData.rsi_14 > 70 ? 70 : marketData.rsi_14 < 30 ? 30 : 50;
      const trendScore = marketData.currentPrice > marketData.ma_200 ? 60 : 40;
      const weeklyScore = marketData.price_change_1w > 0 ? 55 : 45;
      
      analysisResult = {
        sentimentScore: Math.round((rsiScore + trendScore + weeklyScore) / 3),
        analysis: `基于技术指标的默认分析：RSI=${marketData.rsi_14}，价格${marketData.currentPrice > marketData.ma_200 ? '高于' : '低于'}200日均线，周涨跌幅${marketData.price_change_1w}%`
      };
    }

    console.log('\n分析结果:');
    console.log(`  市场情绪分数: ${analysisResult.sentimentScore}/100`);
    console.log(`  分析说明: ${analysisResult.analysis}`);

    // 添加消息到历史记录
    const newMessages = [
      new AIMessage({
        content: `Quantitative Analyst 完成分析：
        
市场情绪分数: ${analysisResult.sentimentScore}/100
分析: ${analysisResult.analysis}`
      })
    ];

    return {
      sentimentScore: analysisResult.sentimentScore,
      messages: [...state.messages, ...newMessages]
    };

  } catch (error) {
    console.error('❌ Quantitative Analyst 出错:', error);
    
    // 发生错误时，使用基于规则的备用分析
    const fallbackScore = calculateFallbackSentiment(marketData);
    
    const errorMessage = new AIMessage({
      content: `Quantitative Analyst 使用备用分析（LLM调用失败）：情绪分数=${fallbackScore}`
    });

    return {
      sentimentScore: fallbackScore,
      messages: [...state.messages, errorMessage]
    };
  }
}

/**
 * 基于技术指标计算备用情绪分数
 * 
 * 语义：0=极度恐惧，50=中性，100=极度贪婪
 * - 超买(RSI>70) → 市场贪婪 → 高分
 * - 超卖(RSI<30) → 市场恐惧 → 低分
 */
function calculateFallbackSentiment(marketData: AgentState['marketData']): number {
  if (!marketData) return 50;

  let score = 50; // 基础分数

  // RSI 影响 (-20 到 +20)
  // 修正方向：超买=贪婪(+), 超卖=恐惧(-)
  if (marketData.rsi_14 > 70) {
    score += 20; // 超买 → 市场贪婪
  } else if (marketData.rsi_14 < 30) {
    score -= 20; // 超卖 → 市场恐惧
  } else {
    // 中性区间：RSI 50=中性，RSI 60=略贪婪，RSI 40=略恐惧
    score += (marketData.rsi_14 - 50) * 0.4;
  }

  // 趋势影响 (-15 到 +15)
  // 价格高于均线=乐观，价格低于均线=悲观
  const trendDiff = (marketData.currentPrice / marketData.ma_200 - 1) * 100;
  score += Math.max(-15, Math.min(15, trendDiff * 1.5));

  // 周涨跌幅影响 (-15 到 +15)
  // 上涨=乐观，下跌=悲观
  score += Math.max(-15, Math.min(15, marketData.price_change_1w * 3));

  return Math.round(Math.max(0, Math.min(100, score)));
}
