# 更新日志

## [2025-12-28] 文档更新和Node版本升级

### 🔧 配置更新

#### package.json
- ✅ 添加 `engines` 字段，明确要求：
  - Node.js >= 22.0.0
  - npm >= 9.0.0

### 📚 文档修复

#### README.md
1. **Node版本要求更新**
   - 环境要求章节：从 `Node.js >= 20.0.0` 更新为 `Node.js >= 22.0.0`
   - 技术栈章节：从 `Node.js v20+` 更新为 `Node.js >= 22.0.0`

2. **Mermaid图语法修复**
   - ✅ 修复整体架构图：移除所有 `<br/>` 标签，使用空格替代
   - ✅ 修复数据流转详解图：移除所有 `<br/>` 标签
   - ✅ 修复智能体职责分工 mindmap：移除 `<br/>` 标签（mindmap不支持HTML标签）

#### SPEC.md
- ✅ 技术栈章节更新：从 `Node.js v20+` 更新为 `Node.js >= 22.0.0`
- ✅ LLM接口说明：从 `@langchain/openai` 更新为 `@langchain/google-genai`（与实际实现一致）

#### docs/ARCHITECTURE.md
- ✅ 修复分层架构图：移除所有 `<br/>` 标签
- ✅ 修复量化分析师流程图：移除 `<br/>` 标签

### 🐛 问题修复

**问题1：Mermaid图渲染失败**
- **原因**：Mermaid的某些图表类型（如mindmap）不支持HTML标签如 `<br/>`
- **解决方案**：将所有 `<br/>` 替换为空格或移除，保持纯文本格式
- **影响范围**：
  - README.md 中的3个图表
  - ARCHITECTURE.md 中的2个图表

**问题2：Node版本声明不一致**
- **原因**：文档中声明 v20+，但未在 package.json 中强制
- **解决方案**：
  - 统一升级到 Node.js >= 22.0.0
  - 在 package.json 添加 engines 字段进行强制检查
  - 更新所有文档中的版本说明

### ✅ 验证清单

- [x] package.json 添加 engines 字段
- [x] README.md 环境要求更新
- [x] README.md 技术栈说明更新
- [x] README.md 整体架构图修复
- [x] README.md 数据流转图修复
- [x] README.md mindmap图修复
- [x] SPEC.md 技术栈更新
- [x] ARCHITECTURE.md 分层架构图修复
- [x] ARCHITECTURE.md 量化分析师图修复

### 📝 注意事项

**对于开发者：**
- 升级项目前请确保本地 Node.js 版本 >= 22.0.0
- 可使用 `node -v` 检查当前版本
- 推荐使用 nvm 管理Node版本：`nvm install 22 && nvm use 22`

**对于文档贡献者：**
- Mermaid图中避免使用HTML标签（`<br/>`, `<b>`, `<i>` 等）
- 需要换行时使用空格或短横线分隔
- mindmap 图表特别敏感，只支持纯文本节点

### 🔍 测试建议

```bash
# 1. 检查Node版本
node -v  # 应该 >= v22.0.0

# 2. 重新安装依赖
npm install

# 3. 编译项目
npm run build

# 4. 运行测试
npm run dev
```

### 📖 相关文档

- [README.md](./README.md) - 项目主文档
- [SPEC.md](./SPEC.md) - 技术规格说明
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) - 系统架构详解
