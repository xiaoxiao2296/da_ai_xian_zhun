// 《大爱仙尊》核心类型定义

// ===== 流派（对应小说修行流派）=====
export type School =
  | '力道'
  | '智道'
  | '炼道'
  | '血道'
  | '食道'
  | '变化道';

// ===== 蛊虫转数（1-9），决定稀有度 =====
// 1-5 凡蛊（可重复），6-9 仙蛊（唯一、强力）
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

// 稀有度档位（用于 UI 配色与掉落权重）
export type Rarity = 'rare' | 'epic' | 'legendary';

// ===== 卡牌效果 =====
export type EffectType =
  | 'attack'      // 造成伤害
  | 'defend'      // 获得真气护盾
  | 'draw'        // 抽牌
  | 'buff'        // 自身增益（攻击力/真元等）
  | 'power'       // 力量：本场常驻攻击增益（势蛊）
  | 'guard'       // 护体：本场常驻，每次获得真元额外 +guard 真元
  | 'gainEnergy'  // 直接获得真元（不增加攻击）
  | 'poison'      // 上中毒（毒）
  | 'bleed'       // 上流血（流血，每回合掉血，无法被真气抵挡）
  | 'weaken'      // 给敌人上【虚弱】：其造成伤害降低
  | 'vulnerable'  // 给敌人上【易伤】：其受到的伤害提高
  | 'heal'        // 回血
  | 'selfDamage'  // 自伤（反噬）：自身扣血，用于"以伤换力"类蛊虫
  | 'replayPlayed' // 重演（仙蛊特效）：再现本回合已打出蛊虫的效果，可指定 school 过滤与 times 次数
  | 'detonate'    // 引爆流血：立即结算等于当前流血层数的伤害并减半层数
  | 'bloodScaling' // 已损生命增益：基础值 + 已损生命每N点额外增益
  | 'gainMaxHp'   // 永久生命上限 +value
  | 'loseMaxHp';  // 永久生命上限 -value

// 卡牌大类（用于 UI 标注与机制区分；后续可按类别实现差异化效果）
export type CardType =
  | 'attack'   // 攻蛊：造成伤害
  | 'skill'    // 术蛊：功能/防御/抽牌/负面状态等（原"蚀蛊"已并入）
  | 'power';   // 势蛊：本场常驻强化

export interface CardEffect {
  type: EffectType;     //卡牌效果
  value?: number;       // 基础数值
  amount?: number;      // 次数/数量（如抽牌张数）
  target?: 'self' | 'enemy';  // 作用对象（默认自身）
  // 递增值（通用递增设置）：当本蛊虫被逐次打出时，该效果的数值 = 基础值(value) + 递增值(increment) × 已打出次数。
  // 适用效果：attack（伤害）、defend（护盾）、selfDamage（自伤）。其它类型忽略递增值。
  increment?: number;
  // 杀招联动：当本回合已打出过同流派蛊虫时，额外效果
  comboType?: EffectType;
  comboValue?: number;
  // 重演（replayPlayed）：过滤重演的流派与次数
  school?: School;        // 重演时过滤的流派；缺省=不限流派
  times?: number;         // 重演次数（默认 1）
  // === 血道引擎扩展字段 ===
  // 吸血护盾：attack 效果结算后，将本次造成伤害的 X% 转化为真气（1.0=100%）
  blockOnDamageRatio?: number;
  // 已损生命增益（bloodScaling）：每 perMissingHp 点已损失生命，额外获得 bonusValue 的增益
  perMissingHp?: number;
  bonusType?: 'attack' | 'defend' | 'heal';
  bonusValue?: number;
  // 引爆流血附加效果（detonate）：引爆后额外造成 X 伤 / 回复 Y 血
  bonusDamage?: number;
  healOnDetonate?: number;
  // gainMaxHp 专属：是否同时回血等量的当前生命
  alsoHeal?: boolean;
  // loseMaxHp 专属：新上限低于当前生命时是否钳制当前血
  clampCurrent?: boolean;
  // selfDamage 可选：以当前生命比例自伤（如 0.5=半血）
  selfDamageRatio?: number;
}

