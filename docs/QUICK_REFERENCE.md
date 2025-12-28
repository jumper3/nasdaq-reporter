# 快速参考

## 🚀 常用命令

```bash
# 开发运行
npm run dev

# 编译项目
npm run build

# 生产运行
npm start

# 测试 API 连接
npm run test-api
```

## 📊 架构图速览

### 核心流程
```
START → Researcher → Analyst → Guardian → Advisor → END
  ↓         ↓          ↓          ↓          ↓
市场数据   AI分析   风险评估   投资建议   报告输出
```

### 智能体职责
| 智能体 | 职责 | 关键输出 |
|-------|------|----------|
| 🔍 Researcher | 数据收集 | marketData, newsSummary |
| 📊 Analyst | 量化分析 | sentimentScore (0-100) |
| 🛡️ Guardian | 风险评估 | riskLevel (4级) |
| 💼 Advisor | 投资建议 | finalReport (Markdown) |

## 🎯 风险等级

| 等级 | 标识 | 建议操作 | 触发条件 |
|-----|------|---------|---------|
| CRITICAL | 🔴 | 停止定投 | RSI>80 或极端条件 |
| HIGH | 🟠 | 减半定投 | RSI>70 或价格大幅偏离 |
| MEDIUM | 🟡 | 正常定投 | 正常市场波动 |
| LOW | 🟢 | 考虑加仓 | 各项指标健康 |

## 📈 技术指标

### RSI (相对强弱指数)
```
> 70  : 超买 ⚠️
30-70 : 中性 ✅
< 30  : 超卖 📉
```

### MA200 (200日移动平均线)
```
价格 > MA200 : 牛市趋势 📈
价格 < MA200 : 熊市趋势 📉
偏离度      : 趋势强度指标
```

## 🔧 配置文件

### .env
```env
GOOGLE_API_KEY=your_google_api_key
TAVILY_API_KEY=your_tavily_api_key
```

### src/config.ts
```typescript
export const CONFIG = {
  GEMINI: {
    MODEL_NAME: "gemini-pro",  // 修改模型
    TEMPERATURE_ANALYST: 0.3,
    TEMPERATURE_ADVISOR: 0.5,
  },
  MARKET_DATA: {
    DEFAULT_TICKER: "QQQ",     // 修改股票代码
    HISTORY_DAYS: 300,
    RSI_PERIOD: 14,
    MA_PERIOD: 200,
  },
  RISK: {
    RSI_OVERBOUGHT: 70,        // 调整阈值
    RSI_CRITICAL: 80,
    // ...
  }
};
```

## 🐛 常见问题

### 1. Google API 404 错误
```bash
# 解决方案: 修改模型名称
# 编辑 src/config.ts
MODEL_NAME: "gemini-1.5-flash"  # 或其他可用模型
```

### 2. 配额超限
```bash
# 错误: You exceeded your current quota
# 解决方案: 等待配额重置或使用新 API Key
```

### 3. 数据不足
```bash
# 错误: 需要至少 200 个数据点
# 已自动修复: 系统获取 300 天数据
```

### 4. Yahoo Finance 警告
```bash
# [Deprecated] historical() API warning
# 可忽略: 系统自动处理映射
```

## 📁 输出文件

### 报告位置
```
reports/
└── nasdaq-report-YYYY-MM-DDTHH-MM-SS.md
```

### 报告格式
```markdown
# 纳斯达克100定投策略 - 周度报告
生成时间：2025/12/28 20:15:00

## 📊 市场现状
当前 QQQ 价格...

## 🎯 本周操作建议
**风险等级**: 🟠 HIGH
建议：减半定投...

## ⚠️ 风险提示
- 波动加剧...

## 📈 后市展望
技术面显示...
```

## 🔄 数据流

```
User Input
    ↓
[CLI Entry]
    ↓
[LangGraph Orchestration]
    ↓
┌─────────────────────────────┐
│  Market Researcher          │
│  ├─ Yahoo Finance API       │
│  ├─ Tavily Search API       │
│  └─ Calculate Indicators    │
└─────────────────────────────┘
    ↓
┌─────────────────────────────┐
│  Quantitative Analyst       │
│  ├─ Google Gemini AI        │
│  └─ Rule Engine (Fallback)  │
└─────────────────────────────┘
    ↓
┌─────────────────────────────┐
│  Risk Guardian              │
│  ├─ RSI Check (Pure Code)   │
│  ├─ Trend Check           ├─ Volatility Check        │
│  └─ Sentiment Check         │
└─────────────────────────────┘
    ↓
┌─────────────────────────────┐
│  Investment Advisor         │
│  ├─ Google Gemini AI        │
│  └─ Template (Fallback)     │
└─────────────────────────────┘
    ↓
[Output]
├─ Terminal Display
└─ Save to reports/
```

## 📚 学习路径

### 初学者
1. 阅读 [README.md](../README.md)
2. 运行 `npm run dev`
3. 查看生成的报告

### 开发者
1. 阅读 [SPEC.md](../SPEC.md)
2. 查看 [docs/ARCHITECTURE.md](./ARCHITECTURE.md)
3. 修改 `src/config.ts` 测试参数

### 贡献者
1. 阅读 [docs/SUMMARY.md](./SUMMARY.md)
2. 了解优化策略
3. 提交 Pull Request

## 🔐 安全提示

- ❌ 不要提交 `.env` 文件到 Git
- ✅ 使用 `.env.example` 作为模板
- ✅ 定期轮换 API Keys
- ✅ 监控 API 配额使用

## 💡 最佳实践

### 定期运行
```bash
# 建议每周运行一次
crontab -e

# 添加定时任务 (每周一上午9点)
0 9 * * 1 cd /path/to/nasdaq-ai-agent && npm start
```

### 报告管理
```bash
# 查看最新报告
cat reports/$(ls -t reports/ | head -1)

# 清理30天前的旧报告
find reports/ -name "*.md" -mtime +30 -delete
```

### 参数调优
```typescript
// 保守策略
RISK: {
  RSI_OVERBOUGHT: 65,  // 更早警告
  RSI_CRITICAL: 75,
}

// 激进策略
RISK: {
  RSI_OVERBOUGHT: 75,  // 更晚警告
  RSI_CRITICAL: 85,
}
```

## 📞 获取帮助

- 📖 查看文档: [docs/](./docs/)
- 🐛 报告问题: GitHub Issues
- 💬 讨论: GitHub Discussions

---

**提示**: 本参考卡片包含最常用的信息。详细文档请查看完整文档目录。
