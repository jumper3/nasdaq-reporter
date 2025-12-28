import YahooFinanceAPI from 'yahoo-finance2';
import { subDays, subWeeks, format } from 'date-fns';
import { MarketData } from '../types/state.js';

// 初始化 Yahoo Finance 实例
const yahooFinance = new YahooFinanceAPI();

/**
 * 计算相对强弱指数 (RSI)
 * @param prices 价格数组（按时间顺序）
 * @param period RSI 周期，默认 14
 * @returns RSI 值
 */
function calculateRSI(prices: number[], period: number = 14): number {
  if (prices.length < period + 1) {
    throw new Error(`需要至少 ${period + 1} 个数据点来计算 RSI`);
  }

  const changes: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    changes.push(prices[i] - prices[i - 1]);
  }

  // 计算初始平均涨跌
  let avgGain = 0;
  let avgLoss = 0;
  
  for (let i = 0; i < period; i++) {
    if (changes[i] > 0) {
      avgGain += changes[i];
    } else {
      avgLoss += Math.abs(changes[i]);
    }
  }
  
  avgGain /= period;
  avgLoss /= period;

  // 使用 Wilder's Smoothing 方法计算后续的平均值
  for (let i = period; i < changes.length; i++) {
    if (changes[i] > 0) {
      avgGain = (avgGain * (period - 1) + changes[i]) / period;
      avgLoss = (avgLoss * (period - 1)) / period;
    } else {
      avgGain = (avgGain * (period - 1)) / period;
      avgLoss = (avgLoss * (period - 1) + Math.abs(changes[i])) / period;
    }
  }

  // 避免除以零
  if (avgLoss === 0) {
    return 100;
  }

  const rs = avgGain / avgLoss;
  const rsi = 100 - (100 / (1 + rs));

  return parseFloat(rsi.toFixed(2));
}

/**
 * 计算简单移动平均线 (SMA)
 * @param prices 价格数组
 * @param period 周期
 * @returns 移动平均值
 */
function calculateSMA(prices: number[], period: number): number {
  if (prices.length < period) {
    throw new Error(`需要至少 ${period} 个数据点来计算 MA${period}`);
  }

  const relevantPrices = prices.slice(-period);
  const sum = relevantPrices.reduce((acc, price) => acc + price, 0);
  return parseFloat((sum / period).toFixed(2));
}

/**
 * 获取市场指标数据
 * @param ticker 股票代码，默认为 QQQ（纳斯达克100 ETF）
 * @returns 市场数据对象
 */
export async function getMarketMetrics(ticker: string = 'QQQ'): Promise<MarketData> {
  try {
    const endDate = new Date();
    // 获取 300 天的数据以确保有足够数据计算 200 日均线（考虑节假日等）
    const startDate = subDays(endDate, 300);
    
    const oneWeekAgo = subWeeks(endDate, 1);

    console.log(`正在获取 ${ticker} 的历史数据...`);
    console.log(`时间范围: ${format(startDate, 'yyyy-MM-dd')} 至 ${format(endDate, 'yyyy-MM-dd')}`);

    // 获取历史价格数据
    const queryOptions = { 
      period1: startDate, 
      period2: endDate,
      interval: '1d' as const
    };
    
    const result = await yahooFinance.historical(ticker, queryOptions);

    if (!result || result.length === 0) {
      throw new Error(`无法获取 ${ticker} 的历史数据`);
    }

    // 提取收盘价
    const closePrices = result.map(day => day.close);
    const currentPrice = closePrices[closePrices.length - 1];

    console.log(`获取到 ${closePrices.length} 天的数据`);
    console.log(`当前价格: $${currentPrice.toFixed(2)}`);

    // 计算技术指标
    const rsi_14 = calculateRSI(closePrices, 14);
    const ma_200 = calculateSMA(closePrices, 200);

    // 计算周涨跌幅
    let price_change_1w = 0;
    const oneWeekAgoData = result.find(day => {
      const dayDate = new Date(day.date);
      return dayDate <= oneWeekAgo;
    });

    if (oneWeekAgoData) {
      const oneWeekAgoPrice = oneWeekAgoData.close;
      price_change_1w = parseFloat((((currentPrice - oneWeekAgoPrice) / oneWeekAgoPrice) * 100).toFixed(2));
    } else {
      // 如果没找到一周前的数据，使用数组中较早的数据
      const approximateWeekAgoPrice = closePrices[Math.max(0, closePrices.length - 7)];
      price_change_1w = parseFloat((((currentPrice - approximateWeekAgoPrice) / approximateWeekAgoPrice) * 100).toFixed(2));
    }

    console.log(`计算完成:`);
    console.log(`  RSI(14): ${rsi_14}`);
    console.log(`  MA(200): $${ma_200.toFixed(2)}`);
    console.log(`  周涨跌幅: ${price_change_1w}%`);

    return {
      currentPrice: parseFloat(currentPrice.toFixed(2)),
      rsi_14,
      ma_200,
      price_change_1w
    };

  } catch (error) {
    console.error('获取市场数据时出错:', error);
    throw new Error(`无法获取 ${ticker} 的市场数据: ${error instanceof Error ? error.message : String(error)}`);
  }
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
