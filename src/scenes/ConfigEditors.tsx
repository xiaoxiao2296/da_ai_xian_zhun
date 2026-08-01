import type { Card, CardEffect, EffectType } from '../game/types';
import { encodeEffects, encodeUpgrade, encodePlayCondition, parsePlayCondition } from '../data/csv';

// -------------------------------------------------------------
// 结构化编辑器：把「效果 effects」与「强化覆盖 upgrade」做成和其它
// 字段一样的表单控件（下拉/数字输入），并把编码串作为只读结果参考。
// 这样非程序员也能看懂并配置，又能在底部核对导出的编码。
// -------------------------------------------------------------

const EFFECT_TYPE_OPTS: { value: EffectType; label: string }[] = [
  { value: 'attack', label: '攻击 attack' },
  { value: 'defend', label: '护盾 defend' },
  { value: 'draw', label: '抽牌 draw' },
  { value: 'buff', label: '增益 buff' },
  { value: 'power', label: '力量 power' },
  { value: 'guard', label: '护体 guard' },
  { value: 'gainEnergy', label: '真元 gainEnergy' },
  { value: 'poison', label: '中毒 poison' },
  { value: 'bleed', label: '流血 bleed' },
  { value: 'weaken', label: '虚弱 weaken' },
  { value: 'vulnerable', label: '易伤 vulnerable' },
  { value: 'heal', label: '回血 heal' },
  { value: 'selfDamage', label: '自伤 selfDamage' },
  { value: 'replayPlayed', label: '重演 replayPlayed' },
  { value: 'detonate', label: '引爆流血 detonate' },
  { value: 'bloodScaling', label: '已损生命增益 bloodScaling' },
  { value: 'gainMaxHp', label: '生命上限+ gainMaxHp' },
  { value: 'loseMaxHp', label: '生命上限- loseMaxHp' },
];

const BONUS_TYPE_OPTS = [
  { value: 'attack', label: '攻击攻击力' },
  { value: 'defend', label: '真气护盾' },
  { value: 'heal', label: '回血' },
];

const SCHOOL_OPTS = [
  { value: '力道', label: '力道' },
  { value: '智道', label: '智道' },
  { value: '炼道', label: '炼道' },
  { value: '血道', label: '血道' },
  { value: '食道', label: '食道' },
  { value: '变化道', label: '变化道' },
];

const TARGET_OPTS = [
  { value: 'enemy', label: '敌人 enemy' },
  { value: 'self', label: '自身 self' },
];

const numOrUndef = (s: string): number | undefined =>
  s === '' ? undefined : Number(s);

/** 根据效果类型，返回哪些字段引擎实际不读取，应灰化 */
function disabledByType(type: EffectType): { value: boolean; amount: boolean; reasonValue: string; reasonAmount: string } {
  // 只有抽牌读 amount，其余全部读 value
  if (type === 'draw') {
    return { value: true, amount: false, reasonValue: '抽牌只看次数(amount)，此栏无效', reasonAmount: '' };
  }
  // 重演(replayPlayed)只读 school/times，value/target/amount 均无效
  if (type === 'replayPlayed') {
    return { value: true, amount: true, reasonValue: '重演只看「重演流派/重演次数」，数值 value 无效', reasonAmount: '重演不看次数 amount，此栏无效' };
  }
  // 引爆(detonate)的 value 不直接使用，伤害来自流血层数
  if (type === 'detonate') {
    return { value: true, amount: true, reasonValue: '引爆伤害取决于流血层数，不填 value', reasonAmount: '引爆不看次数 amount' };
  }
  return { value: false, amount: true, reasonValue: '', reasonAmount: `当前类型"${type}"只看数值(value)，此栏无效` };
}

// 效果字段图例（全局，只在蛊虫列表顶部展示一次，不在每张卡重复）
export function EffectFieldLegend() {
  return (
    <>
      <div className="cfg-hint">
        每条「效果」代表蛊虫发动时的一项作用。填写后上方卡片会自动算出总描述，底部「编码结果」可直接复制导入。
      </div>
      <div className="cfg-field-legend">
        <span><b>效果类型</b>：发动什么（攻击/护盾/抽牌/中毒…）</span>
        <span><b>数值</b>：核心数字（伤害量、护盾量、抽牌数等）</span>
        <span><b>次数</b>：作用几次（如中毒持续回合、回血次数）</span>
        <span><b>目标</b>：打敌人还是作用自己</span>
        <span><b>递增值</b>：随蛊虫逐次打出累加（数值=基础值+递增值×次数，仅攻击/护盾/自伤生效）</span>
        <span><b>联动</b>：同一流派连续出牌时额外触发的效果（<b>橙底框</b>为杀招联动参数，留空=不联动）</span>
        <span><b>类型专属参数</b>：随效果类型出现的额外字段（吸血护盾/引爆/增益等）以<b>绿底框</b>区分，与联动无关</span>
      </div>
    </>
  );
}

