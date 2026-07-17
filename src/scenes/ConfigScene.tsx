import { useState } from 'react';
import {
  CARD_FIELDS,
  RELIC_FIELDS,
  FieldDef,
  blankCardDef,
  blankRelic,
} from '../data/csv';
import type { CardEffect, Card } from '../game/types';
import { EffectsEditor, UpgradeEditor, CardBodyEditor } from './ConfigEditors';
import {
  applyCardsCsv,
  applyRelicsCsv,
  cardsToCsv,
  relicsToCsv,
  currentCards,
  currentRelics,
} from '../data/configLoader';
import type { CardDef, Relic } from '../game/types';
import '../styles/config.css';

type Tab = 'card' | 'relic';

// 单个蛊虫的卡片式编辑面板：表头(名称/ID/删除) + 基础字段网格 + 描述效果 + 强化覆盖。
// 相比横向宽表，整张蛊虫在一个面板内纵向展开，配置更直观。
function CardPanel({
  card,
  index,
  fieldMap,
  setField,
  delRow,
}: {
  card: CardDef;
  index: number;
  fieldMap: Record<string, FieldDef>;
  setField: (i: number, key: string, value: unknown) => void;
  delRow: (i: number) => void;
}) {
  const row = card as unknown as Record<string, unknown>;
  const set = (k: string, v: unknown) => setField(index, k, v);

  const renderControl = (f: FieldDef) => {
    const val = row[f.key];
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
    'playCondition', 'dudChance', 'art', 'sfx',
  ];

  return (
    <div className="cfg-card">
      <div className="cfg-card-head">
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
  const [msg, setMsg] = useState('');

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
      setMsg('✅ 已应用到当前游戏（仅本次运行生效）。如需永久保存，请点「导出 cards.csv / relics.csv」，并覆盖到项目 public/data/ 目录下的同名文件。');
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
            </div>
            <div className="cfg-actions">
              <button className="cfg-btn" onClick={addRow}>＋ 新增</button>
              <button className="cfg-btn cfg-btn-primary" onClick={applyLive}>应用</button>
              <button className="cfg-btn" onClick={exportCards}>导出 cards.csv</button>
              <button className="cfg-btn" onClick={exportRelics}>导出 relics.csv</button>
              <button className="cfg-btn cfg-btn-ghost" onClick={onClose}>返回</button>
            </div>
          </div>
          {msg && <div className="cfg-msg">{msg}</div>}
        </header>

        {tab === 'card' ? (
          <div className="cfg-cards-wrap">
            {cards.map((card, i) => (
              <CardPanel
                key={(card.defId as string) ?? i}
                card={card}
                index={i}
                fieldMap={cardFieldMap}
                setField={setField}
                delRow={delRow}
              />
            ))}
          </div>
        ) : (
          <div className="cfg-table-wrap">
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
        )}


      </div>
    </div>
  );
}
