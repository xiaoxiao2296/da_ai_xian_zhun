# CODEBUDDY.md This file provides guidance to CodeBuddy when working with code in this repository.

《大爱仙尊》是一款纯前端的 Roguelike 卡牌爬塔网页游戏，背景取材于小说《蛊真人》。蛊虫=卡牌、真元=能量、流派=卡牌阵营、仙蛊=唯一的史诗卡、五域=塔的章节。核心循环：随机生成分支塔图 → 选节点前进 → 战斗/事件/商铺/休整 → 成长（拿蛊、拿至宝、开窍、强化）→ 登顶或陨落。

## 常用命令

### 安装依赖
`cmd /c "npm install"`（Windows PowerShell 会禁用裸 `npm` 脚本，所有 npm 命令需用 `cmd /c "..."` 包裹）。

### 开发服务器
`cmd /c "npm run dev"` 启动 Vite，默认 http://localhost:5173。代码中 `vite.config.ts` 已设 `host:true`、`port:5173`。

### 类型检查 + 生产构建
`cmd /c "npm run build"` 等价于 `tsc && vite build`。`tsc` 用 `noEmit` 仅做类型检查（`tsconfig.json` 开启 `strict`），`src/**/*.test.ts` 被排除在构建之外。

### 预览构建产物
`cmd /c "npm run preview"` 启动 Vite preview 服务。

### 运行单个逻辑测试
`npx tsx src/game/combat.test.ts`（或 `map.test.ts` / `flow.test.ts` / `relics.test.ts` / `data/config.test.ts`）。测试是手写断言脚本（非 vitest），失败直接 `process.exit(1)` 报错。

### 运行所有逻辑测试
依次 `npx tsx src/game/combat.test.ts && npx tsx src/game/map.test.ts && npx tsx src/game/flow.test.ts && npx tsx src/game/relics.test.ts && npx tsx src/data/config.test.ts`。

### 配置工具自测试（重点）
`npx tsx src/data/config.test.ts` 专门回归「图形化配置工具」依赖的数据编解码与字段覆盖：**每次修改卡牌/至宝数据结构或 `csv.ts` 后都必须跑它**。它校验：① `playCondition` 在引擎对象 `{hpPercentBelow}` 与工具文本 `hpPercentBelow=0.2` 之间编解码互转正确；② 卡片经 CSV 往返（`cardDefToRow`→`rowToCardDef`）后 `playCondition`/`upgrade`/`effects` 不丢；③ 每张蛊虫/至宝的字段都被 `CARD_FIELDS`/`RELIC_FIELDS` 覆盖（否则配置工具无法编辑该字段，会与实际脱节）。

## 架构总览

整体是一个**数据驱动、逻辑与 UI 分离**的单页应用：**配置数据 → 纯逻辑引擎 → Zustand 全局状态 → 场景组件**。把握这个分层是高效开发的关键。

### 1. 数据配置层 `src/data/`（被逻辑层消费，不与 React 耦合）
- `cards.ts`：`CARD_DEFS` 记录表，键为 `defId`。每张蛊虫含 `school`（流派）、`cost`（真元）、`effects`（效果数组）、`upgrade`（强化覆盖值）、`isImmortal`（仙蛊唯一标记）。末尾由 `CARD_DEFS` 推导 `REWARD_POOL`（凡蛊）与 `IMMORTAL_POOL`（仙蛊）。
- `enemies.ts`：`ENEMY_DEFS`，含 `maxHp` 随机区间与 `intents` 意图池（按 `intentIndex` 循环）。`isBoss`/`isElite` 影响难度与奖励。
- `relics.ts`：`RELIC_DEFS`，至宝（被动增益），`trigger` 分 `combatStart`/`turnStart`/`passive`，数值字段如 `energyBonus`/`drawBonus`/`hpBonus`/`blockOnTurn`。流派专属至宝（仅对 `school` 匹配流派生效）还含 `schoolEnergyDiscount`/`schoolDamageOnPlay`/`schoolHealOnPlay`/`schoolDrawBonus`/`schoolAttackBonus`(攻击伤害加成%)/`schoolDefendBonus`(护盾加成%)/`schoolBlockOnCombo`(杀招联动时获真气)；这些字段由 `combat.ts` 消费，**改动至宝数据后务必同步更新测试或引擎**，避免描述与实现再次脱节。
- `events.ts`：`EVENT_DEFS`，奇遇事件与选项结果（元石/生命/加卡/加至宝）。
- `settings.ts`：全局初始化配置 `GameSettings`（`startingDeck` 初始牌组 / `startingRelics` 初始至宝 / `drawPerTurn` 每回合抽牌数）。模块级可变单例 `SETTINGS` 在运行时被配置工具或 `settings.csv` 覆盖；`combat.ts` 起手/回合抽牌读取 `SETTINGS.drawPerTurn`，`gameStore.ts` 的 `makeInitialPlayer` 按 `SETTINGS.startingDeck`/`startingRelics` 构建初始牌组与遗物。`applySettingsCsv`/`settingsToCsv` 提供 key,value 格式 CSV 编解码（列表值用 `;` 分隔）。

