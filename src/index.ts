#!/usr/bin/env node

import dotenv from 'dotenv';
import { runInvestmentAnalysis } from './graph.js';

// 加载环境变量
dotenv.config();

/**
 * 主函数 - CLI 入口
 */
async function main() {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   📈 Nasdaq AI-Quant Agent System                         ║
║   纳斯达克100定投策略分析系统                               ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
`);

  // 检查环境变量
  const missingVars: string[] = [];
  if (!process.env.GOOGLE_API_KEY) {
    missingVars.push('GOOGLE_API_KEY');
  }
  if (!process.env.TAVILY_API_KEY) {
    missingVars.push('TAVILY_API_KEY');
  }

  if (missingVars.length > 0) {
    console.error('❌ 错误: 缺少必要的环境变量:');
    missingVars.forEach(v => console.error(`   - ${v}`));
    console.error('\n请确保 .env 文件包含所有必要的 API keys。');
    process.exit(1);
  }

  console.log('✅ 环境变量检查通过\n');

  try {
    // 获取命令行参数
    const args = process.argv.slice(2);
    const userQuery = args.length > 0 
      ? args.join(' ') 
      : '生成本周的纳斯达克100定投策略报告';

    // 运行分析
    const result = await runInvestmentAnalysis(userQuery);

    // 输出最终报告
    if (result.finalReport) {
      console.log('\n' + '='.repeat(80));
      console.log(result.finalReport);
      console.log('='.repeat(80) + '\n');

      // 可选：保存报告到文件
      await saveReportToFile(result.finalReport);
    } else {
      console.error('❌ 未能生成投资建议报告');
      process.exit(1);
    }

    // 输出摘要统计
    console.log('📊 执行摘要:');
    console.log(`   市场数据: ${result.marketData ? '✅' : '❌'}`);
    console.log(`   新闻搜索: ${result.newsSummary ? '✅' : '❌'}`);
    console.log(`   情绪分析: ${result.sentimentScore !== undefined ? `✅ (${result.sentimentScore}/100)` : '❌'}`);
    console.log(`   风险评估: ${result.riskLevel ? `✅ (${result.riskLevel})` : '❌'}`);
    console.log(`   最终报告: ${result.finalReport ? '✅' : '❌'}`);
    console.log(`   消息数量: ${result.messages.length}\n`);

    console.log('✨ 分析完成！祝投资顺利！\n');

  } catch (error) {
    console.error('\n❌ 执行失败:', error);
    if (error instanceof Error) {
      console.error('错误详情:', error.message);
      if (error.stack) {
        console.error('\n堆栈跟踪:');
        console.error(error.stack);
      }
    }
    process.exit(1);
  }
}

/**
 * 保存报告到文件
 */
async function saveReportToFile(report: string): Promise<void> {
  try {
    const fs = await import('fs/promises');
    const path = await import('path');
    
    // 创建 reports 目录（如果不存在）
    const reportsDir = path.join(process.cwd(), 'reports');
    try {
      await fs.access(reportsDir);
    } catch {
      await fs.mkdir(reportsDir, { recursive: true });
    }

    // 生成文件名（包含时间戳）
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const filename = `nasdaq-report-${timestamp}.md`;
    const filepath = path.join(reportsDir, filename);

    // 写入文件
    await fs.writeFile(filepath, report, 'utf-8');
    
    console.log(`\n💾 报告已保存到: ${filepath}`);
  } catch (error) {
    console.warn('\n⚠️  保存报告到文件失败:', error);
    // 不影响主流程，只是警告
  }
}

// 运行主函数
main().catch((error) => {
  console.error('未捕获的错误:', error);
  process.exit(1);
});
