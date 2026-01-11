import { tavily } from "@tavily/core";
import dotenv from 'dotenv';

dotenv.config();

/**
 * 使用 Tavily 搜索最近的市场新闻
 * @param queries 搜索查询数组
 * @param maxResults 每个查询的最大结果数，默认为 3
 * @returns 新闻摘要字符串
 */
export async function searchMarketNews(
  queries: string[] = [
    "Nasdaq 100 outlook this week",
    "Fed interest rate news",
    "Tech sector earnings"
  ],
  maxResults: number = 3
): Promise<string> {
  const apiKey = process.env.TAVILY_API_KEY;
  
  if (!apiKey) {
    throw new Error('TAVILY_API_KEY 未设置在环境变量中');
  }

  console.log('正在搜索市场新闻...');
  
  try {
    const tvly = tavily({ apiKey });
    
    // 存储所有搜索结果
    const allResults: Array<{
      query: string;
      title: string;
      content: string;
      url: string;
      score: number;
    }> = [];

    // 串行执行搜索，避免触发 API 速率限制
    // Tavily 免费 tier 有频率限制，串行调用更安全
    for (const query of queries) {
      console.log(`  搜索: "${query}"`);
      
      try {
        const result = await tvly.search(query, {
          maxResults,
          searchDepth: 'basic',
          includeAnswer: false,
          includeImages: false,
        });
        
        const formattedResults = result.results.map(r => ({
          query,
          title: r.title,
          content: r.content,
          url: r.url,
          score: r.score,
        }));
        
        allResults.push(...formattedResults);
        
        // 在请求之间添加延迟，避免触发速率限制
        if (queries.indexOf(query) < queries.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      } catch (searchError) {
        console.warn(`  搜索 "${query}" 失败:`, searchError);
        // 单个查询失败不影响其他查询
      }
    }

    console.log(`共找到 ${allResults.length} 条新闻`);

    // 按相关性分数排序
    allResults.sort((a, b) => b.score - a.score);

    // 格式化为摘要
    const summary = formatNewsSummary(allResults);
    
    return summary;

  } catch (error) {
    console.error('搜索新闻时出错:', error);
    throw new Error(`无法搜索市场新闻: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * 格式化新闻搜索结果为可读摘要
 * @param results 搜索结果数组
 * @returns 格式化的摘要字符串
 */
function formatNewsSummary(results: Array<{
  query: string;
  title: string;
  content: string;
  url: string;
  score: number;
}>): string {
  if (results.length === 0) {
    return '未找到相关新闻。';
  }

  let summary = '## 市场新闻摘要\n\n';
  
  // 按查询分组
  const groupedByQuery = results.reduce((acc, result) => {
    if (!acc[result.query]) {
      acc[result.query] = [];
    }
    acc[result.query].push(result);
    return acc;
  }, {} as Record<string, typeof results>);

  // 为每个查询生成摘要
  Object.entries(groupedByQuery).forEach(([query, items]) => {
    summary += `### ${query}\n\n`;
    
    items.slice(0, 3).forEach((item, index) => {
      summary += `${index + 1}. **${item.title}**\n`;
      summary += `   ${item.content.substring(0, 200)}...\n`;
      summary += `   来源: ${item.url}\n\n`;
    });
  });

  return summary;
}

/**
 * 快速获取新闻摘要（使用默认查询）
 * @returns 新闻摘要字符串
 */
export async function getQuickNewsSummary(): Promise<string> {
  return searchMarketNews();
}