新增内容（如新蛊虫、敌人）优先在此加配置，逻辑层会自动消费，无需改战斗/地图代码。

### 2. 纯逻辑引擎层 `src/game/`（无 React 依赖，可单测）
- `types.ts`：所有领域类型（`Card`、`Enemy`、`Relic`、`GameEvent`、`MapNode`、`GameMap`、`Player`、`School`、`EffectType`、`Rarity`、`MapNodeType`、`Region`）。注意 `CombatState` 并不在这里，它定义在 `combat.ts`。
- `combat.ts`：回合制战斗引擎，是整个游戏最核心的模块。导出 `CombatState`（战斗内聚状态：玩家副本、敌人、抽牌堆/手牌/弃牌堆、`turn`、`comboSchool`、`over`/`result`、日志）及 `startCombat`/`playCard`/`endTurn`/`drawCards`/`instantiateCard`/`applyUpgrade`/`makeEnemy`/`chapterScale`。关键机制：
  - **杀招联动**：`combat.ts:169` 的 `combo = state.comboSchool === card.school`，同流派牌在本回合内连续打出时触发 `comboType/comboValue` 额外效果；`comboSchool` 在回合结束（`endTurn`）清零。
  - **难度缩放**：`chapterScale`/`chapterHpScale` 让敌人伤害随章节递增（约每章 +18% 伤、+12% 血）。
  - **伤害浮动**：`rollDamage` 做 ±15% 随机；中毒（poison）每回合 -N 且 N 递减 1。
  - **抽牌数量**：起手与回合结束抽牌不再硬编码 5，改为读取 `SETTINGS.drawPerTurn`（由配置工具「设置」标签或 `settings.csv` 控制）。
  - 函数直接**就地修改**传入的 `CombatState`（非纯函数式不可变），调用方负责再 `set({...})` 触发渲染。
- `map.ts`：`generateMap(chapter)` 生成分支塔图 `GameMap`（`rows: MapNode[][]`），首行 1 个战斗节点、末行 1 个 BOSS，中间按 `TYPE_WEIGHTS` 加权随机并构建有向边（`next`）。区域按 `REGIONS[(chapter-1)%5]` 循环。
- `*.test.ts`：对应逻辑的断言脚本。

### 3. 全局状态层 `src/store/gameStore.ts`（Zustand，串联一切）
这是 UI 与逻辑之间的唯一枢纽。持有 `scene`、`map`、`player`、`combat`、`currentNode`、`rewardCards`、`rewardRelic`、`immortalTaken`、`relicsTaken` 等，并暴露全部 actions（`startGame`/`selectNode`/`playHandCard`/`endCombatTurn`/`chooseReward`/`resolveEvent`/`buyCard`/`buyRelic`/`restHeal`/`restUpgrade`/`leaveNode`/`nextChapter`/`restart`）。
- 战斗 action 仅做薄封装：调用 `combat.ts` 的纯函数后，把玩家 `hp/block` 同步回 `player`，并在 `combat.over` 时调内部 `finishCombat` 分发奖励或结算。
- **唯一性约束**靠 `immortalTaken`/`relicsTaken` 数组维护（仙蛊与至宝每局至多 1 张），奖励/购买时校验。
- 内部辅助函数 `finishCombat`/`pickRewardCards`/`cardRankPrice`/`advanceAfterNode` 处理胜负、3 选 1 奖励、元石价格、章节推进。

