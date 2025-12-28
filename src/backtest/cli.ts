#!/usr/bin/env node
import { Command } from 'commander';
import { BacktestEngine } from './BacktestEngine.js';
import { ReportGenerator } from './ReportGenerator.js';
import { RiskBasedDCAStrategy } from './strategies/RiskBasedDCAStrategy.js';
import { SimpleDCAStrategy } from './strategies/SimpleDCAStrategy.js';
import { LumpSumStrategy } from './strategies/LumpSumStrategy.js';
import { dataProvider } from '../data/DataProvider.js';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import { format } from 'date-fns';

const program = new Command();

program
  .name('nasdaq-backtest')
  .description('纳斯达克定投策略回测工具')
  .option('-t, --ticker <symbol>', '股票代码', 'QQQ')
  .option('-s, --start <date>', '开始日期 (YYYY-MM-DD)', '2022-01-01')
  .option('-e, --end <date>', '结束日期 (YYYY-MM-DD)', new Date().toISOString().split('T')[0])
  .option('-b, --budget <amount>', '每周定投金额', '500')
  .option('-i, --initial <amount>', '初始资金（一次性买入策略使用）', '26000')
  .action(async (options) => {
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║                                                            ║');
    console.log('║   📊 Nasdaq Backtest System                                ║');
    console.log('║   纳斯达克策略回测系统                                      ║');
    console.log('║                                                            ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    
    const ticker = options.ticker;
    const startDate = new Date(options.start);
    const endDate = new Date(options.end);
    const weeklyBudget = parseFloat(options.budget);
    const initialCash = parseFloat(options.initial);
    
    console.log(`📊 回测参数:`);
    console.log(`  - 标的: ${ticker}`);
    console.log(`  - 时间: ${options.start} 至 ${options.end}`);
    console.log(`  - 周预算: $${weeklyBudget}`);
    console.log(`  - 初始资金: $${initialCash}\n`);
    console.log(`${'='.repeat(60)}\n`);
    
    try {
      // 创建策略实例
      const strategies = [
        new RiskBasedDCAStrategy('风险分级定投', weeklyBudget),
        new SimpleDCAStrategy('简单定投(DCA)', weeklyBudget),
        new LumpSumStrategy('一次性买入', weeklyBudget)
      ];
      
      // 运行回测
      const engine = new BacktestEngine(dataProvider);
      const results = [];
      
      for (const strategy of strategies) {
        const result = await engine.run(ticker, strategy, startDate, endDate, initialCash);
        results.push(result);
      }
      
      console.log(`\n${'='.repeat(60)}\n`);
      
      // 生成报告
      const report = ReportGenerator.generateMarkdownReport(results, ticker);
      
      // 保存到文件
      const reportsDir = join(process.cwd(), 'reports', 'backtests');
      mkdirSync(reportsDir, { recursive: true });
      
      const filename = `backtest_${ticker}_${format(startDate, 'yyyyMMdd')}-${format(endDate, 'yyyyMMdd')}.md`;
      const filepath = join(reportsDir, filename);
      
      writeFileSync(filepath, report, 'utf-8');
      
      // 输出到终端
      console.log('\n' + '='.repeat(80));
      console.log(report);
      console.log('='.repeat(80));
      console.log(`\n📁 报告已保存: ${filepath}\n`);
      
      console.log('✨ 回测完成！\n');
      
    } catch (error) {
      console.error('\n❌ 回测失败:', error);
      if (error instanceof Error) {
        console.error('错误详情:', error.message);
      }
      process.exit(1);
    }
  });

program.parse();
