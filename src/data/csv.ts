// =============================================================
// csv.ts —— 配置数据 ↔ 表格(CSV) 的编解码层
// -------------------------------------------------------------
// 设计目标（对应「目标一：数据驱动」）：
//   · 卡牌 / 至宝的全部数值与类别都落在可被人直接编辑的表格里；
//   · 表格用 CSV 存储（Excel / WPS / 记事本 均可打开），无需编程知识；
//   · 嵌套结构（effects / upgrade）用紧凑的「编码串」表达，配合图形化
//     工具（ConfigScene）可直接编辑，最终也能导出为 CSV 文件。
//
// 编码规则（单元格内文本，可被非程序员看懂，详见 ConfigScene 内的图例）：
//   效果 effects : 多个效果用 「;」分隔；单个效果用 「|」分隔键值。
//                  第一个字段为效果类型，其余为 key=value。
//                  例： attack|value=5|target=enemy|comboType=attack|comboValue=3;draw|amount=2
//   强化 upgrade : 多个字段用 「 ## 」分隔；单字段为 key:value，
//                  effects 的值复用上面的效果编码。
//                  例： effects:attack|value=8|target=enemy ## desc:造成 8 点伤。
//   门槛 playCondition : hpPercentBelow=0.2
// =============================================================

import type {
  CardDef,
  Relic,
  CardEffect,
  Card,
  EffectType,
  CardType,
  School,
  Rarity,
  Rank,
} from '../game/types';

// -------------------------------------------------------------
// 1. 通用 CSV 解析 / 序列化（支持引号包裹、字段内逗号/分号）
// -------------------------------------------------------------

export function parseCsv(text: string): string[][] {
  // 去除 UTF-8 BOM，避免首列表头被加 \uFEFF 而无法匹配
  text = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let i = 0;
  const pushField = () => {
    row.push(field);
    field = '';
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    row = [];
  };
  while (i < text.length) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += ch;
      i++;
      continue;
    } else {
      if (ch === '"') {
        inQuotes = true;
        i++;
        continue;
      }
      if (ch === ',') {
        pushField();
        i++;
        continue;
      }
      if (ch === '\r') {
        i++;
        continue;
      }
      if (ch === '\n') {
        pushRow();
        i++;
        continue;
      }
      field += ch;
      i++;
    }
  }
  if (field.length > 0 || row.length > 0) pushRow();
  return rows;
}

