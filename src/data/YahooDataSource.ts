import YahooFinanceAPI from 'yahoo-finance2';

/**
 * 历史数据点接口
 */
export interface HistoricalDataPoint {
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/**
 * Yahoo Finance 数据源封装
 * 提供统一的数据获取接口
 */
export class YahooDataSource {
  private yahooFinance: InstanceType<typeof YahooFinanceAPI>;

  constructor() {
    this.yahooFinance = new YahooFinanceAPI();
  }

  /**
   * 获取历史数据
   * @param ticker 股票代码
   * @param startDate 开始日期
   * @param endDate 结束日期
   * @returns 历史数据数组
   */
  async fetchHistoricalData(
    ticker: string,
    startDate: Date,
    endDate: Date
  ): Promise<HistoricalDataPoint[]> {
    try {
      console.log(`正在获取 ${ticker} 的历史数据...`);
      console.log(`时间范围: ${startDate.toISOString().split('T')[0]} 至 ${endDate.toISOString().split('T')[0]}`);

      const queryOptions = {
        period1: startDate,
        period2: endDate,
        interval: '1d' as const
      };

      const result: any = await this.yahooFinance.historical(ticker, queryOptions);

      if (!result || result.length === 0) {
        throw new Error(`无法获取 ${ticker} 的历史数据`);
      }

      // 转换为统一的数据格式
      const historicalData: HistoricalDataPoint[] = result.map((day: any) => ({
        date: new Date(day.date),
        open: day.open,
        high: day.high,
        low: day.low,
        close: day.close,
        volume: day.volume
      }));

      console.log(`成功获取 ${historicalData.length} 天的数据`);

      return historicalData;
    } catch (error) {
      console.error('获取历史数据时出错:', error);
      throw new Error(
        `无法获取 ${ticker} 的历史数据: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * 获取最新价格
   * @param ticker 股票代码
   * @returns 当前价格
   */
  async fetchCurrentPrice(ticker: string): Promise<number> {
    try {
      const quote: any = await this.yahooFinance.quote(ticker);
      
      if (!quote || !quote.regularMarketPrice) {
        throw new Error(`无法获取 ${ticker} 的当前价格`);
      }

      return quote.regularMarketPrice;
    } catch (error) {
      console.error('获取当前价格时出错:', error);
      throw new Error(
        `无法获取 ${ticker} 的当前价格: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
}