// 效果列表的结构化编辑器（可被「效果」列与「强化」列复用）
export function EffectsEditor({
  value,
  onChange,
  label,
  hideEncoded,
  hideHelp,
}: {
  value: CardEffect[];
  onChange: (v: CardEffect[]) => void;
  label?: string;
  hideEncoded?: boolean;
  hideHelp?: boolean;
}) {
  const effects = value ?? [];
  const update = (next: CardEffect[]) => onChange(next);
  const setEffect = (i: number, patch: Partial<CardEffect>) =>
    update(effects.map((e, idx) => (idx === i ? { ...e, ...patch } : e)));
  const add = () => update([...effects, { type: 'attack', value: 5, target: 'enemy' }]);
  const remove = (i: number) => update(effects.filter((_, idx) => idx !== i));

  return (
    <div className="cfg-subedit">
      {label && <div className="cfg-subedit-label">{label}</div>}
      {!hideHelp && <EffectFieldLegend />}
      {effects.length === 0 && (
        <div className="cfg-subempty">（无效果，点下方按钮添加）</div>
      )}
      {effects.map((e, i) => {
        const dm = disabledByType(e.type);
        return (
        <div className="cfg-effect-row" key={i}>
          <div className="cfg-fld">
            <label className="cfg-fld-label">效果类型</label>
            <select
              className="cfg-input"
              value={e.type}
              onChange={(ev) => {
                const newType = ev.target.value as EffectType;
                const patch: Partial<CardEffect> = { type: newType };
                // 切换类型时自动清空不再读取的字段
                if (newType === 'draw') patch.value = undefined;
                else patch.amount = undefined;
                if (newType === 'replayPlayed') {
                  patch.value = undefined;
                  patch.target = undefined;
                }
                setEffect(i, patch);
              }}
            >
              {EFFECT_TYPE_OPTS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className={'cfg-fld' + (dm.value ? ' cfg-fld-disabled' : '')}>
            <label className="cfg-fld-label" title={dm.reasonValue || '基础数值 value：伤害/护盾/回血/真元/中毒层数等核心数字'}>
              数值 value
            </label>
            <input
              className="cfg-input cfg-num"
              type="number"
              placeholder={dm.value ? '（无需填写）' : '如 5'}
              disabled={dm.value}
              value={dm.value ? '' : (e.value ?? '')}
              onChange={(ev) => setEffect(i, { value: numOrUndef(ev.target.value) })}
            />
          </div>
          <div className={'cfg-fld' + (dm.amount ? ' cfg-fld-disabled' : '')}>
            <label className="cfg-fld-label" title={dm.reasonAmount || '数量/次数 amount：抽牌数'}>
              次数 amount
            </label>
            <input
              className="cfg-input cfg-num"
              type="number"
              placeholder={dm.amount ? '（无需填写）' : '如 2'}
              disabled={dm.amount}
              value={dm.amount ? '' : (e.amount ?? '')}
              onChange={(ev) => setEffect(i, { amount: numOrUndef(ev.target.value) })}
            />
          </div>
          <div className="cfg-fld">
            <label className="cfg-fld-label" title="作用目标 target：敌人或自身。目前仅 attack 类型检查此字段（自伤/伤敌）">
              目标 target
            </label>
            <select
              className="cfg-input"
              value={e.target ?? 'enemy'}
              onChange={(ev) =>
                setEffect(i, { target: ev.target.value as 'self' | 'enemy' })
              }
            >
              {TARGET_OPTS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className={'cfg-fld' + (dm.value ? ' cfg-fld-disabled' : '')}>
            <label className="cfg-fld-label" title="递增值 increment：本蛊虫逐次打出时，该效果数值 = 基础值(value) + 递增值(increment) × 已打出次数。仅攻击/护盾/自伤生效">
              递增值 increment
            </label>
            <input
              className="cfg-input cfg-num"
              type="number"
              placeholder={dm.value ? '（无需填写）' : '如 2'}
              disabled={dm.value}
              value={dm.value ? '' : (e.increment ?? '')}
              onChange={(ev) => setEffect(i, { increment: numOrUndef(ev.target.value) })}
            />
          </div>
          <div className="cfg-fld cfg-fld-combo">
            <label className="cfg-fld-label" title="联动类型 comboType：同流派连出时额外触发的类型">
              联动类型
            </label>
            <select
              className="cfg-input"
              value={e.comboType ?? ''}
              onChange={(ev) =>
                setEffect(i, { comboType: (ev.target.value || undefined) as EffectType | undefined })
              }
            >
              <option value="">（无联动）</option>
              {EFFECT_TYPE_OPTS.filter(
                (o) => o.value !== 'replayPlayed' && o.value !== 'selfDamage'
                  && o.value !== 'bloodScaling' && o.value !== 'gainMaxHp' && o.value !== 'loseMaxHp',
              ).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="cfg-fld cfg-fld-combo">
            <label className="cfg-fld-label" title="联动数值 comboValue：联动时触发的数值">
              联动数值
            </label>
            <input
              className="cfg-input cfg-num"
              type="number"
              placeholder="如 3"
              value={e.comboValue ?? ''}
              onChange={(ev) => setEffect(i, { comboValue: numOrUndef(ev.target.value) })}
            />
          </div>
          {/* ——— 血道扩展字段 ——— */}
          {e.type === 'attack' && (
            <div className="cfg-fld cfg-fld-extra">
              <label className="cfg-fld-label" title="吸血护盾比例 blockOnDamageRatio：本次伤害的 X% 转化为真气（1.0=100%，仅攻击有效）">
                吸血护盾%
              </label>
              <input
                className="cfg-input cfg-num"
                type="number" step="0.1" min="0" max="2"
                placeholder="如 1.0"
                value={e.blockOnDamageRatio ?? ''}
                onChange={(ev) => setEffect(i, { blockOnDamageRatio: numOrUndef(ev.target.value) })}
              />
            </div>
          )}
          {e.type === 'detonate' && (
            <>
              <div className="cfg-fld cfg-fld-extra">
                <label className="cfg-fld-label" title="引爆额外伤害 bonusDamage：引爆流血伤口同时额外造成 X 点伤">
                  引爆额外伤
                </label>
                <input className="cfg-input cfg-num" type="number" placeholder="如 6"
                  value={e.bonusDamage ?? ''}
                  onChange={(ev) => setEffect(i, { bonusDamage: numOrUndef(ev.target.value) })} />
              </div>
              <div className="cfg-fld cfg-fld-extra">
                <label className="cfg-fld-label" title="引爆回血 healOnDetonate：引爆流血时额外回复 X 血">
                  引爆回血
                </label>
                <input className="cfg-input cfg-num" type="number" placeholder="如 3"
                  value={e.healOnDetonate ?? ''}
                  onChange={(ev) => setEffect(i, { healOnDetonate: numOrUndef(ev.target.value) })} />
              </div>
            </>
          )}
          {e.type === 'bloodScaling' && (
            <>
              <div className="cfg-fld cfg-fld-extra">
                <label className="cfg-fld-label" title="每N点已损生命 perMissingHp：已损失生命每达该值，增益递增一档">
                  每N点已损
                </label>
                <input className="cfg-input cfg-num" type="number" placeholder="如 10"
                  value={e.perMissingHp ?? ''}
                  onChange={(ev) => setEffect(i, { perMissingHp: numOrUndef(ev.target.value) })} />
              </div>
              <div className="cfg-fld cfg-fld-extra">
                <label className="cfg-fld-label" title="增益类型 bonusType：额外增益的作用类型（攻击/护盾/回血）">
                  增益类型
                </label>
                <select className="cfg-input"
                  value={e.bonusType ?? 'attack'}
                  onChange={(ev) => setEffect(i, { bonusType: ev.target.value as 'attack' | 'defend' | 'heal' })}>
                  {BONUS_TYPE_OPTS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className="cfg-fld cfg-fld-extra">
                <label className="cfg-fld-label" title="每档增益量 bonusValue：每N点已损生命额外增加的值">
                  每档增益
                </label>
                <input className="cfg-input cfg-num" type="number" placeholder="如 1"
                  value={e.bonusValue ?? ''}
                  onChange={(ev) => setEffect(i, { bonusValue: numOrUndef(ev.target.value) })} />
              </div>
            </>
          )}
          {e.type === 'gainMaxHp' && (
            <div className="cfg-fld cfg-fld-extra">
              <label className="cfg-checkbox-label" title="同步回血 alsoHeal：提升上限时是否同时回复等量的当前生命">
                <input type="checkbox" checked={!!e.alsoHeal}
                  onChange={(ev) => setEffect(i, { alsoHeal: ev.target.checked })} />
                同步回血
              </label>
            </div>
          )}
          {e.type === 'loseMaxHp' && (
            <div className="cfg-fld cfg-fld-extra">
              <label className="cfg-checkbox-label" title="钳制当前血 clampCurrent：降上限后若当前血溢出则削减至新上限">
                <input type="checkbox" checked={!!e.clampCurrent}
                  onChange={(ev) => setEffect(i, { clampCurrent: ev.target.checked })} />
                钳制当前血
              </label>
            </div>
          )}
          {e.type === 'selfDamage' && (
            <div className="cfg-fld cfg-fld-extra">
              <label className="cfg-fld-label" title="比例自伤 selfDamageRatio：以当前生命比例自伤（如 0.5=半血），与 value 叠加">
                比例自伤
              </label>
              <input className="cfg-input cfg-num" type="number" step="0.05" min="0" max="1"
                placeholder="如 0.5"
                value={e.selfDamageRatio ?? ''}
                onChange={(ev) => setEffect(i, { selfDamageRatio: numOrUndef(ev.target.value) })} />
            </div>
          )}
          {e.type === 'replayPlayed' && (
            <>
              <div className="cfg-fld">
                <label className="cfg-fld-label" title="重演过滤流派 school：只重演该流派的蛊虫；留空=不限流派">
                  重演流派
                </label>
                <select
                  className="cfg-input"
                  value={e.school ?? ''}
                  onChange={(ev) => setEffect(i, { school: (ev.target.value || undefined) as CardEffect['school'] })}
                >
                  <option value="">（不限流派）</option>
                  {SCHOOL_OPTS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="cfg-fld">
                <label className="cfg-fld-label" title="重演次数 times：本效果将已打出的蛊虫效果再现几次">
                  重演次数
                </label>
                <input
                  className="cfg-input cfg-num"
                  type="number"
                  placeholder="如 1"
                  value={e.times ?? 1}
                  onChange={(ev) => setEffect(i, { times: numOrUndef(ev.target.value) })}
                />
              </div>
            </>
          )}
          <button className="cfg-del" title="删除该效果" onClick={() => remove(i)}>
            ✕ 删除
          </button>
        </div>
        );
      })}
      <button className="cfg-btn cfg-btn-sm" onClick={add}>
        ＋ 加效果
      </button>
      {!hideEncoded && (
        <div className="cfg-encoded">
          <span className="cfg-encoded-label">编码结果（参考）：</span>
          <code>{encodeEffects(effects)}</code>
        </div>
      )}
    </div>
  );
}

// 描述 + 效果 的组合编辑器（卡牌主体），参考强化覆盖：
// 上方一个描述文本框 + 蛊虫属性（attributes，与下方强化覆盖顶部排版一致），
// 下方复用 EffectsEditor 编辑效果，并在底部展示编码串。
// attributes 用于把「真元消耗/蛊虫属性」等字段纳入描述部分，与「强化覆盖」对应字段形成对照。
import type { ReactNode } from 'react';

export function CardBodyEditor({
  desc,
  effects,
  onDescChange,
  onEffectsChange,
  attributes,
}: {
  desc?: string;
  effects: CardEffect[];
  onDescChange: (v: string | undefined) => void;
  onEffectsChange: (v: CardEffect[]) => void;
  attributes?: ReactNode;
}) {
  return (
    <div className="cfg-subedit">
      <div className="cfg-subrow cfg-subrow-inline">
        <label className="cfg-field-label" title="描述：玩家在卡面上看到的作用说明文字">
          描述
        </label>
        <input
          className="cfg-input cfg-input-short"
          type="text"
          placeholder="如：对敌人造成 5 点伤害"
          value={desc ?? ''}
          onChange={(ev) => onDescChange(ev.target.value === '' ? undefined : ev.target.value)}
        />
      </div>
      {attributes}
      <EffectsEditor label="效果" value={effects} onChange={onEffectsChange} hideHelp />
    </div>
  );
}

// 强化覆盖的结构化编辑器：含 effects / desc / cost / rank，并展示编码串
export function UpgradeEditor({
  value,
  onChange,
}: {
  value: Partial<Card>;
  onChange: (v: Partial<Card>) => void;
}) {
  const up = value ?? ({} as Partial<Card>);
  const setField = (k: keyof Card, v: unknown) => onChange({ ...up, [k]: v });

  return (
    <div className="cfg-subedit">
      <div className="cfg-subrow cfg-subrow-inline">
        <label className="cfg-field-label" title="描述：强化后卡面展示的作用说明">描述</label>
        <input
          className="cfg-input cfg-input-short"
          type="text"
          placeholder="强化后展示的说明（留空=沿用原描述）"
          value={up.desc ?? ''}
          onChange={(ev) => setField('desc', ev.target.value === '' ? undefined : ev.target.value)}
        />
      </div>
      <div className="cfg-subrow cfg-subrow-inline">
        <label className="cfg-field-label" title="真元消耗 cost：打出此蛊需要消耗的真元，留空=不变">
          真元消耗
        </label>
        <input
          className="cfg-input cfg-num cfg-num-upgrade"
          type="number"
          placeholder="留空=不变"
          value={up.cost ?? ''}
          onChange={(ev) => setField('cost', numOrUndef(ev.target.value))}
        />
        <label className="cfg-field-label" title="转数 rank：强化后的品质/阶位，留空=不变">转数</label>
        <input
          className="cfg-input cfg-num cfg-num-upgrade"
          type="number"
          placeholder="留空=不变"
          value={up.rank ?? ''}
          onChange={(ev) => setField('rank', numOrUndef(ev.target.value))}
        />
        <label className="cfg-field-label" title="哑火概率 dudChance：强化后逆转失败概率(0~1)，留空=沿用原概率">
          哑火概率
        </label>
        <input
          className="cfg-input cfg-num cfg-num-upgrade"
          type="number"
          step="0.05"
          min="0"
          max="1"
          placeholder="留空=不变"
          value={up.dudChance ?? ''}
          onChange={(ev) => setField('dudChance', numOrUndef(ev.target.value))}
        />
      </div>
      <div className="cfg-subrow cfg-subrow-inline">
        <label className="cfg-field-label" title="击杀生命上限 onKillGainMaxHp：以此蛊击杀敌人时永久最大生命 +value，留空=不变">
          击杀生命上限
        </label>
        <input
          className="cfg-input cfg-num cfg-num-upgrade"
          type="number"
          placeholder="留空=不变"
          value={up.onKillGainMaxHp ?? ''}
          onChange={(ev) => setField('onKillGainMaxHp', numOrUndef(ev.target.value))}
        />
      </div>
      <div className="cfg-subrow cfg-subrow-inline">
        <label className="cfg-field-label" title="打出门槛 playCondition：强化后限制打出条件，如 hpPercentBelow=0.2，留空=沿用原门槛">
          打出门槛
        </label>
        <input
          className="cfg-input cfg-input-narrow"
          type="text"
          placeholder="如 hpPercentBelow=0.2"
          value={up.playCondition ? encodePlayCondition(up.playCondition) : ''}
          onChange={(ev) =>
            setField('playCondition', ev.target.value.trim() ? parsePlayCondition(ev.target.value) : undefined)
          }
        />
        <label className="cfg-checkbox-label" title="消耗 exhaust：强化后打出即移出本场（不进弃牌堆）">
          <input
            type="checkbox"
            checked={!!up.exhaust}
            onChange={(ev) => setField('exhaust', ev.target.checked)}
          />
          消耗
        </label>
        <label className="cfg-checkbox-label" title="保留 retain：强化后回合结束仍留手牌（不进弃牌堆）">
          <input
            type="checkbox"
            checked={!!up.retain}
            onChange={(ev) => setField('retain', ev.target.checked)}
          />
          保留
        </label>
      </div>
      <EffectsEditor
        label="强化效果（覆盖 effects）"
        hideEncoded
        hideHelp
        value={up.effects ?? []}
        onChange={(v) => setField('effects', v.length ? v : undefined)}
      />
      <div className="cfg-encoded">
        <span className="cfg-encoded-label">编码结果（参考）：</span>
        <code>{encodeUpgrade(up)}</code>
      </div>
    </div>
  );
}