function needsQuote(v: string): boolean {
  return /[",\n\r;]/.test(v);
}

function esc(v: string): string {
  if (needsQuote(v)) return '"' + v.replace(/"/g, '""') + '"';
  return v;
}

export function toCsv(rows: string[][]): string {
  return rows.map((r) => r.map((c) => esc(c ?? '')).join(',')).join('\r\n');
}

// -------------------------------------------------------------
// 2. 效果 / 强化 的编码与解码
// -------------------------------------------------------------

export function encodeEffects(effects?: CardEffect[]): string {
  if (!effects || effects.length === 0) return '';
  return effects
    .map((e) => {
      const parts: string[] = [e.type];
      if (e.value != null) parts.push(`value=${e.value}`);
      if (e.amount != null) parts.push(`amount=${e.amount}`);
      if (e.target) parts.push(`target=${e.target}`);
      if (e.increment != null) parts.push(`increment=${e.increment}`);
    if (e.comboType) parts.push(`comboType=${e.comboType}`);
    if (e.comboValue != null) parts.push(`comboValue=${e.comboValue}`);
    if (e.school) parts.push(`school=${e.school}`);
    if (e.times != null) parts.push(`times=${e.times}`);
    // 血道扩展字段
    if (e.blockOnDamageRatio != null) parts.push(`blockOnDamageRatio=${e.blockOnDamageRatio}`);
    if (e.perMissingHp != null) parts.push(`perMissingHp=${e.perMissingHp}`);
    if (e.bonusType) parts.push(`bonusType=${e.bonusType}`);
    if (e.bonusValue != null) parts.push(`bonusValue=${e.bonusValue}`);
    if (e.bonusDamage != null) parts.push(`bonusDamage=${e.bonusDamage}`);
    if (e.healOnDetonate != null) parts.push(`healOnDetonate=${e.healOnDetonate}`);
    if (e.alsoHeal) parts.push(`alsoHeal=true`);
    if (e.clampCurrent) parts.push(`clampCurrent=true`);
    if (e.selfDamageRatio != null) parts.push(`selfDamageRatio=${e.selfDamageRatio}`);
    return parts.join('|');
    })
    .join(';');
}

export function decodeEffects(s: string): CardEffect[] {
  if (!s || !s.trim()) return [];
  return s.split(';').map((tok) => {
    const parts = tok.split('|');
    const type = parts[0] as EffectType;
    const eff: Record<string, unknown> = { type };
    for (let k = 1; k < parts.length; k++) {
      const eq = parts[k].indexOf('=');
      if (eq < 0) continue;
      const key = parts[k].slice(0, eq);
      const val = parts[k].slice(eq + 1);
      if (key === 'value' || key === 'amount' || key === 'comboValue' || key === 'times' || key === 'increment'
        || key === 'blockOnDamageRatio' || key === 'perMissingHp' || key === 'bonusValue' || key === 'bonusDamage'
        || key === 'healOnDetonate' || key === 'selfDamageRatio') {
        eff[key] = Number(val);
      } else if (key === 'alsoHeal' || key === 'clampCurrent') {
        eff[key] = val === 'true' || val === '1';
      } else {
        eff[key] = val;
      }
    }
    // CSV 导入无 target 时按类型补默认值
    if (eff.target == null) {
      eff.target = (type === 'attack' || type === 'poison' || type === 'bleed' || type === 'weaken' || type === 'vulnerable') ? 'enemy' : 'self';
    }
    return eff as unknown as CardEffect;
  });
}

export function encodeUpgrade(up?: Partial<Card>): string {
  if (!up) return '';
  const parts: string[] = [];
  if (up.effects) parts.push('effects:' + encodeEffects(up.effects));
  if (up.desc != null) parts.push('desc:' + up.desc);
  if (up.playCondition != null) parts.push('playCondition:' + encodePlayCondition(up.playCondition));
  for (const k of ['cost', 'rank', 'dudChance'] as const) {
    if (up[k] != null) parts.push(`${k}:${up[k]}`);
  }
  // 布尔类：未设置(exhaust/retain 为 undefined)不编码；false 也需编码以覆盖原值
  for (const k of ['exhaust', 'retain'] as const) {
    if (up[k] != null) parts.push(`${k}:${up[k] ? 'true' : 'false'}`);
  }
  if (up.onKillGainMaxHp != null) parts.push('onKillGainMaxHp:' + up.onKillGainMaxHp);
  return parts.join(' ## ');
}

export function decodeUpgrade(s: string): Partial<Card> | undefined {
  if (!s || !s.trim()) return undefined;
  const up: Record<string, unknown> = {};
  for (const seg of s.split(' ## ')) {
    const ci = seg.indexOf(':');
    if (ci < 0) continue;
    const key = seg.slice(0, ci);
    const val = seg.slice(ci + 1);
    if (key === 'effects') up.effects = decodeEffects(val);
    else if (key === 'desc') up.desc = val;
    else if (key === 'playCondition') up.playCondition = parsePlayCondition(val);
    else if (key === 'cost' || key === 'rank' || key === 'dudChance') up[key] = Number(val);
    else if (key === 'exhaust' || key === 'retain') up[key] = val === 'true' || val === '1' || val === 'yes';
    else if (key === 'onKillGainMaxHp') up.onKillGainMaxHp = Number(val);
    else up[key] = val;
  }
  return up as Partial<Card>;
}

// -------------------------------------------------------------
// 3. 字段元数据（供图形化配置工具渲染表头/输入控件）
// -------------------------------------------------------------

export type FieldKind = 'text' | 'number' | 'bool' | 'select' | 'effects' | 'upgrade';

export interface FieldDef {
  key: string;
  label: string; // 同时作为 CSV 表头
  kind: FieldKind;
  options?: { value: string; label: string }[];
  help?: string;
}

const SCHOOL_OPTS: { value: School; label: string }[] = [
  { value: '力道', label: '力道' },
  { value: '智道', label: '智道' },
  { value: '炼道', label: '炼道' },
  { value: '血道', label: '血道' },
  { value: '食道', label: '食道' },
  { value: '变化道', label: '变化道' },
];

const RARITY_OPTS: { value: Rarity; label: string }[] = [
  { value: 'rare', label: '稀有 rare' },
  { value: 'epic', label: '史诗 epic' },
  { value: 'legendary', label: '传说 legendary' },
];

const CARD_TYPE_OPTS: { value: CardType; label: string }[] = [
  { value: 'attack', label: '攻蛊 attack' },
  { value: 'skill', label: '术蛊 skill' },
  { value: 'power', label: '势蛊 power' },
];

export const CARD_FIELDS: FieldDef[] = [
  { key: 'defId', label: '定义ID', kind: 'text', help: '唯一标识，奖励/商店/初始牌组都靠它引用' },
  { key: 'name', label: '名称', kind: 'text' },
  { key: 'school', label: '流派', kind: 'select', options: SCHOOL_OPTS },
  { key: 'cardType', label: '卡牌类别', kind: 'select', options: CARD_TYPE_OPTS, help: '攻/术/势/蚀；留空按效果自动推断' },
  { key: 'rarity', label: '稀有度', kind: 'select', options: RARITY_OPTS },
  { key: 'rank', label: '转数(1-9)', kind: 'number', help: '1-5 凡蛊可重复；6-9 仙蛊唯一' },
  { key: 'cost', label: '真元消耗', kind: 'number' },
  { key: 'isImmortal', label: '是否仙蛊', kind: 'bool', help: '由转数自动判定（转数 ≥ 6 即为仙蛊），无需手填' },
  { key: 'exhaust', label: '消耗', kind: 'bool', help: '打出后移出本场' },
  { key: 'retain', label: '保留', kind: 'bool', help: '回合结束仍留手牌' },
  { key: 'playCondition', label: '打出门槛', kind: 'text', help: '如 hpPercentBelow=0.2 表示血<20%才能用' },
  { key: 'dudChance', label: '哑火概率', kind: 'number', help: '0~1，按概率空放仍消耗' },
  { key: 'forbidDraw', label: '禁抽', kind: 'bool', help: '打出后本回合禁止再抽卡' },
  { key: 'onKillGainMaxHp', label: '击杀生命上限', kind: 'number', help: '以此蛊击杀敌人时，永久最大生命 +value' },
  { key: 'art', label: '卡面图', kind: 'text', help: '图片文件名，留空用文字卡面' },
  { key: 'sfx', label: '音效', kind: 'text', help: '音效文件名，留空无音效' },
  { key: 'desc', label: '描述', kind: 'text' },
  {
    key: 'effects',
    label: '效果(编码)',
    kind: 'effects',
    help: '与「描述」合并在同一格编辑：上方为描述文本框，下方为效果。分号分隔多效果；单效果用 | 连接键值。例: attack|value=5|target=enemy;draw|amount=2',
  },
  {
    key: 'upgrade',
    label: '强化覆盖(编码)',
    kind: 'upgrade',
    help: ' ## 分隔字段；例: effects:attack|value=8|target=enemy ## desc:造成8点伤。',
  },
];

const RELIC_TRIGGER_OPTS = [
  { value: 'combatStart', label: '战斗开始 combatStart' },
  { value: 'turnStart', label: '回合开始 turnStart' },
  { value: 'handEmpty', label: '手牌为空 handEmpty' },
  { value: 'passive', label: '常驻 passive' },
];

export const RELIC_FIELDS: FieldDef[] = [
  { key: 'id', label: '定义ID', kind: 'text' },
  { key: 'name', label: '名称', kind: 'text' },
  {
    key: 'category',
    label: '至宝类别',
    kind: 'select',
    options: [
      { value: '通用', label: '通用' },
      { value: '流派专属', label: '流派专属' },
    ],
  },
  { key: 'school', label: '专属流派', kind: 'select', options: [{ value: '', label: '（无/通用）' }, ...SCHOOL_OPTS] },
  { key: 'trigger', label: '触发时机', kind: 'select', options: RELIC_TRIGGER_OPTS },
  { key: 'rarity', label: '稀有度', kind: 'select', options: RARITY_OPTS },
  { key: 'energyBonus', label: '真元加成', kind: 'number' },
  { key: 'drawBonus', label: '抽牌加成', kind: 'number' },
  { key: 'hpBonus', label: '生命上限', kind: 'number' },
  { key: 'blockOnTurn', label: '回合护盾', kind: 'number' },
  { key: 'healOnWin', label: '胜后回血', kind: 'number' },
  { key: 'schoolAttackBonus', label: '流派攻击%+', kind: 'number' },
  { key: 'schoolDefendBonus', label: '流派护盾%+', kind: 'number' },
  { key: 'schoolDrawBonus', label: '流派额外抽牌', kind: 'number' },
  { key: 'schoolEnergyDiscount', label: '流派减费', kind: 'number' },
  { key: 'schoolHealOnPlay', label: '流派打出回血', kind: 'number' },
  { key: 'schoolDamageOnPlay', label: '流派打出加伤', kind: 'number' },
  { key: 'schoolBlockOnCombo', label: '杀招联动真气', kind: 'number' },
  { key: 'desc', label: '描述', kind: 'text' },
];

// -------------------------------------------------------------
// 4. 对象 ↔ 行 互转
// -------------------------------------------------------------

function fieldToCell(value: unknown, f: FieldDef): string {
  if (value == null) return '';
  switch (f.kind) {
    case 'bool':
      return value ? 'true' : 'false';
    case 'effects':
      return encodeEffects(value as CardEffect[]);
    case 'upgrade':
      return encodeUpgrade(value as Partial<Card>);
    case 'number':
      return String(value);
    default:
      return String(value);
  }
}

function cellToVal(cell: string, f: FieldDef): unknown {
  const t = (cell ?? '').trim();
  if (f.kind === 'bool') return t.toLowerCase() === 'true' || t === '1' || t === 'yes';
  if (f.kind === 'number') return t === '' ? undefined : Number(t);
  if (f.kind === 'effects') return decodeEffects(t);
  if (f.kind === 'upgrade') return decodeUpgrade(t);
  if (f.kind === 'select') return t === '' ? undefined : t;
  return t === '' ? undefined : t;
}

export function cardDefToRow(c: CardDef): string[] {
  const row = CARD_FIELDS.map((f) => fieldToCell((c as unknown as Record<string, unknown>)[f.key], f));
  // 门槛对象需要序列化为 hpPercentBelow=0.2
  const pcIdx = CARD_FIELDS.findIndex((f) => f.key === 'playCondition');
  if (pcIdx >= 0 && c.playCondition && typeof c.playCondition === 'object') {
    const v = c.playCondition as { hpPercentBelow?: number };
    row[pcIdx] = v.hpPercentBelow != null ? `hpPercentBelow=${v.hpPercentBelow}` : '';
  }
  return row;
}

// 稀有度归一化：旧体系 common/uncommon 与空值统一并入新体系基础档 rare，
// 避免运行时出现非法 rarity（如 'common'）在图鉴/卡面被原样显示。
function normalizeRarity(v: unknown): Rarity {
  const s = (v == null ? '' : String(v)).trim();
  if (s === 'rare' || s === 'epic' || s === 'legendary') return s;
  return 'rare';
}

export function rowToCardDef(row: string[], idx: Map<string, number>): CardDef {
  const obj: Record<string, unknown> = {};
  for (const f of CARD_FIELDS) {
    const col = idx.get(f.label);
    const cell = col == null ? '' : row[col] ?? '';
    obj[f.key] = cellToVal(cell, f);
  }
  // 门槛特殊还原
  if (typeof obj.playCondition === 'string' && obj.playCondition) {
    const m = obj.playCondition.match(/hpPercentBelow=([\d.]+)/);
    obj.playCondition = m ? { hpPercentBelow: Number(m[1]) } : undefined;
  }
  // 稀有度归一化（兼容旧 CSV / 自定义数据）
  obj.rarity = normalizeRarity(obj.rarity);
  if (obj.rank != null) obj.rank = obj.rank as Rank;
  // 仙蛊由转数推导：转数 ≥ 6 即为仙蛊，覆盖手填 isImmortal，保持单一事实来源
  obj.isImmortal = typeof obj.rank === 'number' && (obj.rank as number) >= 6;
  return obj as unknown as CardDef;
}

// 打出门槛 playCondition 在游戏内是对象 { hpPercentBelow: number }，
// 在 CSV / 配置工具里用文本 hpPercentBelow=0.2 表达，二者需要编解码互转。
// 统一放在这里，供 csv 往返与配置工具 UI 复用，避免两处实现不一致（如曾经误显示为 [object Object]）。
export function encodePlayCondition(v: unknown): string {
  if (v && typeof v === 'object') {
    const p = v as { hpPercentBelow?: number };
    return p.hpPercentBelow != null ? `hpPercentBelow=${p.hpPercentBelow}` : '';
  }
  return v == null ? '' : String(v);
}

export function parsePlayCondition(s: string): { hpPercentBelow: number } | undefined {
  const t = (s ?? '').trim();
  if (!t) return undefined;
  const m = t.match(/hpPercentBelow=([\d.]+)/);
  if (m) return { hpPercentBelow: Number(m[1]) };
  const n = Number(t);
  if (!Number.isNaN(n) && t !== '') return { hpPercentBelow: n };
  return undefined;
}

export function relicToRow(r: Relic): string[] {
  return RELIC_FIELDS.map((f) => fieldToCell((r as unknown as Record<string, unknown>)[f.key], f));
}

export function rowToRelic(row: string[], idx: Map<string, number>): Relic {
  const obj: Record<string, unknown> = {};
  for (const f of RELIC_FIELDS) {
    const col = idx.get(f.label);
    const cell = col == null ? '' : row[col] ?? '';
    obj[f.key] = cellToVal(cell, f);
  }
  // 稀有度归一化（兼容旧 CSV / 自定义数据）
  obj.rarity = normalizeRarity(obj.rarity);
  return obj as unknown as Relic;
}

// 供「新增」按钮使用的空白模板
export function blankCardDef(): CardDef {
  return {
    defId: 'new_card',
    name: '新蛊虫',
    rank: 1 as Rank,
    school: '力道',
    rarity: 'rare',
    cost: 1,
    desc: '描述',
    effects: [{ type: 'attack', value: 5, target: 'enemy' }],
  };
}

export function blankRelic(): Relic {
  return {
    id: 'new_relic',
    name: '新至宝',
    desc: '描述',
    trigger: 'passive',
    category: '通用',
    rarity: 'rare',
  };
}
