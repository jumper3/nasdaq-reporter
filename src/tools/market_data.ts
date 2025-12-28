import { dataProvider } from '../data/DataProvider.js';
import { MarketData } from '../types/state.js';

/**
 * 获取市场指标数据
 * 
 * 🔄 已重构：现在使用统一数据层 DataProvider
 * 原有的计算逻辑已迁移到 src/data/ 目录
 * 
 * @param ticker 股票代码，默认为 QQQ（纳斯达克100 ETF）
 * @returns 市场数据对象
 */
export async function getMarketMetrics(ticker: string = 'QQQ'): Promise<MarketData> {
  // 直接调用统一数据层
  return await dataProvider.getCurrentMetrics(ticker);
}

/**
 * 格式化市场数据为可读字符串
 * @param data 市场数据
 * @returns 格式化的字符串
 */
export function formatMarketData(data: MarketData): string {
  return `
市场数据摘要:
- 当前价格: $${data.currentPrice}
- RSI(14): ${data.rsi_14} ${data.rsi_14 > 70 ? '(超买)' : data.rsi_14 < 30 ? '(超卖)' : '(中性)'}
- MA(200): $${data.ma_200} ${data.currentPrice > data.ma_200 ? '(价格在均线上方 - 牛市)' : '(价格在均线下方 - 熊市)'}
- 周涨跌幅: ${data.price_change_1w > 0 ? '+' : ''}${data.price_change_1w}%
`.trim();
}
