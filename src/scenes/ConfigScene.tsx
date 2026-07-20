import { useEffect, useRef, useState } from 'react';
import {
  CARD_FIELDS,
  RELIC_FIELDS,
  FieldDef,
  blankCardDef,
  blankRelic,
  encodePlayCondition,
  parsePlayCondition,
  encodeSelfRamp,
  parseSelfRamp,
} from '../data/csv';
import type { CardEffect, Card, School } from '../game/types';
import { EffectsEditor, UpgradeEditor, CardBodyEditor } from './ConfigEditors';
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

type Tab = 'card' | 'relic' | 'settings';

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
    // 自伤递增是对象类型，单独编码为 base=1|step=2 文本，编辑时再解析回对象
    if (f.key === 'selfRamp') {
      return (
        <input
          type="text"
          className="cfg-input"
          value={encodeSelfRamp(val)}
          placeholder="如 base=1|step=2"
          onChange={(e) => set('selfRamp', parseSelfRamp(e.target.value))}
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

  // 基础字段（不含 名称/ID/描述/效果/强化，这些单独呈现）
  const basicKeys = [
    'school', 'cardType', 'rarity', 'rank', 'cost',
    'isImmortal', 'exhaust', 'retain', 'forbidDraw',
    'playCondition', 'selfRamp', 'dudChance', 'art', 'sfx',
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
  useDragScroll(listRef);
  useDragScroll(tocRef);
  useDragScroll(tableRef);
  useDragScroll(settingsRef);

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
            : key === 'selfRamp' && val && typeof val === 'object'
              ? `base=${(val as { base?: number }).base ?? 0}|step=${(val as { step?: number }).step ?? 0}`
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
          <div className="cfg-table-wrap" ref={tableRef}>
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
                  <tr key={(row.id as string) ?? i}>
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


      </div>
    </div>
  );
}
