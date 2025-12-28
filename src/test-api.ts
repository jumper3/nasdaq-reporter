import dotenv from 'dotenv';
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { tavily } from "@tavily/core";

// 加载环境变量
dotenv.config();

/**
 * 测试 Google API (Gemini 3.0 Flash)
 */
async function testGoogleAPI() {
  console.log('\n=== 测试 Google Gemini API ===');
  
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    console.error('❌ 未找到 GOOGLE_API_KEY');
    return false;
  }
  
  console.log('✓ 找到 GOOGLE_API_KEY');
  
  try {
    // 使用 Gemini Pro (稳定版本)
    const model = new ChatGoogleGenerativeAI({
      apiKey: apiKey,
      model: "gemini-3-flash-preview", // 使用 gemini-pro 稳定版
      temperature: 0.7,
    });
    
    console.log('正在测试 Gemini Pro 模型...');
    
    const response = await model.invoke([
      { role: "user", content: "请用一句话介绍纳斯达克100指数" }
    ]);
    
    console.log('✅ Google API 测试成功！');
    console.log('模型响应:', response.content);
    return true;
    
  } catch (error) {
    console.error('❌ Google API 测试失败:', error);
    if (error instanceof Error) {
      console.error('错误详情:', error.message);
    }
    return false;
  }
}

/**
 * 测试 Tavily API
 */
async function testTavilyAPI() {
  console.log('\n=== 测试 Tavily Search API ===');
  
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    console.error('❌ 未找到 TAVILY_API_KEY');
    return false;
  }
  
  console.log('✓ 找到 TAVILY_API_KEY');
  
  try {
    const tvly = tavily({ apiKey });
    
    console.log('正在测试搜索功能...');
    
    const results = await tvly.search("Nasdaq 100 latest news", {
      maxResults: 3,
    });
    
    console.log('✅ Tavily API 测试成功！');
    console.log('搜索结果数:', results.results.length);
    console.log('搜索结果预览:', results.results[0]?.title || 'N/A');
    return true;
    
  } catch (error) {
    console.error('❌ Tavily API 测试失败:', error);
    if (error instanceof Error) {
      console.error('错误详情:', error.message);
    }
    return false;
  }
}

/**
 * 主测试函数
 */
async function main() {
  console.log('开始 API 可用性测试...\n');
  
  const googleOk = await testGoogleAPI();
  const tavilyOk = await testTavilyAPI();
  
  console.log('\n=== 测试总结 ===');
  console.log(`Google Gemini API: ${googleOk ? '✅ 可用' : '❌ 不可用'}`);
  console.log(`Tavily Search API: ${tavilyOk ? '✅ 可用' : '❌ 不可用'}`);
  
  if (googleOk && tavilyOk) {
    console.log('\n🎉 所有 API 测试通过！可以继续开发。');
  } else {
    console.log('\n⚠️  部分 API 测试失败，请检查配置。');
    process.exit(1);
  }
}

main().catch(console.error);
