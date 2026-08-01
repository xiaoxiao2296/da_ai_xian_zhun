import { useEffect, useRef, useState } from 'react';
import {
  CARD_FIELDS,
  RELIC_FIELDS,
  FieldDef,
  blankCardDef,
  blankRelic,
  encodePlayCondition,
  parsePlayCondition,
} from '../data/csv';
import type { CardEffect, Card, School } from '../game/types';
import { EffectsEditor, UpgradeEditor, CardBodyEditor, EffectFieldLegend } from './ConfigEditors';
import {
  applyCardsCsv,
  applyRelicsCsv,
  cardsToCsv,
  relicsToCsv,
  currentCards,
  currentRelics,
  applySettingsCsv,
  settingsToCsv,
  currentSettings,
} from '../data/configLoader';
import type { GameSettings } from '../data/settings';
import { DEFAULT_SETTINGS } from '../data/settings';
import { CARD_DEFS } from '../data/cards';
import { RELIC_DEFS } from '../data/relics';
import type { CardDef, Relic } from '../game/types';
import { useDragScroll } from '../hooks/useDragScroll';
import '../styles/config.css';

type Tab = 'card' | 'relic' | 'settings' | 'breakthrough';

// 单个蛊虫的卡片式编辑面板：表头(名称/ID/删除) + 基础字段网格 + 描述效果 + 强化覆盖。
// 相比横向宽表，整张蛊虫在一个面板内纵向展开，配置更直观。
function CardPanel({
  card,
  index,
  fieldMap,
  setField,
  delRow,
  innerRef,
  dataIdx,
  active,
  onJump,
}: {
  card: CardDef;
  index: number;
  fieldMap: Record<string, FieldDef>;
  setField: (i: number, key: string, value: unknown) => void;
  delRow: (i: number) => void;
  innerRef?: (el: HTMLDivElement | null) => void;
  dataIdx: number;
  active: boolean;
  onJump: (i: number) => void;
}) {
  const row = card as unknown as Record<string, unknown>;
  const set = (k: string, v: unknown) => setField(index, k, v);

  const renderControl = (f: FieldDef) => {
    const val = row[f.key];
    // 打出门槛是对象类型，单独编码为 hpPercentBelow=0.2 文本，编辑时再解析回对象
    if (f.key === 'playCondition') {
      return (
        <input
          type="text"
          className="cfg-input"
          value={encodePlayCondition(val)}
          placeholder="如 hpPercentBelow=0.2"
          onChange={(e) => set('playCondition', parsePlayCondition(e.target.value))}
        />
      );
    }
    switch (f.kind) {
      case 'bool':
        return (
          <input type="checkbox" checked={!!val} onChange={(e) => set(f.key, e.target.checked)} />
        );
      case 'number':
        return (
          <input
            type="number"
            className="cfg-input cfg-num"
            value={val == null ? '' : (val as number)}
            onChange={(e) => set(f.key, e.target.value === '' ? undefined : Number(e.target.value))}
          />
        );
      case 'select':
        return (
          <select
            className="cfg-input"
            value={val == null ? '' : (val as string)}
            onChange={(e) => set(f.key, e.target.value === '' ? undefined : e.target.value)}
          >
            {(f.options ?? []).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        );
      default:
        return (
          <input
            type="text"
            className="cfg-input"
            value={val == null ? '' : String(val)}
            onChange={(e) => set(f.key, e.target.value === '' ? undefined : e.target.value)}
          />
        );
    }
  };

  // 其余基础字段（不含 名称/ID/描述/效果/强化/属性，这些单独呈现）
  const basicKeys = [
    'school', 'cardType', 'rarity', 'art', 'sfx',
  ];

  return (
    <div
      className={'cfg-card' + (active ? ' cfg-card-active' : '')}
      ref={innerRef}
      data-idx={dataIdx}
      id={'cfg-card-' + dataIdx}
    >
      <div className="cfg-card-head" onClick={() => onJump(index)} style={{ cursor: 'pointer' }}>
        <span className="cfg-card-idx">{index + 1}</span>
        <input
          className="cfg-input cfg-card-name"
          value={(row['name'] as string) ?? ''}
          placeholder="蛊虫名称"
          onChange={(e) => set('name', e.target.value)}
        />
        <div className="cfg-card-id">
          <label>ID</label>
          <input
            className="cfg-input"
            value={(row['defId'] as string) ?? ''}
            onChange={(e) => set('defId', e.target.value)}
          />
        </div>
        <button className="cfg-del" onClick={() => delRow(index)} title="删除该蛊虫">
          ✕
        </button>
      </div>
      <div className="cfg-card-body">
        <div className="cfg-card-grid">
          {basicKeys.map((k) => {
            const f = fieldMap[k];
            if (!f) return null;
            return (
              <div className="cfg-cf" key={k} title={f.help ?? f.label}>
                <label className="cfg-cf-label">{f.label}</label>
                <div className="cfg-cf-ctrl">{renderControl(f)}</div>
              </div>
            );
          })}
        </div>
        <div className="cfg-card-sec">
          <div className="cfg-card-sec-title">描述与效果</div>
          <CardBodyEditor
            desc={row['desc'] as string | undefined}
            effects={(row['effects'] as CardEffect[]) ?? []}
            onDescChange={(v) => set('desc', v)}
            onEffectsChange={(v) => set('effects', v.length ? v : undefined)}
            attributes={
              <>
                <div className="cfg-subrow cfg-subrow-inline">
                  <label className="cfg-field-label" title="真元消耗 cost">真元消耗</label>
                  <input
                    className="cfg-input cfg-num cfg-num-upgrade"
                    type="number"
                    value={row['cost'] == null ? '' : (row['cost'] as number)}
                    onChange={(e) =>
                      set('cost', e.target.value === '' ? undefined : Number(e.target.value))
                    }
                  />
                  <label className="cfg-field-label" title="转数 rank（≥6 自动为仙蛊）">转数</label>
                  <input
                    className="cfg-input cfg-num cfg-num-upgrade"
                    type="number"
                    min="1"
                    max="9"
                    value={row['rank'] == null ? '' : (row['rank'] as number)}
                    onChange={(e) =>
                      set('rank', e.target.value === '' ? undefined : Number(e.target.value))
                    }
                  />
                  <label className="cfg-field-label" title="哑火概率 dudChance">哑火概率</label>
                  <input
                    className="cfg-input cfg-num cfg-num-upgrade"
                    type="number"
                    step="0.05"
                    min="0"
                    max="1"
                    value={row['dudChance'] == null ? '' : (row['dudChance'] as number)}
                    onChange={(e) =>
                      set('dudChance', e.target.value === '' ? undefined : Number(e.target.value))
                    }
                  />
                  <label className="cfg-checkbox-label" title="禁抽（打出后不会进入弃牌堆）">
                    <input
                      type="checkbox"
                      checked={!!row['forbidDraw']}
                      onChange={(e) => set('forbidDraw', e.target.checked)}
                    />
                    禁抽
                  </label>
                </div>
                <div className="cfg-subrow cfg-subrow-inline">
                  <label className="cfg-field-label" title="击杀生命上限 onKillGainMaxHp">
                    击杀生命上限
                  </label>
                  <input
                    className="cfg-input cfg-num cfg-num-upgrade"
                    type="number"
                    value={row['onKillGainMaxHp'] == null ? '' : (row['onKillGainMaxHp'] as number)}
                    onChange={(e) =>
                      set(
                        'onKillGainMaxHp',
                        e.target.value === '' ? undefined : Number(e.target.value),
                      )
                    }
                  />
                </div>
                <div className="cfg-subrow cfg-subrow-inline">
                  <label className="cfg-field-label" title="打出门槛 playCondition">打出门槛</label>
                  <input
                    className="cfg-input cfg-input-narrow"
                    type="text"
                    placeholder="如 hpPercentBelow=0.2"
                    value={encodePlayCondition(row['playCondition'])}
                    onChange={(e) =>
                      set(
                        'playCondition',
                        e.target.value.trim() ? parsePlayCondition(e.target.value) : undefined,
                      )
                    }
                  />
                  <label className="cfg-checkbox-label" title="消耗（打出后从本场战斗移除）">
                    <input
                      type="checkbox"
                      checked={!!row['exhaust']}
                      onChange={(e) => set('exhaust', e.target.checked)}
                    />
                    消耗
                  </label>
                  <label className="cfg-checkbox-label" title="保留（打出后留在手牌）">
                    <input
                      type="checkbox"
                      checked={!!row['retain']}
                      onChange={(e) => set('retain', e.target.checked)}
                    />
                    保留
                  </label>
                </div>
              </>
            }
          />
        </div>
        <div className="cfg-card-sec">
          <div className="cfg-card-sec-title">强化覆盖</div>
          <UpgradeEditor
            value={(row['upgrade'] as Partial<Card>) ?? ({} as Partial<Card>)}
            onChange={(v) => set('upgrade', v)}
          />
        </div>
      </div>
    </div>
  );
}

interface Props {
  onClose: () => void;
}

export default function ConfigScene({ onClose }: Props) {
  const [tab, setTab] = useState<Tab>('card');
  const [cards, setCards] = useState<CardDef[]>(() => currentCards());
  const [relics, setRelics] = useState<Relic[]>(() => currentRelics());
  const [settings, setSettings] = useState<GameSettings>(() => currentSettings());
  const [msg, setMsg] = useState('');

  // 卡牌/至宝下拉选项（供初始牌组/初始至宝选择器使用）
  const cardOptions = Object.values(CARD_DEFS).map((c) => ({
    value: c.defId,
    label: `${c.name} (${c.defId})`,
  }));
  const relicOptions = Object.values(RELIC_DEFS).map((r) => ({
    value: r.id,
    label: `${r.name} (${r.id})`,
  }));

  // 蛊虫目录（TOC）：左侧快速跳转 + 流派分组
  const [tocQuery, setTocQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const listRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tocRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const btRef = useRef<HTMLDivElement>(null);
  // 至宝目录（TOC）
  const [relicTocQuery, setRelicTocQuery] = useState('');
  const [relicActiveIndex, setRelicActiveIndex] = useState(-1);
  const relicTocRef = useRef<HTMLDivElement>(null);
  const relicTableWrapRef = useRef<HTMLDivElement>(null);
  const relicRowRefs = useRef<(HTMLTableRowElement | null)[]>([]);
  // 至宝目录每组最多直接显示的条数，超出折叠为「＋N 更多」（至宝变多时避免目录过长）
  const MAX_RELIC_TOC = 8;
  const [expandedRelicGroups, setExpandedRelicGroups] = useState<Set<string>>(new Set());
  const toggleRelicGroup = (label: string) => {
    setExpandedRelicGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };
  useDragScroll(listRef);
  useDragScroll(tocRef);
  useDragScroll(tableRef);
  useDragScroll(settingsRef);
  useDragScroll(btRef);
  useDragScroll(relicTocRef);
  useDragScroll(relicTableWrapRef);

  // 流派固定排序（与 csv.ts 中 SCHOOL_OPTS 保持一致）
  const SCHOOL_ORDER: School[] = ['力道', '智道', '炼道', '血道', '食道', '变化道'];

  interface TocItem {
    index: number;
    name: string;
    defId: string;
    school: string;
    isImmortal: boolean;
  }
  interface TocGroup {
    school: string;
    items: TocItem[];
  }

  // 把蛊虫按流派分组，便于目录排版
  const buildToc = (list: CardDef[]): TocGroup[] => {
    const map = new Map<string, TocItem[]>();
    list.forEach((c, i) => {
      const school = (c.school as string) || '未分类';
      if (!map.has(school)) map.set(school, []);
      map.get(school)!.push({
        index: i,
        name: (c.name as string) || '（未命名）',
        defId: (c.defId as string) || '',
        school,
        isImmortal: !!c.isImmortal,
      });
    });
    const groups: TocGroup[] = [];
    SCHOOL_ORDER.forEach((s) => {
      if (map.has(s)) groups.push({ school: s, items: map.get(s)! });
    });
    if (map.has('未分类')) groups.push({ school: '未分类', items: map.get('未分类')! });
    return groups;
  };

  const tocGroups = buildToc(cards);
  const q = tocQuery.trim().toLowerCase();
  const filteredGroups = q
    ? tocGroups
        .map((g) => ({
          ...g,
          items: g.items.filter(
            (it) =>
              it.name.toLowerCase().includes(q) || it.defId.toLowerCase().includes(q),
          ),
        }))
        .filter((g) => g.items.length > 0)
    : tocGroups;

  // 点击目录项：即时跳转到对应蛊虫（不用 smooth 避免大量面板动画卡顿）
  const jumpTo = (i: number) => {
    const el = cardRefs.current[i];
    if (el) {
      el.scrollIntoView({ behavior: 'instant', block: 'start' });
    } else {
      const byId = document.getElementById('cfg-card-' + i);
      byId?.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
    setActiveIndex(i);
  };

  // 滚动监听：目录随当前可视蛊虫高亮（scroll-spy）
  useEffect(() => {
    if (tab !== 'card') return;
    const root = listRef.current;
    if (!root) return;
    const visible = new Set<number>();
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const i = Number((e.target as HTMLElement).dataset.idx);
          if (e.isIntersecting) visible.add(i);
          else visible.delete(i);
        });
        if (visible.size) setActiveIndex(Math.min(...visible));
      },
      { root, threshold: 0.25, rootMargin: '0px 0px -45% 0px' },
    );
    cardRefs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [tab, cards]);

  // ===== 至宝目录（TOC）=====
  interface RelicTocItem { index: number; name: string; relicId: string; category: string; school?: string; }
  interface RelicTocGroup { label: string; items: RelicTocItem[]; }

  const buildRelicToc = (list: Relic[]): RelicTocGroup[] => {
    const catMap = new Map<string, RelicTocItem[]>();
    list.forEach((r, i) => {
      const cat = (r.category as string) || '通用';
      const school = r.school ?? '';
      const key = cat === '流派专属' && school ? `${cat}·${school}` : cat;
      if (!catMap.has(key)) catMap.set(key, []);
      catMap.get(key)!.push({ index: i, name: r.name || '（未命名）', relicId: r.id || '', category: cat, school });
    });
    const groups: RelicTocGroup[] = [];
    // 通用排最前
    if (catMap.has('通用')) groups.push({ label: '通用', items: catMap.get('通用')! });
    // 流派专属按流派顺序排
    for (const s of SCHOOL_ORDER) {
      const key = `流派专属·${s}`;
      if (catMap.has(key)) groups.push({ label: `流派专属 · ${s}`, items: catMap.get(key)! });
    }
    return groups;
  };

  const relicTocGroups = buildRelicToc(relics);
  const rq = relicTocQuery.trim().toLowerCase();
  const relicFilteredGroups = rq
    ? relicTocGroups.map((g) => ({ ...g, items: g.items.filter((it) => it.name.toLowerCase().includes(rq) || it.relicId.toLowerCase().includes(rq)) })).filter((g) => g.items.length > 0)
    : relicTocGroups;

  const jumpToRelic = (i: number) => {
    const el = relicRowRefs.current[i];
    if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
    setRelicActiveIndex(i);
  };

  // 至宝滚动监听：scroll-spy
  useEffect(() => {
    if (tab !== 'relic') return;
    const root = relicTableWrapRef.current;
    if (!root) return;
    const visible = new Set<number>();
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const i = Number((e.target as HTMLElement).dataset.idx);
          if (e.isIntersecting) visible.add(i);
          else visible.delete(i);
        });
        if (visible.size) setRelicActiveIndex(Math.min(...visible));
      },
      { root, threshold: 0.25, rootMargin: '0px 0px -45% 0px' },
    );
    relicRowRefs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [tab, relics]);

  // 突破奖励池：选项ID与中文标签映射
  const breakthroughOptionLabels = [
    { value: 'perk_hp', label: '肉身突破 (perk_hp)' },
    { value: 'perk_energy', label: '真元突破 (perk_energy)' },
    { value: 'perk_block', label: '护身杀招 (perk_block)' },
    { value: 'perk_draw', label: '灵思突破 (perk_draw)' },
    { value: 'perk_heal', label: '生机突破 (perk_heal)' },
    { value: 'perk_essence', label: '仙元突破 (perk_essence)' },
    { value: 'km_lidao', label: '力道·突破 (km_lidao)' },
    { value: 'km_zhidao', label: '智道·突破 (km_zhidao)' },
    { value: 'km_liandao', label: '炼道·突破 (km_liandao)' },
    { value: 'km_xuedao', label: '血道·突破 (km_xuedao)' },
    { value: 'km_shidao', label: '食道·突破 (km_shidao)' },
    { value: 'km_bianhuadao', label: '变化道·突破 (km_bianhuadao)' },
    { value: 'wan_wo', label: '万我 (wan_wo)' },
    { value: 'ni_liu_he', label: '逆流河 (ni_liu_he)' },
    { value: 'luo_ying', label: '落英缤纷 (luo_ying)' },
    { value: 'zhao_zai', label: '招灾 (zhao_zai)' },
    { value: 'lei_shen_zi', label: '雷神子 (lei_shen_zi)' },
    { value: 'wu_shuang', label: '无双偃月斩 (wu_shuang)' },
    { value: 'jian_mian', label: '见面曾相识 (jian_mian)' },
    { value: 'xing_lan', label: '星澜巨柱 (xing_lan)' },
  ];
  const breakthroughLevelLabels = [
    { level: '1', label: '1转突破' },
    { level: '2', label: '2转突破' },
    { level: '3', label: '3转突破' },
    { level: '4', label: '4转突破' },
    { level: '5', label: '5转突破' },
    { level: '6', label: '6转突破' },
    { level: '7', label: '7转突破' },
    { level: '8', label: '8转突破' },
    { level: '9', label: '9转突破' },
    { level: '10', label: '10转突破' },
  ];

  const fields: FieldDef[] = RELIC_FIELDS;
  const cardFieldMap: Record<string, FieldDef> = Object.fromEntries(
    CARD_FIELDS.map((f) => [f.key, f]),
  );
  const rows: Record<string, unknown>[] = (tab === 'card' ? cards : relics) as unknown as Record<string, unknown>[];

  const setField = (i: number, key: string, value: unknown) => {
    const next = rows.map((r, idx) => (idx === i ? { ...r, [key]: value } : r));
    if (tab === 'card') setCards(next as unknown as CardDef[]);
    else setRelics(next as unknown as Relic[]);
  };

  const addRow = () => {
    if (tab === 'card') setCards([...cards, blankCardDef()]);
    else setRelics([...relics, blankRelic()]);
  };

  const delRow = (i: number) => {
    if (tab === 'card') setCards(cards.filter((_, idx) => idx !== i));
    else setRelics(relics.filter((_, idx) => idx !== i));
  };

  const applyLive = () => {
    try {
      applyCardsCsv(cardsToCsv(cards));
      applyRelicsCsv(relicsToCsv(relics));
      applySettingsCsv(settingsToCsv(settings));
      setMsg('✅ 已应用到当前游戏（仅本次运行生效）。如需永久保存，请点对应「导出 *.csv」，并覆盖到项目 public/data/ 目录下的同名文件。');
    } catch (e) {
      setMsg('❌ 应用失败：' + (e as Error).message);
    }
  };

  const download = (name: string, text: string) => {
    const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  // 优先用 File System Access API 直接写盘（Chromium），否则回退下载
  const saveFile = async (name: string, text: string) => {
    const anyWin = window as unknown as {
      showSaveFilePicker?: (opts: unknown) => Promise<{ createWritable: () => Promise<{ write: (t: string) => Promise<void>; close: () => Promise<void> }> }>;
    };
    if (anyWin.showSaveFilePicker) {
      try {
        const handle = await anyWin.showSaveFilePicker({
          suggestedName: name,
          types: [{ description: 'CSV', accept: { 'text/csv': ['.csv'] } }],
        });
        const w = await handle.createWritable();
        await w.write(text);
        await w.close();
        setMsg('✅ 已直接保存到 ' + name);
        return;
      } catch {
        /* 用户取消，回退下载 */
      }
    }
    download(name, text);
    setMsg('📥 已导出 ' + name + '，请放入 public/data/ 覆盖原文件');
  };

  const exportCards = () => saveFile('cards.csv', cardsToCsv(cards));
  const exportRelics = () => saveFile('relics.csv', relicsToCsv(relics));
  const exportSettings = () => saveFile('settings.csv', settingsToCsv(settings));

  // 导入 CSV：读取文件 → 应用到运行实例 → 刷新本地状态
  const importCsv = (kind: 'cards' | 'relics' | 'settings') => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        if (kind === 'cards') {
          applyCardsCsv(text);
          setCards(currentCards());
          setMsg('✅ 已导入 cards.csv（' + currentCards().length + ' 张蛊虫）');
        } else if (kind === 'relics') {
          applyRelicsCsv(text);
          setRelics(currentRelics());
          setMsg('✅ 已导入 relics.csv（' + currentRelics().length + ' 个至宝）');
        } else {
          applySettingsCsv(text);
          setSettings(currentSettings());
          setMsg('✅ 已导入 settings.csv');
        }
      } catch (e) {
        setMsg('❌ 导入失败：' + (e as Error).message);
      }
    };
    input.click();
  };

  const renderCell = (field: FieldDef, row: Record<string, unknown>, i: number) => {
    const key = field.key;
    const val = row[key];
    switch (field.kind) {
      case 'bool':
        return (
          <input
            type="checkbox"
            checked={!!val}
            onChange={(e) => setField(i, key, e.target.checked)}
          />
        );
      case 'number':
        return (
          <input
            type="number"
            className="cfg-input cfg-num"
            value={val == null ? '' : (val as number)}
            onChange={(e) => setField(i, key, e.target.value === '' ? undefined : Number(e.target.value))}
          />
        );
      case 'select':
        return (
          <select
            className="cfg-input"
            value={val == null ? '' : (val as string)}
            onChange={(e) => setField(i, key, e.target.value === '' ? undefined : e.target.value)}
          >
            {(field.options ?? []).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        );
      case 'effects':
        return (
          <CardBodyEditor
            desc={row['desc'] as string | undefined}
            effects={val as CardEffect[]}
            onDescChange={(v) => setField(i, 'desc', v)}
            onEffectsChange={(v) => setField(i, key, v.length ? v : undefined)}
          />
        );
      case 'upgrade':
        return (
          <UpgradeEditor
            value={val as Partial<Card>}
            onChange={(v) => setField(i, key, v)}
          />
        );
      default:
        // 门槛对象需编码显示（如 hpPercentBelow=0.2），否则会显示 [object Object]
        const display =
          key === 'playCondition' && val && typeof val === 'object'
            ? `hpPercentBelow=${(val as { hpPercentBelow?: number }).hpPercentBelow ?? ''}`
            : val == null
              ? ''
              : String(val);
        // 描述类字段用多行文本框，避免长文本被单行裁切
        if (key === 'desc') {
          return (
            <textarea
              className="cfg-input cfg-ta"
              value={display}
              onChange={(e) => setField(i, key, e.target.value === '' ? undefined : e.target.value)}
            />
          );
        }
        return (
          <input
            type="text"
            className="cfg-input"
            value={display}
            onChange={(e) => setField(i, key, e.target.value === '' ? undefined : e.target.value)}
          />
        );
    }
  };

  return (
    <div className="cfg-overlay">
      <div className="cfg-panel">
        <header className="cfg-header">
          <h2 className="cfg-title">⚙ 图形化配置工具</h2>
          <p className="cfg-sub">修改卡牌 / 至宝数值与类别，实时应用或导出 CSV（可用 Excel 编辑）</p>
          <div className="cfg-toolbar">
            <div className="cfg-tabs">
              <button className={tab === 'card' ? 'cfg-tab active' : 'cfg-tab'} onClick={() => setTab('card')}>
                蛊虫（卡牌）
              </button>
              <button className={tab === 'relic' ? 'cfg-tab active' : 'cfg-tab'} onClick={() => setTab('relic')}>
                至宝（遗物）
              </button>
              <button className={tab === 'settings' ? 'cfg-tab active' : 'cfg-tab'} onClick={() => setTab('settings')}>
                设置（初始）
              </button>
              <button className={tab === 'breakthrough' ? 'cfg-tab active' : 'cfg-tab'} onClick={() => setTab('breakthrough')}>
                突破奖励
              </button>
            </div>
              <div className="cfg-actions">
              <button className="cfg-btn" onClick={addRow}>＋ 新增</button>
              <button className="cfg-btn cfg-btn-primary" onClick={applyLive}>应用</button>
              <button className="cfg-btn cfg-btn-import" onClick={() => importCsv('cards')}>导入卡牌</button>
              <button className="cfg-btn cfg-btn-import" onClick={() => importCsv('relics')}>导入至宝</button>
              <button className="cfg-btn cfg-btn-import" onClick={() => importCsv('settings')}>导入设置</button>
              <button className="cfg-btn" onClick={exportCards}>导出卡牌</button>
              <button className="cfg-btn" onClick={exportRelics}>导出至宝</button>
              <button className="cfg-btn" onClick={exportSettings}>导出设置</button>
              <button className="cfg-btn cfg-btn-ghost" onClick={onClose}>返回</button>
            </div>
          </div>
          {msg && <div className="cfg-msg">{msg}</div>}
        </header>

        {tab === 'card' ? (
          <div className="cfg-cards-layout">
            <aside className="cfg-toc">
              <div className="cfg-toc-search">
                <input
                  className="cfg-input"
                  placeholder="搜索名称 / ID…"
                  value={tocQuery}
                  onChange={(e) => setTocQuery(e.target.value)}
                />
              </div>
              <div className="cfg-toc-meta">
                共 {cards.length} 枚蛊虫 · {tocGroups.length} 个流派
              </div>
              <div className="cfg-toc-groups" ref={tocRef}>
                {filteredGroups.map((g) => (
                  <div className="cfg-toc-group" key={g.school}>
                    <div className="cfg-toc-group-title">
                      <span className="cfg-toc-dot" />
                      {g.school}
                      <span className="cfg-toc-count">{g.items.length}</span>
                    </div>
                    <ul className="cfg-toc-list">
                      {g.items.map((it) => (
                        <li
                          key={it.index}
                          className={
                            'cfg-toc-item' +
                            (activeIndex === it.index ? ' active' : '') +
                            (it.isImmortal ? ' immortal' : '')
                          }
                          title={it.defId}
                          onClick={() => jumpTo(it.index)}
                        >
                          <span className="cfg-toc-name">
                            {it.isImmortal ? '★ ' : ''}
                            {it.name}
                          </span>
                          <span className="cfg-toc-id">{it.defId}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                {filteredGroups.length === 0 && (
                  <div className="cfg-toc-empty">未找到匹配的蛊虫</div>
                )}
              </div>
            </aside>
            <div className="cfg-cards-wrap" ref={listRef}>
              <div className="cfg-global-help"><EffectFieldLegend /></div>
              {cards.map((card, i) => (
                <CardPanel
                  key={i}
                  card={card}
                  index={i}
                  fieldMap={cardFieldMap}
                  setField={setField}
                  delRow={delRow}
                  innerRef={(el) => (cardRefs.current[i] = el)}
                  dataIdx={i}
                  active={activeIndex === i}
                  onJump={jumpTo}
                />
              ))}
            </div>
          </div>
        ) : tab === 'relic' ? (
          <div className="cfg-cards-layout">
            <aside className="cfg-toc">
              <div className="cfg-toc-search">
                <input
                  className="cfg-input"
                  placeholder="搜索名称 / ID…"
                  value={relicTocQuery}
                  onChange={(e) => setRelicTocQuery(e.target.value)}
                />
              </div>
              <div className="cfg-toc-meta">
                共 {relics.length} 个至宝 · {relicTocGroups.length} 个分类
              </div>
              <div className="cfg-toc-groups" ref={relicTocRef}>
                {relicFilteredGroups.map((g) => (
                  <div className="cfg-toc-group" key={g.label}>
                    <div className="cfg-toc-group-title">
                      <span className="cfg-toc-dot" />
                      {g.label}
                      <span className="cfg-toc-count">{g.items.length}</span>
                    </div>
                    <ul className="cfg-toc-list">
                      {(expandedRelicGroups.has(g.label)
                        ? g.items
                        : g.items.slice(0, MAX_RELIC_TOC)
                      ).map((it) => (
                        <li
                          key={it.index}
                          className={'cfg-toc-item' + (relicActiveIndex === it.index ? ' active' : '')}
                          title={it.relicId}
                          onClick={() => jumpToRelic(it.index)}
                        >
                          <span className="cfg-toc-name">{it.name}</span>
                          <span className="cfg-toc-id">{it.relicId}</span>
                        </li>
                      ))}
                      {g.items.length > MAX_RELIC_TOC &&
                        (expandedRelicGroups.has(g.label) ? (
                          <li className="cfg-toc-more" onClick={() => toggleRelicGroup(g.label)}>
                            收起
                          </li>
                        ) : (
                          <li className="cfg-toc-more" onClick={() => toggleRelicGroup(g.label)}>
                            ＋{g.items.length - MAX_RELIC_TOC} 更多
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
                {relicFilteredGroups.length === 0 && (
                  <div className="cfg-toc-empty">未找到匹配的至宝</div>
                )}
              </div>
            </aside>
            <div className="cfg-table-wrap" ref={relicTableWrapRef}>
              <table className="cfg-table">
                <thead>
                  <tr>
                    <th className="cfg-col-idx">#</th>
                    {fields.map((f) => (
                      <th key={f.key} title={f.help ?? f.label}>
                        {f.label}
                      </th>
                    ))}
                    <th className="cfg-col-del">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr
                      key={(row.id as string) ?? i}
                      ref={(el) => (relicRowRefs.current[i] = el)}
                      data-idx={i}
                      className={relicActiveIndex === i ? 'cfg-row-active' : ''}
                    >
                      <td className="cfg-col-idx">{i + 1}</td>
                      {fields.map((f) => (
                        <td
                          key={f.key}
                          className={
                            f.kind === 'effects' || f.kind === 'upgrade' || f.key === 'desc'
                              ? 'cfg-cell-wide'
                              : ''
                          }
                        >
                          {renderCell(f, row, i)}
                        </td>
                      ))}
                      <td className="cfg-col-del">
                        <button className="cfg-del" onClick={() => delRow(i)} title="删除该行">
                          ✕
                        </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        ) : null}

        {tab === 'settings' && (
          <div className="cfg-settings" ref={settingsRef}>
            <p className="cfg-set-tip">
              以下为「新游戏」的初始配置：初始蛊虫、初始至宝、每回合抽蛊数量。修改后点「应用」即时生效（仅本次运行），或点「导出 settings.csv」持久化。
            </p>

            <div className="cfg-set-sec">
              <div className="cfg-set-sec-title">初始蛊虫（{settings.startingDeck.length} 枚）</div>
              <div className="cfg-set-list">
                {settings.startingDeck.map((id, i) => (
                  <div className="cfg-set-row" key={i}>
                    <select
                      className="cfg-input"
                      value={id}
                      onChange={(e) => {
                        const next = [...settings.startingDeck];
                        next[i] = e.target.value;
                        setSettings({ ...settings, startingDeck: next });
                      }}
                    >
                      {cardOptions.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                    <button
                      className="cfg-del"
                      title="移除该蛊"
                      onClick={() =>
                        setSettings({ ...settings, startingDeck: settings.startingDeck.filter((_, j) => j !== i) })
                      }
                    >✕</button>
                  </div>
                ))}
                {settings.startingDeck.length === 0 && <div className="cfg-set-empty">（空：新游戏将无蛊可抽）</div>}
              </div>
              <button
                className="cfg-btn cfg-btn-sm"
                onClick={() =>
                  setSettings({ ...settings, startingDeck: [...settings.startingDeck, cardOptions[0]?.value ?? ''] })
                }
              >＋ 添加卡牌</button>
            </div>

            <div className="cfg-set-sec">
              <div className="cfg-set-sec-title">初始至宝（{settings.startingRelics.length} 个）</div>
              <div className="cfg-set-list">
                {settings.startingRelics.map((id, i) => (
                  <div className="cfg-set-row" key={i}>
                    <select
                      className="cfg-input"
                      value={id}
                      onChange={(e) => {
                        const next = [...settings.startingRelics];
                        next[i] = e.target.value;
                        setSettings({ ...settings, startingRelics: next });
                      }}
                    >
                      {relicOptions.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                    <button
                      className="cfg-del"
                      title="移除该至宝"
                      onClick={() =>
                        setSettings({ ...settings, startingRelics: settings.startingRelics.filter((_, j) => j !== i) })
                      }
                    >✕</button>
                  </div>
                ))}
                {settings.startingRelics.length === 0 && <div className="cfg-set-empty">（空：新游戏无初始至宝）</div>}
              </div>
              <button
                className="cfg-btn cfg-btn-sm"
                onClick={() =>
                  setSettings({ ...settings, startingRelics: [...settings.startingRelics, relicOptions[0]?.value ?? ''] })
                }
              >＋ 添加至宝</button>
            </div>

            <div className="cfg-set-sec">
              <div className="cfg-set-sec-title">每回合抽牌数量</div>
              <input
                type="number"
                className="cfg-input cfg-num"
                min={1}
                max={10}
                value={settings.drawPerTurn}
                onChange={(e) => setSettings({ ...settings, drawPerTurn: Number(e.target.value) || DEFAULT_SETTINGS.drawPerTurn })}
              />
              <span className="cfg-set-hint">含战斗起手抽牌；流派至宝的额外抽牌会在其基础上叠加。</span>
            </div>
          </div>
        )}

        {tab === 'breakthrough' && (
          <div className="cfg-settings" ref={btRef}>
            <p className="cfg-set-tip">
              定义每一转（1转~10转）突破时可出现的选项ID列表。池中ID可混合被动突破与仙道杀招；已拿过的选项不再重复出现。
            </p>
            {breakthroughLevelLabels.map(({ level, label }) => {
              const pool = settings.breakthroughRewards?.[level] ?? [];
              return (
                <div key={level} className="cfg-set-sec">
                  <div className="cfg-set-sec-title">
                    {label} · <span style={{ fontWeight: 400, color: '#888' }}>{pool.length} 个选项</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
                    {pool.map((id, i) => (
                      <span key={i} className="cfg-bt-tag">
                        <select
                          className="cfg-input cfg-bt-select"
                          value={id}
                          onChange={(e) => {
                            const next = [...pool];
                            next[i] = e.target.value;
                            setSettings({ ...settings, breakthroughRewards: { ...settings.breakthroughRewards, [level]: next } });
                          }}
                        >
                          {breakthroughOptionLabels.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                        <button
                          className="cfg-del"
                          title="移除该选项"
                          onClick={() => {
                            const next = pool.filter((_, j) => j !== i);
                            setSettings({ ...settings, breakthroughRewards: { ...settings.breakthroughRewards, [level]: next } });
                          }}
                        >✕</button>
                      </span>
                    ))}
                    <button
                      className="cfg-btn cfg-btn-sm"
                      onClick={() => {
                        const defId = breakthroughOptionLabels[0]?.value ?? '';
                        const next = [...pool, defId];
                        setSettings({ ...settings, breakthroughRewards: { ...settings.breakthroughRewards, [level]: next } });
                      }}
                    >＋ 添加选项</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}


      </div>
    </div>
  );
}