### 4. 场景路由与 UI 层
- `src/App.tsx`：根据 `scene` 字段（`'title'|'map'|'battle'|'reward'|'event'|'shop'|'rest'|'result'`）渲染对应场景组件，并常驻 `InkBackground` 与 `BgmToggle`。改新增界面需同时在此加分支。
- `src/scenes/`：每个场景是一个自包含页面组件，从 `useGame` 读取所需字段并调用 store actions。例如 `BattleScene` 渲染手牌/敌人意图/真元/护盾与「结束回合」；`MapScene` 渲染分支图与可走节点（`currentNode.next` 决定可前往节点）；`RewardScene` 做 3 选 1。
- `src/components/`：无状态的展示型小组件（`Card` 卡面、`PlayerPortrait`/`EnemyPortrait` 立绘、`CollectionPanel` 收藏、`RelicCard`、`InkBackground` 水墨背景、`BgmToggle` 背景音乐开关）。

### 5. 图形化配置工具（修改数据后必须同步适配并自测）
- `src/scenes/ConfigScene.tsx` + `ConfigEditors.tsx`：可视化编辑卡牌/至宝/初始设置，支持「应用」（仅本次运行生效）与「导出 CSV」（覆盖 `public/data/`）。三个标签页：
  - **蛊虫（卡牌）**：左侧按流派分组的「目录」侧栏，可搜索并点击跳转到对应蛊虫；右侧纵向卡片式编辑面板。
  - **至宝（遗物）**：表格编辑，每个至宝一行。
  - **设置（初始）**：编辑初始牌组（下拉选卡+增删）、初始至宝（下拉选至宝+增删）、每回合抽牌数（数字输入）。
  - 标签页渲染通过**三层三元嵌套**切换：`tab === 'card' ? (蛊虫布局) : tab === 'relic' ? (至宝表格) : null`，`settings` 面板单独 `{tab === 'settings' && (...)}` 渲染在下方。修改 `Tab` 联合类型或新增标签页时，务必同步更新这两个渲染分支，避免标签内容串页。
- 数据编解码在 `src/data/csv.ts`：`CARD_FIELDS`/`RELIC_FIELDS` 是字段元数据（决定工具渲染哪些输入控件）；`encodeEffects`/`encodeUpgrade`/`encodePlayCondition` 把嵌套结构（效果/强化/打出门槛）序列化为文本，对应 `decode*` 还原。`src/data/configLoader.ts` 负责运行时加载/应用/导出，涵盖 `cards.csv`/`relics.csv`/`settings.csv` 三份配置文件。
- **适配铁律**：凡在 `cards.ts`/`relics.ts`/`types.ts` 新增、删除或重命名字段，必须同步更新 `csv.ts` 的 `CARD_FIELDS`/`RELIC_FIELDS`（并在 `ConfigScene` 的 `basicKeys`/`renderControl` 中处理其显示，例如对象型字段 `playCondition` 不能裸用 `String()` 否则显示 `[object Object]`），否则配置工具会与游戏实际脱节。改完务必跑 `npx tsx src/data/config.test.ts` 回归。
- **配置工具 UI 排版测试**：每次修改 `ConfigScene.tsx` 或 `config.css` 后，需**启动开发服务器并手动切换三个标签页**，确认：①每个标签页内容独立不串页（如设置标签不出现至宝表格）；②目录搜索/跳转/scroll-spy 高亮正常；③卡片式编辑面板字段渲染正确（特别是 `playCondition` 不显示 `[object Object]`）；④设置标签中下拉选项完整（cardOptions/relicOptions 从 `CARD_DEFS`/`RELIC_DEFS` 实时获取）。

### CSV 数据写入注意事项与正确流程

运行时游戏只读 `public/data/*.csv`（`configLoader.ts` 的 `loadConfigFromFiles` 用 `fetch` 拉取后**覆盖**内置 `CARD_DEFS`/`RELIC_DEFS`），因此**改动 `src/data/cards.ts`/`relics.ts` 不会自动反映到运行实例**。新增/修改卡牌、至宝必须同步落到对应 CSV，否则配置工具与战斗都看不到。

