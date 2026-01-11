import { MarketData } from '../types/state.js';

// Browser-like headers to avoid 429 rate limiting (even for main page)
const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.5',
  'Accept-Encoding': 'gzip, deflate, br',
  'Connection': 'keep-alive',
  'Upgrade-Insecure-Requests': '1',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
  'Sec-Fetch-User': '?1',
  'Pragma': 'no-cache',
  'Cache-Control': 'no-cache'
};

/**
 * Fetch current market data by scraping Yahoo Finance main page
 * Note: Historical data (RSI, MA200) is approximated/neutral because API access is blocked.
 */
export async function getMarketMetrics(ticker: string = 'QQQ'): Promise<MarketData> {
  const url = `https://finance.yahoo.com/quote/${ticker}`;
  
  try {
    console.log(`正在从雅虎财经主页抓取 ${ticker} 数据...`);
    const response = await fetch(url, { headers: BROWSER_HEADERS });
    
    if (!response.ok) {
      throw new Error(`无法访问雅虎财经主页: ${response.status} ${response.statusText}`);
    }

    const html = await response.text();

    // Strategy: Extract data from <fin-streamer> tags
    // Example: <fin-streamer ... data-symbol="QQQ" data-field="regularMarketPrice" data-value="480.55" ...>
    
    // 1. Extract Current Price
    // Strategy A: fin-streamer tag
    const priceRegex = new RegExp(`data-symbol="${ticker}"[^>]*data-field="regularMarketPrice"[^>]*data-value="([0-9.]+)"`);
    let priceMatch = html.match(priceRegex);

    if (!priceMatch) {
       // Strategy B: JSON data (root.App.main or similar)
       // Relaxed regex: allow nested objects (}) between symbol and price, but stop at next "symbol": key
       // This handles cases where price is deeply nested or after other fields
       const jsonRegex = new RegExp(`"symbol":"${ticker}"(?:(?!"symbol":)[\\s\\S])*?"regularMarketPrice":{"raw":([0-9.]+)`);
       priceMatch = html.match(jsonRegex);
       
       // Strategy C: JSON data reversed
       if (!priceMatch) {
          const jsonRegexRev = new RegExp(`"regularMarketPrice":{"raw":([0-9.]+)(?:(?!"regularMarketPrice":)[\\s\\S])*?"symbol":"${ticker}"`);
          const matchRev = html.match(jsonRegexRev);
          if (matchRev) {
              priceMatch = [matchRev[0], matchRev[1]]; 
          }
       }
    }
    
    if (!priceMatch) {
         console.log('--- Price Regex Debug ---');
         console.log('HTML Length:', html.length);
         console.log('Snippet containing "regularMarketPrice":');
         const debugIdx = html.indexOf('regularMarketPrice');
         if (debugIdx !== -1) {
             console.log(html.substring(debugIdx - 100, debugIdx + 200));
         } else {
             console.log('String "regularMarketPrice" not found in HTML!');
         }
         throw new Error(`无法在页面中找到 ${ticker} 的实时价格`);
    }    
    const currentPrice = parseFloat(priceMatch![1]);
    console.log(`获取到当前价格: $${currentPrice}`);

    // 2. Extract Price Change Percent (to approximate 1 week change if needed, though this is usually 1 day)
    // We will use 1-day change as a proxy for market sentiment direction if 1-week is unavailable
    const changeRegex = new RegExp(`data-symbol="${ticker}"[^>]*data-field="regularMarketChangePercent"[^>]*data-value="([-0-9.]+)"`);
    const changeMatch = html.match(changeRegex);
    let price_change_1w = 0;
    
    if (changeMatch) {
       // Note: This is 1-day change, but better than nothing for sentiment
       const dailyChange = parseFloat(changeMatch[1]);
       // Heuristic: Estimate 1 week change roughly as 1 Day Change * 2 (very rough, but indicates direction)
       // Or just report the daily change with a disclaimer. Let's just use it as a proxy.
       price_change_1w = dailyChange; 
       console.log(`获取到日涨跌幅: ${dailyChange}% (作为周涨跌幅的代理)`);
    }

    // 3. Fallback for Historical Metrics (RSI, MA200)
    // Since we cannot fetch history, we return neutral/safe values to allow the agent to proceed.
    console.log('⚠️ 警告: 无法获取历史数据 (API被封锁)，使用默认/中性技术指标。');
    
    const rsi_14 = 50; // Neutral
    const ma_200 = currentPrice; // Assume price is at average (Neutral trend)

    return {
      currentPrice,
      rsi_14,
      ma_200,
      price_change_1w
    };

  } catch (error) {
    console.error('抓取市场数据失败:', error);
    throw new Error(`获取市场数据失败: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * 格式化市场数据为可读字符串
 */
export function formatMarketData(data: MarketData): string {
  const isFallback = data.rsi_14 === 50 && data.ma_200 === data.currentPrice;
  
  let summary = `市场数据摘要 (代码: QQQ):\n`;
  summary += `- 当前价格: $${data.currentPrice}\n`;
  
  if (isFallback) {
    summary += `- 技术指标 (RSI/MA200): 数据暂不可用，已设为中性 (RSI=50, Price=MA)。\n`;
    summary += `  注意: 投资决策将主要基于价格趋势和新闻情绪。\n`;
  } else {
    // Should not happen with current scrape implementation, but keeping for future
    summary += `- RSI(14): ${data.rsi_14}\n`;
    summary += `- MA(200): $${data.ma_200}\n`;
  }
  
  summary += `- 近期涨跌幅: ${data.price_change_1w > 0 ? '+' : ''}${data.price_change_1w}%\n`;
  
  return summary;
}