export interface Card {
  id: string;             // 唯一实例 id（运行时生成）
  defId: string;          // 配置定义 id
  name: string;
  rank: Rank;             // 转数
  school: School;         //流派
  rarity: Rarity;         //稀有度
  cost: number;           // 真元消耗（已计入流派专属至宝减费，用于结算与显示）
  baseCost?: number;      // 未减费前的原始消耗（仅当被至宝减费时设置，用于 UI 划线显示）
  desc: string;           // 描述
  effects: CardEffect[];
  upgraded: boolean;      // 是否已强化
  isImmortal?: boolean;   // 是否为仙蛊（唯一）
  upgrade?: Partial<Card>; // 强化后覆盖字段（数值）
  art?: string;            // 卡面图片文件名（位于 public/cards，如 'aijiangcv.png'），缺省则使用文字卡面
  sfx?: string;            // 音效文件名（位于 public/audio，如 'chun_qiu_chan.mp3'），战斗中成功打出该牌时触发播放；缺省则无音效
  exhaust?: boolean;       // 消耗：打出后移出本场（不进弃牌堆）
  retain?: boolean;        // 保留：回合结束时仍留在手牌，不进入弃牌堆
  cardType?: CardType;     // 卡牌大类（攻/术/势），缺省按有无 attack 效果推断
  playCondition?: { hpPercentBelow: number }; // 打出门槛：生命百分比低于该值时才能打出（如 {hpPercentBelow:0.2} 表示血量<20%）
  dudChance?: number;        // 哑火概率（0~1）：打出后按此概率"空放"——效果不生效，但仍被消耗（呼应春秋蝉逆转时光有概率失败）
  forbidDraw?: boolean;      // 打出后本回合禁止再抽卡（惩罚型蛊虫，如通玄蛊）
  onKillGainMaxHp?: number;  // 以此蛊击杀敌人时，永久最大生命 +value
}

export interface CardDef extends Omit<Card, 'id' | 'upgraded'> {
  upgrade?: Partial<Card>;
}

// ===== 敌人 =====
export type IntentType = 'attack' | 'defend' | 'buff' | 'poison' | 'attackDown' | 'charge';

export interface EnemyIntent {
  type: IntentType;
  value?: number;
  desc: string;
}

export interface Enemy {
  id: string;             // 运行时唯一实例 id
  defId: string;          // 敌人定义 id（用于立绘/特性匹配）
  name: string;
  maxHp: number;
  hp: number;
  block: number;          // 真气护盾
  intents: EnemyIntent[]; // 意图池，按回合循环/随机
  intentIndex: number;    // 当前意图指针
  debuffs?: { poison?: number; weak?: number; vulnerable?: number; bleed?: number }; // 蛊毒/虚弱/易伤/流血
  charged?: { damage: number }; // 蓄力中：下回合将释放该伤害
  atkDown?: number;    // 被动减攻（落英缤纷·消蚀气力）：敌人行动伤害 -atkDown
  isBoss?: boolean;
  isElite?: boolean;
}

export interface EnemyDef {
  name: string;
  maxHp: [number, number]; // 随机区间
  intents: EnemyIntent[];
  isBoss?: boolean;
  isElite?: boolean;
}

// ===== 至宝（遗物）=====
export type RelicTrigger =
  | 'combatStart'   // 每场战斗开始
  | 'turnStart'     // 每回合开始
  | 'handEmpty'     // 手牌数为 0 时（回合初抽牌后触发）
  | 'passive';      // 常驻

export interface Relic {
  id: string;
  name: string;
  desc: string;
  trigger: RelicTrigger;
  // 效果数值（如 +真元、+抽牌）
  energyBonus?: number;
  drawBonus?: number;
  hpBonus?: number;
  blockOnTurn?: number;
  healOnWin?: number;     // 每场战斗胜利回复生命
  rarity: Rarity;        // 至宝稀有度（固定，不可锻造）
  school?: School;       // 流派专属（缺省则为通用至宝）
  category?: '通用' | '流派专属'; // 分类标签
  // 流派专属效果
  schoolAttackBonus?: number;    // 该流派攻击伤害加成
  schoolDefendBonus?: number;    // 该流派真气护盾加成
  schoolDrawBonus?: number;      // 该流派额外抽牌
  schoolEnergyDiscount?: number; // 该流派卡牌真元消耗降低
  schoolHealOnPlay?: number;     // 该流派打出卡牌时回血
  schoolDamageOnPlay?: number;   // 该流派打出卡牌时额外造成伤害
  schoolBlockOnCombo?: number;   // 杀招联动时额外真气
  firstTurnOnly?: boolean;       // 仅在本场战斗第 1 回合（turn===0）生效，超出首回合则失效
}

// ===== 奇遇事件 =====
export interface EventOption {
  label: string;
  desc: string;
  // 结果：元石/生命/加卡/加至宝/随机
  result: {
    yuanStone?: number;
    hp?: number;
    maxHp?: number;
    addCard?: string;     // cardDefId
    addRelic?: string;    // relicId
    randomRelic?: boolean;
    text: string;         // 反馈文案
  };
}

export interface GameEvent {
  id: string;
  title: string;
  text: string;
  options: EventOption[];
}

// ===== 地图节点 =====
export type MapNodeType =
  | 'battle'
  | 'elite'
  | 'shop'
  | 'rest'
  | 'event'
  | 'boss';

export interface MapNode {
  id: string;
  row: number;
  col: number;
  type: MapNodeType;
  next: string[];      // 可前往的下一行节点 id
  visited?: boolean;
}

