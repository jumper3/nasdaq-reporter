import { StateGraph, END, START, Annotation } from "@langchain/langgraph";
import { BaseMessage } from "@langchain/core/messages";
import { MarketData, RiskLevel } from "./types/state.js";
import { marketResearcher } from "./agents/researcher.js";
import { quantitativeAnalyst } from "./agents/analyst.js";
import { riskGuardian } from "./agents/risk_guardian.js";
import { investmentAdvisor } from "./agents/advisor.js";

// 使用 Annotation 定义状态
const GraphState = Annotation.Root({
  userQuery: Annotation<string>,
  marketData: Annotation<MarketData | undefined>,
  newsSummary: Annotation<string | undefined>,
  sentimentScore: Annotation<number | undefined>,
  riskLevel: Annotation<RiskLevel | undefined>,
  finalReport: Annotation<string | undefined>,
  messages: Annotation<BaseMessage[]>({
    reducer: (left, right) => left.concat(right),
    default: () => []
  })
});

/**
 * 构建 LangGraph 工作流
 * 
 * 工作流程：
 * START -> Market Researcher -> Quantitative Analyst -> Risk Guardian -> Investment Advisor -> END
 */
export function buildGraph() {
  // 创建状态图
  const workflow = new StateGraph(GraphState);

  // 添加节点
  workflow.addNode("researcher", marketResearcher as any);
  workflow.addNode("analyst", quantitativeAnalyst as any);
  workflow.addNode("risk_guardian", riskGuardian as any);
  workflow.addNode("advisor", investmentAdvisor as any);

  // 定义工作流边（节点之间的连接）
  workflow.addEdge(START, "researcher" as any);
  workflow.addEdge("researcher" as any, "analyst" as any);
  workflow.addEdge("analyst" as any, "risk_guardian" as any);
  workflow.addEdge("risk_guardian" as any, "advisor" as any);
  workflow.addEdge("advisor" as any, END);

  // 编译图
  return workflow.compile();
}

/**
 * 运行投资建议生成流程
 * @param userQuery 用户查询（可选，默认为生成周度报告）
 * @returns 最终状态，包含投资建议报告
 */
export async function runInvestmentAnalysis(
  userQuery: string = "生成本周的纳斯达克100定投策略报告"
) {
  console.log('🚀 启动投资分析流程...\n');
  console.log(`用户查询: ${userQuery}\n`);
  console.log('='.repeat(60));

  // 构建图
  const graph = buildGraph();

  // 初始状态
  const initialState = {
    userQuery,
    marketData: undefined,
    newsSummary: undefined,
    sentimentScore: undefined,
    riskLevel: undefined,
    finalReport: undefined,
    messages: []
  };

  // 执行图
  try {
    const finalState = await graph.invoke(initialState);
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ 分析流程完成！\n');
    
    return finalState;
    
  } catch (error) {
    console.error('\n' + '='.repeat(60));
    console.error('❌ 分析流程出错:', error);
    throw error;
  }
}
