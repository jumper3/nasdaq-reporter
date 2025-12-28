import { subDays, subWeeks } from 'date-fns';
import { YahooDataSource, HistoricalDataPoint } from './YahooDataSource.js';
import {
  calculateRSI,
  calculateSMA,
  calculatePriceChange
} from './indicators.js';
import { MarketData } from '../types/state.js';

/**
 * 统一数据提供者
 * 被现有系统和回测系统共享，提供一致的数据访问接口
 */
export class DataProvider {
  private dataSource: YahooDataSource;

  constructor(dataSource?: YahooDataSource) {
    this.dataSource = dataSource || new YahooDataSource();
  }

  /**
   * 获取当前市场指标（现有系统使用）
   * @param ticker 股票代码
   * @returns 市场指标数据
   */
  async getCurrentMetrics(ticker: string = 'QQQ'): Promise<MarketData> {
    const endDate = new Date();
    // 获取 300 天的数据以确保有足够数据计算 200 日均线
    const startDate = subDays(endDate, 300);

    const historicalData = await this.dataSource.fetchHistoricalData(
      ticker,
      startDate,
      endDate
    );

    return this.calculateMetricsFromData(historicalData, historicalData.length - 1);
  }

  /**
   * 获取历史数据（回测系统使用）
   * @param ticker 股票代码
   * @param startDate 开始日期
   * @param endDate 结束日期
   * @returns 历史数据数组
   */
  async getHistoricalData(
    ticker: string,
    startDate: Date,
    endDate: Date
  ): Promise<HistoricalDataPoint[]> {
    // 为了计算技术指标，需要额外获取 200 天的数据
    const extendedStartDate = subDays(startDate, 200);
    
    return await this.dataSource.fetchHistoricalData(
      ticker,
      extendedStartDate,
      endDate
    );
  }

  /**
   * 为历史数据的特定时间点计算指标（回测系统使用）
   * @param historicalData 完整历史数据
   * @param currentIndex 当前时间点索引
   * @returns 市场指标
   */
  calculateMetricsAt(
    historicalData: HistoricalDataPoint[],
    currentIndex: number
  ): MarketData {
    return this.calculateMetricsFromData(historicalData, currentIndex);
  }

  /**
   * 从历史数据计算市场指标（内部方法）
   * @param data 历史数据数组
   * @param endIndex 结束索引（计算到此位置）
   * @returns 市场指标
   */
  private calculateMetricsFromData(
    data: HistoricalDataPoint[],
    endIndex: number
  ): MarketData {
    // 截取到指定索引的数据
    const dataUpToNow = data.slice(0, endIndex + 1);
    const closePrices = dataUpToNow.map(d => d.close);
    
    if (closePrices.length < 200) {
      throw new Error(`数据不足，需要至少 200 个数据点来计算指标，当前仅有 ${closePrices.length} 个`);
    }

    const currentPrice = closePrices[closePrices.length - 1];

    // 计算技术指标
    const rsi_14 = calculateRSI(closePrices, 14);
    const ma_200 = calculateSMA(closePrices, 200);
    const price_change_1w = calculatePriceChange(closePrices, 7);

    return {
      currentPrice: parseFloat(currentPrice.toFixed(2)),
      rsi_14,
      ma_200,
      price_change_1w
    };
  }

  /**
   * 批量计算历史指标（回测系统优化使用）
   * @param historicalData 完整历史数据
   * @param startIndex 开始索引
   * @returns 指标数组
   */
  calculateMetricsBatch(
    historicalData: HistoricalDataPoint[],
    startIndex: number = 200
  ): MarketData[] {
    const metrics: MarketData[] = [];

    for (let i = startIndex; i < historicalData.length; i++) {
      metrics.push(this.calculateMetricsAt(historicalData, i));
    }

    return metrics;
  }
}

// 导出单例实例供全局使用
export const dataProvider = new DataProvider();
