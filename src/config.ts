/**
 * 应用配置文件
 */

export const CONFIG = {
  // Google Gemini 模型配置
  GEMINI: {
    // 修改为你测试成功的模型名称
    // 常见选项: "gemini-pro", "gemini-1.5-flash", "gemini-1.5-pro", "gemini-2.0-flash-exp"
    MODEL_NAME: "gemini-3-flash-preview",
    
    // 温度设置
    TEMPERATURE_ANALYST: 0.3,  // 分析师使用较低温度，保持一致性
    TEMPERATURE_ADVISOR: 0.5,  // 顾问使用适中温度，平衡专业性和灵活性
  },

  // 市场数据配置
  MARKET_DATA: {
    DEFAULT_TICKER: "QQQ",  // 默认股票代码
    HISTORY_DAYS: 300,      // 获取历史数据天数
    RSI_PERIOD: 14,         // RSI计算周期
    MA_PERIOD: 200,         // 移动平均线周期
  },

  // 新闻搜索配置
  NEWS: {
    MAX_RESULTS_PER_QUERY: 3,
    DEFAULT_QUERIES: [
      "Nasdaq 100 outlook this week",
      "Fed interest rate news latest",
      "Tech sector earnings report"
    ]
  },

  // 风险评估配置
  RISK: {
    RSI_OVERBOUGHT: 70,      // RSI超买阈值
    RSI_CRITICAL: 80,        // RSI严重超买阈值
    RSI_OVERSOLD: 30,        // RSI超卖阈值
    RSI_CRITICAL_LOW: 20,    // RSI严重超卖阈值
    
    PRICE_BELOW_MA_HIGH: 0.90,   // 价格低于MA的高风险阈值（90%）
    PRICE_BELOW_MA_MEDIUM: 0.95, // 价格低于MA的中风险阈值（95%）
    PRICE_ABOVE_MA_HIGH: 1.15,   // 价格高于MA的高风险阈值（115%）
    
    WEEKLY_VOLATILITY_HIGH: 10,   // 周度波动高阈值（%）
    WEEKLY_VOLATILITY_MEDIUM: 5,  // 周度波动中阈值（%）
    
    SENTIMENT_GREEDY: 85,    // 极度贪婪阈值
    SENTIMENT_FEAR: 15,      // 极度恐惧阈值
  }
};

// 导出类型
export type AppConfig = typeof CONFIG;
