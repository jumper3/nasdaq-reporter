import { AgentState } from '../types/state.js';
import { getMarketMetrics } from '../tools/market_data.js';
import { searchMarketNews } from '../tools/news_search.js';
import { HumanMessage } from '@langchain/core/messages';

/**
 * Market Researcher Agent
 * 职责：并行获取市场数据和新闻信息
 * 
 * @param state 当前状态
 * @returns 更新后的状态
 */
export async function marketResearcher(state: AgentState): Promise<Partial<AgentState>> {
  console.log('\n=== Market Researcher Agent ===');
  console.log('开始收集市场数据和新闻...\n');

  try {
    // 并行执行数据收集任务
    const [marketData, newsSummary] = await Promise.all([
      // 获取 QQQ (Nasdaq 100 ETF) 的市场数据
      getMarketMetrics('QQQ'),
      
      // 搜索相关新闻
      searchMarketNews([
        "Nasdaq 100 outlook this week",
        "Fed interest rate news latest",
        "Tech sector earnings report"
      ], 3)
    ]);

    console.log('\n✅ 数据收集完成！');

    // 添加消息到历史记录
    const newMessages = [
      new HumanMessage({
        content: `Market Researcher 已收集到以下数据：

市场数据：
- 当前价格: $${marketData.currentPrice}
- RSI(14): ${marketData.rsi_14}
- MA(200): $${marketData.ma_200}
- 周涨跌幅: ${marketData.price_change_1w}%

新闻摘要已收集。`
      })
    ];

    return {
      marketData,
      newsSummary,
      messages: [...state.messages, ...newMessages]
    };

  } catch (error) {
    console.error('❌ Market Researcher 出错:', error);
    
    const errorMessage = new HumanMessage({
      content: `Market Researcher 遇到错误: ${error instanceof Error ? error.message : String(error)}`
    });

    return {
      messages: [...state.messages, errorMessage]
    };
  }
}
