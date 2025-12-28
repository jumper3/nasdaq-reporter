import { MarketData } from '../../types/state.js';

/**
 * 交易决策接口
 */
export interface TradeDecision {
  action: 'BUY' | 'HOLD' | 'SELL';
  amount: number;  // 美元金额
  reason: string;  // 决策原因
}

/**
 * 策略上下文 - 传递给策略决策函数的信息
 */
export interface StrategyContext {
  currentDate: Date;
  currentPrice: number;
  metrics: MarketData;
  portfolio: {
    cash: number;          // 可用现金
    shares: number;        // 持有股数
    totalValue: number;    // 总资产价值
  };
  weekNumber: number;      // 第几周（用于定投周期计算）
}

/**
 * 策略基类
 * 所有回测策略都必须继承此类并实现 decide 方法
 */
export abstract class BaseStrategy {
  constructor(
    public name: string,
    protected weeklyBudget: number  // 每周定投预算
  ) {}

  /**
   * 策略决策方法 - 必须由子类实现
   * @param context 策略上下文
   * @returns 交易决策
   */
  abstract decide(context: StrategyContext): TradeDecision;

  /**
   * 获取策略描述 - 必须由子类实现
   * @returns 策略说明文字
   */
  abstract getDescription(): string;

  /**
   * 策略初始化回调（可选）
   * 在回测开始前调用
   */
  onBacktestStart?(): void;

  /**
   * 策略结束回调（可选）
   * 在回测结束后调用
   */
  onBacktestEnd?(): void;
}
