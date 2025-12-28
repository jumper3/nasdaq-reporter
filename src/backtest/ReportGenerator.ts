import { BacktestResult } from './BacktestEngine.js';
import { format } from 'date-fns';

/**
 * 回测报告生成器
 * 将回测结果转换为 Markdown 格式报告
 */
export class ReportGenerator {
  
  /**
   * 生成 Markdown 格式的回测报告
   * @param results 所有策略的回测结果
   * @param ticker 股票代码
   * @returns Markdown 格式的报告文本
   */
  static generateMarkdownReport(
    results: BacktestResult[],
    ticker: string
  ): string {
    if (results.length === 0) {
      return '# 回测报告\n\n无回测结果';
    }
    
    let report = `# 📊 ${ticker} 回测分析报告\n\n`;
    report += `生成时间: ${format(new Date(), 'yyyy-MM-dd HH:mm:ss')}\n`;
    report += `回测区间: ${format(results[0].startDate, 'yyyy-MM-dd')} 至 ${format(results[0].endDate, 'yyyy-MM-dd')}\n\n`;
    report += `---\n\n`;
    
    // 1. 策略对比总览表
    report += `## 📈 策略表现对比\n\n`;
    report += `| 策略 | 总收益率 | 年化收益 | 最大回撤 | 夏普比率 | 总投入 | 最终价值 |\n`;
    report += `|------|----------|----------|----------|----------|--------|----------|\n`;
    
    results.forEach(r => {
      report += `| ${r.strategy} | ${r.totalReturn.toFixed(2)}% | ${r.annualizedReturn.toFixed(2)}% | `;
      report += `-${r.maxDrawdown.toFixed(2)}% | ${r.sharpeRatio.toFixed(2)} | `;
      report += `$${r.totalInvested.toLocaleString()} | $${r.finalValue.toLocaleString()} |\n`;
    });
    
    report += `\n`;
    
    // 2. 最优策略推荐
    const bestStrategy = this.findBestStrategy(results);
    report += `## 🏆 推荐策略\n\n`;
    report += `**${bestStrategy.strategy}** 表现最优\n\n`;
    report += `- ✅ 总收益: ${bestStrategy.totalReturn.toFixed(2)}%\n`;
    report += `- ✅ 年化收益: ${bestStrategy.annualizedReturn.toFixed(2)}%\n`;
    report += `- ✅ 风险调整后收益(夏普比率): ${bestStrategy.sharpeRatio.toFixed(2)}\n`;
    report += `- ✅ 最大回撤控制: -${bestStrategy.maxDrawdown.toFixed(2)}%\n\n`;
    report += `---\n\n`;
    
    // 3. 各策略详细分析
    report += `## 📋 详细分析\n\n`;
    
    results.forEach(result => {
      report += `### ${result.strategy}\n\n`;
      
      report += `**投资概况**:\n`;
      report += `- 初始资金: $${result.initialCash.toLocaleString()}\n`;
      report += `- 累计投入: $${result.totalInvested.toLocaleString()}\n`;
      report += `- 最终价值: $${result.finalValue.toLocaleString()}\n`;
      report += `- 绝对收益: $${(result.finalValue - result.initialCash).toLocaleString()}\n`;
      report += `- 现金余额: $${result.finalCash.toLocaleString()}\n`;
      report += `- 持仓股数: ${result.finalShares.toFixed(2)}\n\n`;
      
      report += `**收益指标**:\n`;
      report += `- 总收益率: ${result.totalReturn.toFixed(2)}% ${this.getReturnComment(result.totalReturn)}\n`;
      report += `- 年化收益: ${result.annualizedReturn.toFixed(2)}%\n\n`;
      
      report += `**风险指标**:\n`;
      report += `- 最大回撤: -${result.maxDrawdown.toFixed(2)}% ${this.getDrawdownComment(result.maxDrawdown)}\n`;
      report += `- 夏普比率: ${result.sharpeRatio.toFixed(2)} ${this.getSharpeComment(result.sharpeRatio)}\n\n`;
      
      // 交易统计
      const buyTrades = result.trades.filter(t => t.action === 'BUY');
      report += `**交易统计**:\n`;
      report += `- 总交易次数: ${buyTrades.length}\n`;
      if (buyTrades.length > 0) {
        report += `- 平均每次投入: $${(result.totalInvested / buyTrades.length).toLocaleString()}\n`;
        report += `- 首次买入: ${format(buyTrades[0].date, 'yyyy-MM-dd')} @ $${buyTrades[0].price.toFixed(2)}\n`;
        report += `- 最后买入: ${format(buyTrades[buyTrades.length - 1].date, 'yyyy-MM-dd')} @ $${buyTrades[buyTrades.length - 1].price.toFixed(2)}\n`;
      }
      report += `\n`;
      
      report += `---\n\n`;
    });
    
    // 4. 风险提示
    report += `## ⚠️ 免责声明\n\n`;
    report += `本回测基于历史数据，**不代表未来表现**。过去的业绩不能保证未来的结果。\n\n`;
    report += `- 回测假设理想的交易执行（无滑点、无手续费）\n`;
    report += `- 实际投资中可能面临流动性风险、税务影响等因素\n`;
    report += `- 建议结合个人风险承受能力和投资目标做出决策\n`;
    report += `- **投资有风险，入市需谨慎**\n\n`;
    
    return report;
  }
  
  /**
   * 找到综合表现最优的策略
   */
  private static findBestStrategy(results: BacktestResult[]): BacktestResult {
    // 综合考虑年化收益和夏普比率
    return results.reduce((best, current) => {
      const bestScore = best.annualizedReturn * (1 + best.sharpeRatio);
      const currentScore = current.annualizedReturn * (1 + current.sharpeRatio);
      return currentScore > bestScore ? current : best;
    });
  }
  
  /**
   * 收益率评价
   */
  private static getReturnComment(returnPct: number): string {
    if (returnPct > 50) return '🟢 卓越';
    if (returnPct > 20) return '🟢 优秀';
    if (returnPct > 10) return '🟡 良好';
    if (returnPct > 0) return '🟡 正收益';
    return '🔴 亏损';
  }
  
  /**
   * 回撤评价
   */
  private static getDrawdownComment(drawdown: number): string {
    if (drawdown < 10) return '🟢 优秀';
    if (drawdown < 20) return '🟡 良好';
    if (drawdown < 30) return '🟠 一般';
    return '🔴 较大';
  }
  
  /**
   * 夏普比率评价
   */
  private static getSharpeComment(sharpe: number): string {
    if (sharpe > 2) return '🟢 优秀';
    if (sharpe > 1) return '🟡 良好';
    if (sharpe > 0.5) return '🟠 一般';
    return '🔴 较差';
  }
}
