# 编程智能体对比：Codex CLI vs Claude Code vs CodeBuddy

> 更新时间：2026年7月  
> 三大 AI 编程智能体的深度横向对比，覆盖架构、模型、功能、生态、定价、适用场景。

---

## 一、产品概览

| 维度 | **Codex CLI** | **Claude Code** | **CodeBuddy** |
|------|--------------|----------------|---------------|
| **开发商** | OpenAI | Anthropic | 腾讯云 |
| **产品形态** | 开源终端 CLI + IDE 插件 | 终端 CLI + IDE 插件 + Web + 桌面 + 移动 | IDE 插件（VS Code / JetBrains）+ 终端 CLI |
| **首发时间** | 2024 重写（Rust），2025–2026 持续迭代 | 2025 初版，2026 进入企业化阶段 | 2024 发布，2026 升级为全流程智能体 |
| **开源** | ✅ 开源（npm `@openai/codex`） | ❌ 闭源 | ❌ 闭源 |
| **核心模型** | GPT-5.5（默认）+ GPT-5.4/5.3-Codex 等多模型可选 | Claude Opus 4.7（默认）+ Opus 5 / Sonnet / Haiku | 腾讯混元大模型 + 多模型调度 |

---

## 二、智能体架构对比

### 2.1 Codex CLI —— 主代理 + 子代理 + 云代理

```
主代理 (GPT-5.5)
 ├─ /spawn 子代理 (GPT-5.4-mini) — 并行隔离执行
 ├─ 生命周期钩子 .codex/hooks.toml
 ├─ 自动审查 (不同模型的第二代理审查 diff)
 └─ Codex Cloud (远程 VM 沙箱执行长任务)
```

**关键特性**：
- **原生子代理**：`/spawn` 命令并行派发多个独立代理，上下文隔离，通过文件/stdout 传递数据
- **自动审查**：可配置第二名代理在提交前审查 diff，阻止高严重性问题
- **生命周期钩子**：`pre-commit` / `post-edit` / `pre-push` 等事件触发自定义脚本
- **Codex Cloud**：将长时间任务发送到 OpenAI 托管 VM 沙箱，本地无须保持运行
- **推理力度控制**：`/reasoning low|medium|high|xhigh` 四档调节

### 2.2 Claude Code —— 团队协作 + 动态工作流 + 例程

```
主代理 (Opus 4.7)
 ├─ Dynamic Workflows — 数十~数百并行子代理
 ├─ Agent View — 统一会话管理面板
 ├─ Routines — 云端排程 / API / Webhook 触发
 ├─ Computer Use — 驱动浏览器/应用执行
 └─ Skills (.claude/skills/) — 领域技能自动匹配
```

**关键特性**：
- **Dynamic Workflows**：数十到数百个子代理并行执行复杂任务，完成前自动检查
- **Routines（例程）**：支持排程、API 调用、GitHub Webhook 触发，云端执行免本机在线
- **Computer Use**：可打开应用、浏览网页、运行开发工具
- **Agent View**：统一面板管理所有 Claude Code 会话
- **Skills 自动匹配**：基于意图自动加载 `.claude/skills/` 中的领域技能
- **Hooks（17 个生命周期事件）**：`tool_use` / `stop` / `prompt_submit` 等完整生命周期钩子
- **Code Onboarding**：数秒内映射并解释整个代码库

### 2.3 CodeBuddy —— 多智能体矩阵 + SPEC 规范驱动 + 自动化

```
主代理
 ├─ Craft 智能体 — 多文件协同开发（20+文件重构）
 ├─ NPC 智能体 — 自主异步打工（2026.7 新发布）
 ├─ 团队模式 — 多成员并行 + 通信协作
 ├─ Skills 系统 — 领域插件（蛊虫设计/微信小游戏/PPT/PDF/Excel等）
 ├─ Automations — 定时/一次性自动化任务
 ├─ MCP 生态 — 微信小游戏调试/预览/真机/发布
 └─ 知识库(RAG) — 企业级知识库检索增强
```

**关键特性**：
- **SPEC 规范驱动**：Doc → Tasks → Changes → Preview 白盒化流程，代码采纳率 44%
- **Craft 智能体**：自主完成 20+ 文件系统重构
- **NPC 智能体**：异步后台打工，开发者离线后继续执行
- **团队模式**：多 Agent 并行协作，彼此通信、分配任务
- **Skills 插件市场**：蛊虫卡牌设计、微信小游戏调试、PPT/PDF/Excel 文档生成、浏览器自动化等
- **Automations**：支持定时循环（RRULE）和一次性（scheduledAt）任务
- **企业集成**：TAPD 项目管理、腾讯云原生构建、私有化部署、数据不落盘

---

## 三、MCP（Model Context Protocol）支持

