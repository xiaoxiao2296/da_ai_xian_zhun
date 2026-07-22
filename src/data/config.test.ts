// =============================================================
// config.test.ts —— 配置工具「自测试」
// -------------------------------------------------------------
// 目标：保证「图形化配置工具」依赖的数据编解码与字段覆盖始终正确，
// 且工具能跟随游戏数据改动而适配。项目新增/修改卡牌、至宝字段时，
// 必须同步更新 CARD_FIELDS / RELIC_FIELDS 与配置工具 UI，并跑本测试回归。
// 运行：npx tsx src/data/config.test.ts
// =============================================================

import { CARD_DEFS } from './cards';
import { RELIC_DEFS } from './relics';
import {
  CARD_FIELDS,
  RELIC_FIELDS,
  cardDefToRow,
  rowToCardDef,
  encodePlayCondition,
  parsePlayCondition,
} from './csv';
import { applySettingsCsv, settingsToCsv, applySettings, SETTINGS, DEFAULT_SETTINGS, GameSettings } from './settings';

let pass = 0;
let fail = 0;
function assert(cond: boolean, msg: string) {
  if (cond) {
    pass++;
    console.log('  ✅', msg);
  } else {
    fail++;
    console.log('  ❌', msg);
  }
}
function finish() {
  console.log(`\n配置自测试通过 ${pass} 项，失败 ${fail} 项`);
  if (fail > 0) process.exit(1);
}

// 1) 打出门槛 playCondition 编解码：配置工具文本 <-> 引擎对象
{
  const enc = encodePlayCondition({ hpPercentBelow: 0.2 });
  assert(enc === 'hpPercentBelow=0.2', `playCondition 编码为 hpPercentBelow=0.2（实际 ${enc}）`);
  const dec = parsePlayCondition('hpPercentBelow=0.2');
  assert(!!dec && dec.hpPercentBelow === 0.2, 'playCondition 解码还原为 { hpPercentBelow: 0.2 }');
  assert(parsePlayCondition('') === undefined, '空门槛解析为 undefined');
  assert(parsePlayCondition('0.2')?.hpPercentBelow === 0.2, '简写 0.2 也可解析');
  assert(encodePlayCondition(undefined) === '', 'undefined 编码为空串');
}

// 2) 卡片 CSV 往返：playCondition / upgrade / effects 不丢字段（春秋蝉为典型带门槛仙蛊）
{
  const cq = CARD_DEFS['chun_qiu_chan'];
  const row = cardDefToRow(cq);
  const idx = new Map(CARD_FIELDS.map((f, i) => [f.label, i] as [string, number]));
  const back = rowToCardDef(row, idx);
  assert(
    !!back.playCondition && back.playCondition.hpPercentBelow === 0.2,
    '春秋蝉 经 CSV 往返后 打出门槛仍为 0.2（生命 < 20%）',
  );
  assert(
    !!back.upgrade && !!back.upgrade.effects && back.upgrade.effects.length > 0,
    '春秋蝉 强化覆盖经 CSV 往返后保留',
  );
  assert(!!back.effects && back.effects.length > 0, '春秋蝉 效果经 CSV 往返后保留');
}

// 3) 字段覆盖：每张蛊虫 / 至宝的字段都能在配置工具中编辑，防止新增字段后工具脱节
{
  const cardKeys = new Set(CARD_FIELDS.map((f) => f.key));
  const cardMissing = new Set<string>();
  for (const c of Object.values(CARD_DEFS)) {
    for (const k of Object.keys(c)) if (!cardKeys.has(k)) cardMissing.add(k);
  }
  assert(
    cardMissing.size === 0,
    `所有蛊虫字段都能在配置工具中编辑（缺失: ${[...cardMissing].join(', ') || '无'}）`,
  );

  const relicKeys = new Set(RELIC_FIELDS.map((f) => f.key));
  const relicMissing = new Set<string>();
  for (const r of Object.values(RELIC_DEFS)) {
    for (const k of Object.keys(r)) if (!relicKeys.has(k)) relicMissing.add(k);
  }
  assert(
    relicMissing.size === 0,
    `所有至宝字段都能在配置工具中编辑（缺失: ${[...relicMissing].join(', ') || '无'}）`,
  );
}

// 4) 设置（初始牌组 / 初始至宝 / 每回合抽牌数）CSV 往返
{
  const sample: GameSettings = {
    startingDeck: ['bai_shi', 'fan_tie', 'chun_qiu_chan'],
    startingRelics: ['qing_luo'],
    drawPerTurn: 6,
  };
  const csv = settingsToCsv(sample);
  applySettingsCsv(csv);
  assert(
    SETTINGS.startingDeck.join(',') === 'bai_shi,fan_tie,chun_qiu_chan',
    `设置：初始牌组经 CSV 往返后保留（实际 ${SETTINGS.startingDeck.join(',')}）`,
  );
  assert(
    SETTINGS.startingRelics.join(',') === 'qing_luo',
    '设置：初始至宝经 CSV 往返后保留',
  );
  assert(SETTINGS.drawPerTurn === 6, `设置：每回合抽牌数经 CSV 往返后为 6（实际 ${SETTINGS.drawPerTurn}）`);
  // 复位，避免影响其它用例 / 后续运行
  applySettings(DEFAULT_SETTINGS);
}

finish();
