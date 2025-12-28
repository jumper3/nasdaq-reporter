import { BaseMessage } from "@langchain/core/messages";

/**
 * 市场数据接口
 */
export interface MarketData {
  currentPrice: number;      // 当前价格
  rsi_14: number;           // 14日相对强弱指数
  ma_200: number;           // 200日移动平均线
  price_change_1w: number;  // 周涨跌幅 (%)
}

/**
 * 风险等级类型
 */
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

/**
 * LangGraph 状态接口 - 在各节点间流转
 */
export interface AgentState {
  // 用户输入
  userQuery: string;
  
  // 1. 搜集到的原始数据
  marketData?: MarketData;
  newsSummary?: string;      // 最近一周的关键宏观新闻摘要
  
  // 2. 分析结果
  sentimentScore?: number;   // 0-100 (0=极度恐惧, 100=极度贪婪)
  riskLevel?: RiskLevel;
  
  // 3. 最终产出
  finalReport?: string;      // Markdown 格式的建议报告
  messages: BaseMessage[];   // LangChain 消息历史
}

/**
 * 量化分析输出接口
 */
export interface AnalysisOutput {
  sentimentScore: number;
  analysis: string;
}