| 能力 | **Codex CLI** | **Claude Code** | **CodeBuddy** |
|------|:---:|:---:|:---:|
| MCP 客户端 | ✅ 一级支持 | ✅ 一级支持 | ✅ 内置支持 |
| MCP 注册表 | ✅ `codex mcp install` | ✅ 社区注册表 | ✅ 插件市场 |
| 自定义 MCP 服务 | ✅ | ✅ | ✅ |
| MCP 特有生态 | GitHub、文件系统等 | GitHub、Figma、Postgres、Playwright 等 | 微信小游戏（调试/预览/真机/发布）、知识库 RAG |

---

## 四、模型矩阵

### Codex CLI
| 模型 | 速度 | 适用场景 |
|------|------|---------|
| GPT-5.5（默认） | 8–25s/轮 | 日常编码、重构、调试 |
| GPT-5.4 | 8–20s/轮 | 专业工作备选 |
| GPT-5.4-mini | 3–8s/轮 | 子代理、成本敏感任务 |
| GPT-5.3-Codex | 12–40s/轮 | 长时间自主代理循环 |
| Codex-Spark | <1s/轮 | 行内补全（需 Pro） |
| GPT-5.2 | 15–35s/轮 | 深度调试 / 第二意见 |

### Claude Code
| 模型 | 特点 | 适用场景 |
|------|------|---------|
| Opus 4.7（默认） | 最强推理 | 复杂架构、系统重构 |
| Opus 5 | 最新旗舰（含 Fast Mode） | 企业级高负载 |
| Sonnet 4 | 平衡性能/成本 | 日常编码 |
| Haiku | 极速轻量 | 快速补全、简单任务 |

### CodeBuddy
| 模型 | 特点 | 适用场景 |
|------|------|---------|
| 腾讯混元大模型 | 主力引擎 | 通用编程任务 |
| 多模型调度 | 按任务类型择优调度 | 自动匹配最优模型 |

---

## 五、核心能力全景对比

| 能力维度 | **Codex CLI** | **Claude Code** | **CodeBuddy** |
|----------|:---:|:---:|:---:|
| **子代理/多代理** | ✅ 原生 /spawn | ✅ Dynamic Workflows（数百并行） | ✅ 团队模式 + NPC 异步代理 |
| **生命周期钩子** | ✅ .codex/hooks.toml | ✅ 17 个事件 .claude/hooks/ | ✅ Automations 定时/事件触发 |
| **自动代码审查** | ✅ 内置，可配置审查模型 | ⚠️ 需手动设置子代理 | ✅ Code Review 技能 |
| **云端远程执行** | ✅ Codex Cloud（VM 沙箱） | ✅ Routines（云端排程） | ✅ 腾讯云原生构建 |
| **Computer Use** | ✅ 浏览器操作 | ✅ 浏览器 + 应用 + 开发工具 | ✅ 浏览器自动化（Playwright） |
| **图像理解** | ✅ 截图/Figma/白板照片 | ✅ 多模态（Opus 系列） | ✅ 图像生成 + 读取 |
| **Skills 系统** | ⚠️ 通过子代理模拟 | ✅ .claude/skills/ 自动匹配 | ✅ 插件市场，多领域技能 |
| **SPEC 规范驱动** | ❌ | ❌ | ✅ Doc→Tasks→Changes→Preview |
| **知识库 RAG** | ⚠️ 通过 MCP 间接 | ⚠️ 通过 MCP 间接 | ✅ 内置企业知识库检索 |
| **定时自动化** | ❌ | ✅ Routines 排程 | ✅ Automations（RRULE/一次性） |
| **微信生态** | ❌ | ❌ | ✅ 小程序/小游戏调试预览真机发布 |
| **Git 集成** | ✅ | ✅ GitHub/GitLab PR | ✅ |
| **IDE 集成** | VS Code / JetBrains / 终端 | VS Code / Cursor / JetBrains / Web / 移动 / Slack | VS Code / JetBrains |
| **多语言支持** | 通用 | 通用 | 200+ 语言（含 Rust/Swift） |
| **上下文窗口** | 大 | 大 | 百万级 Token |

---

## 六、配置文件结构对比

### Codex CLI
```
.codex/
 ├─ hooks.toml        # 生命周期钩子
 ├─ config.toml       # 自动审查、审查模型
 └─ cloud-env.yaml    # 云任务运行环境
 ~/.codex/auth.json   # 认证 token
```

### Claude Code
```
.claude/
 ├─ CLAUDE.md               # 项目级系统提示（每次自动读取）
 ├─ settings.json            # 权限、模型、MCP、环境变量
 ├─ commands/                # 自定义 slash commands
 ├─ skills/                  # 领域技能（自动意图匹配）
 ├─ agents/                  # 子智能体定义
 └─ hooks/                   # 17 个生命周期事件脚本
```