export type Region = '中州' | '北原' | '南疆' | '西漠' | '东海';

export interface GameMap {
  chapter: number;
  region: Region;
  sceneName: string;   // 章节场景名（如「青茅山」「天庭」）
  rows: MapNode[][];
}

// ===== 玩家 =====
// ===== 突破（转数升级系统）=====
// 每一转晋升时从 2 选 1 中获得一项突破；突破以加成或杀招形式提升战力。
export type PerkEffect =
  | { kind: 'maxHp'; value: number }        // 永久最大生命 +value（并立即回复 value）
  | { kind: 'energy'; value: number }       // 每回合真元 +value（永久）
  | { kind: 'block'; value: number }        // 每回合开始 真气+value
  | { kind: 'draw'; value: number }         // 每回合额外抽 value 张蛊虫
  | { kind: 'healOnWin'; value: number }    // 每场战斗胜利回复 value 生命
  | { kind: 'essence'; value: number }      // 仙元上限 +value（突破加成，独立于转数缩放）
  | { kind: 'killmove'; school: School; mode: 'damage' | 'heal' | 'draw' | 'block'; value: number };

export interface Perk {
  id: string;
  name: string;
  desc: string;
  effect: PerkEffect;
}

// ===== 仙道杀招（主动终极技）=====
// 花费为「仙元」(immortal essence)，与真元完全独立
export type KillerEffect =
  | { kind: 'replaySchool'; school: School; bonusPerReplay: number; fallbackDamage: number }
  | { kind: 'reflectIntent'; mult: number; fixedIfNonAttack?: number; vuln?: number; seal?: boolean; selfBlock?: number }
  | { kind: 'multiAttack'; hits: number; value: number; powerDrain?: number; bleed?: number }
  | { kind: 'bigStrike'; value: number; pierceShield?: number; vuln?: number; clearShield?: boolean; stun?: boolean }
  | { kind: 'summon'; value: number; bonus?: number; block?: number }
  | { kind: 'amnesia'; shieldDrain?: number; nextIntentMult?: number };

export interface KillerUpgrade {
  bonusPerReplay?: number; fallbackDamage?: number;
  mult?: number; fixedIfNonAttack?: number; vuln?: number; seal?: boolean; selfBlock?: number;
  hits?: number; value?: number; powerDrain?: number; bleed?: number;
  pierceShield?: number; clearShield?: boolean; stun?: boolean; block?: number; bonus?: number;
  shieldDrain?: number; nextIntentMult?: number;
}

export interface KillerMove {
  id: string; name: string; desc: string;
  cost: number;        // 仙元消耗（与真元无关）
  charges: number;     // 每场基础可用次数
  chg6?: boolean;      // 转数 ≥6 时每场额外 +1 充能
  effect: KillerEffect;
  upgrade?: KillerUpgrade; // 每升 1 转的主数值成长（增量）
}

// 晋升 2 选 1 的选项：既可以是被动突破，也可以是主动仙道杀招
export type LevelUpOption =
  | { kind: 'perk'; perk: Perk }
  | { kind: 'killer'; move: KillerMove };

export interface Player {
  runSeed: number;
  maxHp: number;
  hp: number;
  energy: number;        // 每回合真元
  block: number;
  baseEnergy: number;
  yuanStone: number;     // 元石
  deck: Card[];          // 牌组（抽牌堆来源）
  relics: Relic[];
  attackBuff: number;    // 本回合攻击增益（回合结束清零）
  power?: number;        // 力量：本场常驻攻击增益（势蛊/战魂蛊，整场不清零）
  debuffs?: { poison?: number; weak?: number; vulnerable?: number; bleed?: number }; // 蛊毒/虚弱/易伤/流血（诅咒减攻已合并入「力量」，力量可为负）
  guard?: number;       // 护体：本场常驻，每次获得真元时额外 +guard 真元
  lastBattleSeed?: number; // 上一场战斗的洗牌种子，用于确保相邻战斗卡牌顺序不重复
  level: number;     // 转数（0~10）
  exp: number;       // 当前转内经验
  perks: string[];   // 已获突破 perk id 列表
  killerMoves?: string[];          // 已获仙道杀招 id 列表
  immortalEssence: number;         // 仙元（蛊仙级专属资源，与真元独立）
  essenceCap?: number;              // 突破「仙元上限+1」累计加成（独立于转数缩放）
  levelUpHistory: LevelUpHistoryEntry[]; // 每次转数晋升记录（用于战斗界面查看转数提升详情）
}

/** 转数晋升历史记录：哪一转获得了什么突破/杀招 */
export interface LevelUpHistoryEntry {
  level: number;          // 晋升后的转数
  option: LevelUpOption;  // 所选的突破或仙道杀招
}
