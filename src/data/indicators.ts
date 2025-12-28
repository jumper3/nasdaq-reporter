/**
 * 技术指标计算工具库
 * 提供纯函数的技术指标计算，被现有系统和回测系统共享
 */

/**
 * 计算相对强弱指数 (RSI)
 * @param prices 价格数组（按时间顺序）
 * @param period RSI 周期，默认 14
 * @returns RSI 值
 */
export function calculateRSI(prices: number[], period: number = 14): number {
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
export function calculateSMA(prices: number[], period: number): number {
  if (prices.length < period) {
    throw new Error(`需要至少 ${period} 个数据点来计算 MA${period}`);
  }

  const relevantPrices = prices.slice(-period);
  const sum = relevantPrices.reduce((acc, price) => acc + price, 0);
  return parseFloat((sum / period).toFixed(2));
}

/**
 * 计算周度价格变化
 * @param prices 价格数组（按时间顺序）
 * @param daysBack 回溯天数，默认 7
 * @returns 价格变化百分比
 */
export function calculatePriceChange(prices: number[], daysBack: number = 7): number {
  if (prices.length < daysBack + 1) {
    // 如果数据不足，使用所有可用数据
    daysBack = prices.length - 1;
  }

  const currentPrice = prices[prices.length - 1];
  const previousPrice = prices[prices.length - 1 - daysBack];
  
  if (previousPrice === 0) {
    return 0;
  }

  const change = ((currentPrice - previousPrice) / previousPrice) * 100;
  return parseFloat(change.toFixed(2));
}

/**
 * 计算价格相对于均线的偏离度
 * @param currentPrice 当前价格
 * @param movingAverage 移动平均值
 * @returns 偏离百分比
 */
export function calculateDeviation(currentPrice: number, movingAverage: number): number {
  if (movingAverage === 0) {
    return 0;
  }

  const deviation = ((currentPrice / movingAverage) - 1) * 100;
  return parseFloat(deviation.toFixed(2));
}

/**
 * 计算波动率（标准差）
 * @param returns 收益率数组
 * @returns 标准差
 */
export function calculateStandardDeviation(returns: number[]): number {
  if (returns.length === 0) {
    return 0;
  }

  const mean = returns.reduce((sum, r) => sum + r, 0) / returns.length;
  const squaredDiffs = returns.map(r => Math.pow(r - mean, 2));
  const variance = squaredDiffs.reduce((sum, d) => sum + d, 0) / returns.length;
  
  return Math.sqrt(variance);
}

/**
 * 计算收益率序列
 * @param prices 价格数组
 * @returns 收益率数组
 */
export function calculateReturns(prices: number[]): number[] {
  const returns: number[] = [];
  
  for (let i = 1; i < prices.length; i++) {
    const returnPct = (prices[i] - prices[i - 1]) / prices[i - 1];
    returns.push(returnPct);
  }
  
  return returns;
}