正确流程：
1. 在 `src/data/cards.ts`（或 `relics.ts`/`settings.ts`）加/改定义作为默认值（`cards.ts` 还会推导 `REWARD_POOL`/`IMMORTAL_POOL`）。
2. 在 `public/data/cards.csv`（或 `relics.csv`/`settings.csv`）增加/修改对应行，**字段数必须严格等于表头列数**（`cards.csv` 当前 19 列，列顺序以 `CARD_FIELDS` 为准）。少写字段会让后续所有列整体左移——典型症状：描述栏显示成升级编码串、`upgrade` 解析为 `undefined`（本次即因漏写 2 个字段导致整行左移 2 位，描述错位、无解强化）。
3. 编码串格式：`effects` 用 `;` 分多个效果、`|` 分 `key=value`（首字段为类型，如 `bleed|value=4|target=enemy`）；`upgrade` 用 ` ## `（前后带空格）分隔 `effects:`/`desc:`/`cost:` 等子字段（如 `effects:bleed|value=6|target=enemy ## desc:流血 6`）。描述内若含英文逗号需整字段用双引号包裹；全角逗号 `，` 不是分隔符，不会破坏解析。
4. 最稳妥：直接打开图形化配置工具编辑后点「导出 CSV」自动生成对齐行；或写一次性 tsx/Node 脚本读取文件、按整行文本替换再写回。
5. 改完务必跑 `npx tsx src/data/config.test.ts` 回归（校验 CSV 往返 `playCondition`/`upgrade`/`effects` 不丢、字段全被 `CARD_FIELDS`/`RELIC_FIELDS` 覆盖）。
6. 启动/硬刷新浏览器（`fetch` 用 `cache:'no-store'` 保证重拉；dev 下 `?raw` 走 HMR）让新 CSV 生效。

避坑：
- 不要用 `replace_in_file` 直接编辑含中文/CRLF 的 CSV——极易因不可见字符或换行符导致精确匹配失败；改用 Node 脚本读取文件、探测编码（多为 UTF-8，警惕 GBK 让中文变乱码）、整行字符串替换后写回，保留原换行符。
- 落地前用临时 `parseCsv`+`rowToCardDef` 脚本对比待改行与正常行（如毒蛊 `du_gu`）的解析结果，确认两者 `desc`/`effects`/`upgrade` 字段数一致，避免列错位。

### 数据流要点（改 bug 时的心智模型）
1. 玩家在 `MapScene` 点节点 → `selectNode` 标记访问并按 `node.type` 进入对应场景（`battle/elite/boss` 调 `startCombat` 生成 `combat`）。
2. 战斗：`playHandCard`/`endCombatTurn` 调 `combat.ts`，就地改 `combat` 后同步 `player.hp`，结束则 `finishCombat` → `scene='reward'`。
3. 奖励/事件/商铺/休整结束后统一走 `advanceAfterNode`：玩家死亡→`result(lose)`，BOSS→`result(win)`（再 `nextChapter` 生成新章地图），否则回 `map` 继续向上爬。

### 关键约束与约定
- **不引入图片资源**（设计偏好）：美术主体用 CSS 文字图标+配色区分五域/流派，保持轻量（设计文档备注）。静态资源已统一收敛到 `public/` 下并按类别分目录：`public/audio/`（音效）、`public/backgrounds/`（背景图 duiyi/wuzu）、`public/cards/`（卡面图）、`public/portraits/`（立绘）、`public/data/`（cards.csv / relics.csv / settings.csv 三份运行时配置文件）。原先散落在 `src/assets/` 的资源已迁移至此，卡面/立绘/背景均按 `/cards/`、`/portraits/`、`/backgrounds/` 静态路径引用，音效按 `/audio/` 引用。
- **环境限制**：Windows + PowerShell 下 npm 脚本被禁，所有 `npm`/`npx` 命令用 `cmd /c "..."` 执行；测试用 `npx tsx` 直跑 TS，避免引入 vitest 配置。
- **类型检查**：`tsconfig` 启用 `strict`，但 `noUnusedLocals`/`noUnusedParameters` 关闭；`src/**/*.test.ts` 不参与构建。
- 设计文档在 `docs/plans/游戏数值及机制.md`（数值与机制总览——卡牌/至宝/敌人/事件/经济数值与平衡映射以这份为准）与 `docs/plans/力道体系_设计方案.md`（力道体系专项设计）。上述文档需与 `src/data/*.ts` 实际实现保持一致；卡牌设计师 Skill 的引用资料 `references/game_design.md` 亦以此为基准。