### CodeBuddy
```
.codebuddy/
 ├─ automations/             # 自动化任务配置（TOML）
 │   └─ <id>/automation.toml
 ├─ teams/                   # 团队协作数据
 └─ brain/                   # 会话记忆/Artifacts
```

---

## 七、定价对比

| 方案 | **Codex CLI** | **Claude Code** | **CodeBuddy** |
|------|--------------|----------------|---------------|
| **个人版** | CLI 工具免费，模型按 API Token 计费 | Pro $20/月（含基础额度） | **免费** |
| **进阶版** | ChatGPT Pro（含 Codex-Spark）| Max $100–$200/月 | - |
| **企业版** | 按 Token + Codex Cloud 计费 | Team/Enterprise 按席位 | **78 元/人/月起** |
| **API 按量** | GPT-5.5 按 Token（输出比 Opus 少 ~72%）| Opus 4.7: $5/$25 每百万 Token（输入/输出） | 按腾讯云计费 |
| **性价比总结** | 中等（输出简洁带来隐形成本优势） | 较高（按 Token 计，复杂任务消耗大） | **最优（个人免费 + 企业低价）** |

---

## 八、优势与不足

### Codex CLI
| 优势 | 不足 |
|------|------|
| 开源，社区活跃 | 地区限制（HTTP 451）需代理 |
| 模型选择最丰富（6 个模型） | OAuth 仅 OpenAI 账号 |
| 输出最简洁（比 Opus 少 ~72% Token） | 无内置 SPEC/规范驱动流程 |
| 推理力度可调（4 档） | 国内生态集成弱 |
| Codex Cloud 远程执行免本地在线 | 企业级管控不如其他二者 |

### Claude Code
| 优势 | 不足 |
|------|------|
| 架构推理能力最强 | Token 消耗大（输出冗长 ~40%） |
| Dynamic Workflows 数百代理并行 | 定价较高（$20 起） |
| 部署面最广：终端/IDE/Web/移动/Slack | Computer Use 仍为研究预览 |
| Routines 云排程生态成熟 | 国内访问不稳定 |
| .claude 标准化配置结构 | 无微信生态支持 |

### CodeBuddy
| 优势 | 不足 |
|------|------|
| **国内生态第一**：微信小程序/小游戏 + 腾讯云 | 仅 VS Code / JetBrains，无独立桌面版 |
| **个人完全免费**，企业版 78 元/月起 | 模型选择不如 Codex 丰富 |
| SPEC 规范驱动（Doc→Tasks→Changes→Preview） | 国际化/英文生态较弱 |
| NPC 异步智能体（离线继续打工） | 开源社区不如 Codex |
| Skills 插件市场 + 企业知识库 RAG | 海外访问腾讯云服务受限 |
| 数据不落盘 + 企业安全扫描 | CLI 模式相对较新 |

---

## 九、选型建议

| 需求场景 | 推荐工具 | 理由 |
|----------|---------|------|
| **国内企业安全开发** | **CodeBuddy** | 私有化部署 + 数据不落盘 + 安全扫描 + 低价 |
| **微信生态开发**（小程序/小游戏） | **CodeBuddy** | 唯一内置真机预览/调试/发布全流程 |
| **开源项目 / 国际化团队** | **Codex CLI** | 开源 + 多模型 + 全球社区 |
| **复杂架构重构 / 长链推理** | **Claude Code** | Opus 推理最强 + Dynamic Workflows |
| **全栈快速原型** | **CodeBuddy** / **Claude Code** | SPEC 驱动高效 / 多文件编辑强 |
| **个人学习 / 预算敏感** | **CodeBuddy**（免费） > **Codex CLI** | 零成本起步 > 开源免费 CLI |
| **企业云端自动化** | **Claude Code**（Routines） > **Codex CLI**（Cloud） | 云排程成熟 > VM 沙箱 |
| **多模型灵活切换** | **Codex CLI** | 6 个模型按需选择，推理力度可调 |

---

## 十、总结

2026 年的编程智能体市场已形成三足鼎立格局：

- **Codex CLI**：开放性最强、模型最丰富的"全能选手"，开源生态和 Codex Cloud 是差异化杀手锏
- **Claude Code**：推理能力最强、企业流程最完整的"深度思考者"，Dynamic Workflows 和 Routines 适合大规模工程
- **CodeBuddy**：国内生态最完善的"务实派"，免费 + SPEC 规范驱动 + 微信全链路 + NPC 异步代理，在中国市场具备不可替代性

三者的能力边界正在快速融合（都支持 MCP、子代理、钩子），真正的差异体现在**生态绑定**（微信 vs GitHub vs API）、**定价模式**（免费 vs 月费 vs Token）和**核心模型能力**（推理深度 vs 输出简洁 vs 国内合规）。

> 建议团队根据主力技术栈和国内/海外重心选择 1-2 个组合使用，而非 All-in-One。
