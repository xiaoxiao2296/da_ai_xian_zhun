// 怪物立绘（参考鬼谷八荒写意妖兽风：水墨骨架 + 朱砂妖纹 + 写意笔触）
// 根据敌人 defId 渲染不同形态；纯 SVG 程序化绘制，无外部图片。
import type { Enemy } from '../game/types';

// 不同敌人的配色与形态
const STYLES: Record<string, { robe: string; accent: string; dark: string }> = {
  gu_chong: { robe: '#6a7d4a', accent: '#b6d36a', dark: '#2f3a1f' },   // 蛊虫：绿
  yi_ren:   { robe: '#5a6b7d', accent: '#9fc4e0', dark: '#1f2a36' },   // 异人：青灰
  xiong_yao:{ robe: '#7a3a4a', accent: '#e06a8a', dark: '#2f141d' },   // 血线蜈：暗红
  mo_xiu:   { robe: '#3a2f5a', accent: '#a06aff', dark: '#1a1030' },   // 魔道蛊师：紫黑
  xian_jiang:{ robe: '#caa24a', accent: '#ffe08a', dark: '#4a3810' },  // 天庭战将：金
  kuang_xiu:{ robe: '#5a2f3a', accent: '#ff7da0', dark: '#2a1018' },   // 疯魔窟修士：艳红
  huang_shou:{ robe: '#8a4a2f', accent: '#e0905a', dark: '#3a1c10' },  // 赤睛虎：赤
  huang_zhi: { robe: '#4a6b4a', accent: '#8fd36a', dark: '#1f331f' },  // 噬魂藤：藤绿
  huang_shou_jin:{ robe: '#a8742f', accent: '#ffc05a', dark: '#3a2410' }, // 金瞳狮：金赤
  huang_zhi_jin:{ robe: '#3a6b5a', accent: '#8fe0c0', dark: '#1f3330' }, // 千丝柳：青绿
  xian_yi:  { robe: '#b06a2a', accent: '#ffb45a', dark: '#3a2410' },   // 异人王者：橙金
  zun_zhe:  { robe: '#5a2f5a', accent: '#c77dff', dark: '#2a102a' },   // 魔尊：紫
  // —— 第一章 Boss ——
  tian_he:  { robe: '#8a8ad0', accent: '#e0e0ff', dark: '#2a2a4a' },   // 天鹤上人：鹤白蓝
  gu_yue_yidai:{ robe: '#5a7a6a', accent: '#9fe0c0', dark: '#1f332a' },// 古月一代：月绿
  // —— 第二章 Boss ——
  bai_ning_bing:{ robe: '#6a9ad0', accent: '#bfe6ff', dark: '#1f334a' },// 白凝冰：冰蓝
  tie_ruo_nan:{ robe: '#7a7a8a', accent: '#c0c0d0', dark: '#2a2a33' }, // 铁若男：铁灰
  // —— 第三章 Boss ——
  ying_wu_xie:{ robe: '#3a2f4a', accent: '#9a7dff', dark: '#1a1028' }, // 影无邪：影紫
  jian_tian_ta_zhu:{ robe: '#caa24a', accent: '#ffe08a', dark: '#4a3810' }, // 监天塔主：金
  // —— 第四章 Boss ——
  ju_yang_yizhi:{ robe: '#c23a2a', accent: '#ff8a6a', dark: '#4a1410' },// 巨阳意志：烈日红
  mo_yao_yizhi:{ robe: '#2a3a5a', accent: '#7da0ff', dark: '#101a2a' }, // 墨瑶意志：墨蓝
  // —— 第五章 Boss ——
  xue_hu_laozu:{ robe: '#d8e8ff', accent: '#ffffff', dark: '#3a4a5a' }, // 雪胡老祖：雪白
  yuan_lian_yizhi:{ robe: '#3a6b4a', accent: '#8fe0a0', dark: '#1f3320' }, // 元莲意志：莲青
  // —— 第六章 Boss ——
  long_gong: { robe: '#c0a030', accent: '#ffe070', dark: '#4a3810' },  // 龙公：龙金
  // —— 第七章 Boss ——
  xing_xiu_xianzun:{ robe: '#2a2a6a', accent: '#9aa8ff', dark: '#10103a' }, // 星宿仙尊：星蓝
  ju_yang_xianzun:{ robe: '#a02020', accent: '#ff7a5a', dark: '#3a0c0c' },  // 巨阳仙尊：赤金
  yue_tu_xianzun:{ robe: '#caa0c0', accent: '#ffd0f0', dark: '#4a2a40' },    // 乐土仙尊：慈粉
  // —— 隐藏层 ——
  hun_dun_mu:{ robe: '#2a2a2a', accent: '#d0d0d0', dark: '#080808' },  // 混沌蛊母：混沌灰
};

export default function EnemyPortrait({ enemy, hit }: { enemy: Enemy; hit?: boolean }) {
  const defId = enemy.defId || enemy.id;
  const s = STYLES[defId] || STYLES.gu_chong;
  const boss = enemy.isBoss;
  const elite = enemy.isElite;
  const glow = boss ? 'url(#eGlowBoss)' : elite ? 'url(#eGlowElite)' : 'url(#eGlow)';

  return (
    <div className={`portrait portrait-enemy ${hit ? 'is-hit' : ''} ${boss ? 'is-boss' : ''} ${elite ? 'is-elite' : ''}`} aria-hidden>
      <svg viewBox="0 0 200 320" className="portrait-svg">
        <defs>
          <radialGradient id="eGlow" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor={`${s.accent}55`} />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
          <radialGradient id="eGlowElite" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor={`${s.accent}77`} />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
          <radialGradient id="eGlowBoss" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor={`${s.accent}99`} />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
          <linearGradient id="eBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={s.robe} />
            <stop offset="100%" stopColor={s.dark} />
          </linearGradient>
        </defs>

        {/* 妖气光晕 */}
        <ellipse cx="100" cy="130" rx={boss ? 110 : 96} ry={boss ? 130 : 116} fill={glow} />

        {/* 写意妖纹（背后朱砂笔触） */}
        <g className="e-tattoo" stroke={s.accent} strokeWidth="2.4" fill="none" opacity="0.7" strokeLinecap="round">
          <path d="M100 40 q24 30 0 70 q-24 40 0 90" />
          <path d="M70 70 q30 20 60 0" />
          <path d="M66 150 q34 26 68 0" />
        </g>

        {/* 不同形态主体 */}
        {defId === 'gu_chong' && <BugBody s={s} />}
        {defId === 'yi_ren' && <YiRenBody s={s} />}
        {defId === 'huang_shou' && <BeastBody s={s} />}
        {defId === 'huang_zhi' && <VineBody s={s} />}
        {defId === 'zun_zhe' && <DemonBody s={s} />}
        {/* 龙公：龙形；雪胡老祖：雪须老者；其余 Boss/精英用尊者魔影 */}
        {defId === 'long_gong' && <DragonBody s={s} />}
        {defId === 'xue_hu_laozu' && <ElderBody s={s} />}
        {['tian_he','gu_yue_yidai','bai_ning_bing','tie_ruo_nan','ying_wu_xie','jian_tian_ta_zhu','ju_yang_yizhi','mo_yao_yizhi','yuan_lian_yizhi','xing_xiu_xianzun','ju_yang_xianzun','yue_tu_xianzun','hun_dun_mu'].includes(defId) && <DemonBody s={s} />}
        {['xiong_yao','mo_xiu','xian_jiang','kuang_xiu','huang_shou_jin','huang_zhi_jin','xian_yi'].includes(defId) && (defId === 'huang_shou_jin' || defId === 'huang_zhi_jin' ? <BeastBody s={s} /> : <YiRenBody s={s} />)}
        {!STYLES[defId] && <BeastBody s={s} />}
      </svg>
    </div>
  );
}

/* —— 噬灵蛊虫：多足甲虫态 —— */
function BugBody({ s }: { s: { robe: string; accent: string; dark: string } }) {
  return (
    <g className="e-body">
      <ellipse cx="100" cy="170" rx="52" ry="64" fill={`url(#eBody)`} />
      <path d="M100 106 L100 234" stroke={s.dark} strokeWidth="3" />
      {/* 甲壳光泽 */}
      <ellipse cx="84" cy="150" rx="14" ry="20" fill={s.accent} opacity="0.5" />
      {/* 头部 */}
      <circle cx="100" cy="100" r="20" fill={s.dark} />
      <circle cx="92" cy="98" r="5" fill={s.accent} />
      <circle cx="108" cy="98" r="5" fill={s.accent} />
      {/* 钳足 */}
      <g stroke={s.dark} strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M52 150 q-26 6 -34 30" />
        <path d="M148 150 q26 6 34 30" />
        <path d="M56 200 q-24 14 -28 40" />
        <path d="M144 200 q24 14 28 40" />
        <path d="M70 226 q-14 26 -16 48" />
        <path d="M130 226 q14 26 16 48" />
      </g>
      {/* 触角 */}
      <path d="M92 82 q-16 -22 -28 -28" stroke={s.accent} strokeWidth="2.4" fill="none" />
      <path d="M108 82 q16 -22 28 -28" stroke={s.accent} strokeWidth="2.4" fill="none" />
    </g>
  );
}

/* —— 低阶异人：佝偻持杖人形 —— */
function YiRenBody({ s }: { s: { robe: string; accent: string; dark: string } }) {
  return (
    <g className="e-body">
      {/* 长袍 */}
      <path fill={`url(#eBody)`} d="M72 150 Q100 138 128 150 L142 290 Q100 308 58 290 Z" />
      {/* 兜帽 */}
      <path fill={s.dark} d="M74 110 Q100 78 126 110 Q118 96 100 94 Q82 96 74 110 Z" />
      {/* 阴影脸 */}
      <ellipse cx="100" cy="116" rx="16" ry="18" fill="#0d0a12" />
      <circle cx="93" cy="114" r="3.4" fill={s.accent} />
      <circle cx="107" cy="114" r="3.4" fill={s.accent} />
      {/* 枯手 */}
      <circle cx="62" cy="200" r="9" fill={s.dark} />
      <circle cx="138" cy="200" r="9" fill={s.dark} />
      {/* 骨杖 */}
      <path d="M138 150 L150 280" stroke="#cabf9a" strokeWidth="4" strokeLinecap="round" />
      <circle cx="150" cy="148" r="6" fill={s.accent} />
    </g>
  );
}

/* —— 赤睛虎：四足妖兽 —— */
function BeastBody({ s }: { s: { robe: string; accent: string; dark: string } }) {
  return (
    <g className="e-body">
      {/* 身躯 */}
      <path fill={`url(#eBody)`} d="M50 180 Q40 140 100 138 Q160 140 150 180 L156 250 Q100 268 44 250 Z" />
      {/* 头（左前） */}
      <path fill={s.robe} d="M150 150 q34 -6 40 22 q-6 26 -40 24 q-12 -24 0 -46 Z" />
      <circle cx="178" cy="166" r="6" fill="#ff3a2a" className="e-eye" />
      {/* 虎纹 */}
      <g stroke={s.dark} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8">
        <path d="M70 160 q6 14 0 28" />
        <path d="M90 158 q6 16 0 32" />
        <path d="M110 158 q6 16 0 32" />
        <path d="M130 162 q6 12 0 24" />
      </g>
      {/* 腿 */}
      <g fill={s.dark}>
        <rect x="56" y="248" width="14" height="40" rx="4" />
        <rect x="92" y="252" width="14" height="40" rx="4" />
        <rect x="128" y="248" width="14" height="40" rx="4" />
        <rect x="112" y="250" width="14" height="40" rx="4" />
      </g>
      {/* 尾 */}
      <path d="M50 180 q-34 6 -36 44" stroke={s.robe} strokeWidth="10" fill="none" strokeLinecap="round" />
      {/* 獠牙 */}
      <path d="M172 184 l-3 10 l5 -2 Z" fill="#fff" />
    </g>
  );
}

/* —— 噬魂藤：藤蔓妖植 —— */
function VineBody({ s }: { s: { robe: string; accent: string; dark: string } }) {
  return (
    <g className="e-body">
      {/* 主干 */}
      <path fill={`url(#eBody)`} d="M84 160 Q100 150 116 160 L122 296 Q100 310 78 296 Z" />
      {/* 藤蔓触手 */}
      <g stroke={s.robe} strokeWidth="7" fill="none" strokeLinecap="round">
        <path d="M84 170 q-40 -10 -54 30 q10 20 28 14" />
        <path d="M116 170 q40 -10 54 30 q-10 20 -28 14" />
        <path d="M88 200 q-36 10 -40 54" />
        <path d="M112 200 q36 10 40 54" />
      </g>
      {/* 花苞头 */}
      <circle cx="100" cy="128" r="26" fill={s.dark} />
      <circle cx="100" cy="128" r="14" fill={s.accent} opacity="0.85" className="e-eye" />
      {/* 利齿 */}
      <g fill="#fff">
        <path d="M90 140 l4 10 l4 -8 Z" />
        <path d="M102 140 l4 10 l4 -8 Z" />
      </g>
      {/* 叶 */}
      <path d="M40 200 Q14 190 8 214 Q30 224 40 200 Z" fill={s.accent} opacity="0.7" />
      <path d="M160 200 Q186 190 192 214 Q170 224 160 200 Z" fill={s.accent} opacity="0.7" />
    </g>
  );
}

/* —— 幽魂魔尊：飘逸魔影 —— */
function DemonBody({ s }: { s: { robe: string; accent: string; dark: string } }) {
  return (
    <g className="e-body">
      {/* 魔袍（宽大飘逸） */}
      <path fill={`url(#eBody)`} d="M70 140 Q100 120 130 140 L160 300 Q100 326 40 300 Z" />
      {/* 飘动魔气下摆 */}
      <g className="e-sleeve" fill={s.dark} opacity="0.92">
        <path d="M40 300 Q18 250 30 318 Q42 290 56 308 Z" />
        <path d="M160 300 Q182 250 170 318 Q158 290 144 308 Z" />
      </g>
      {/* 魔冠 */}
      <path fill={s.accent} d="M78 96 Q100 70 122 96 L116 86 Q100 74 84 86 Z" opacity="0.92" />
      {/* 阴影脸 + 双目妖光 */}
      <ellipse cx="100" cy="116" rx="20" ry="22" fill="#0a0610" />
      <circle cx="91" cy="112" r="5" fill={s.accent} className="e-eye" />
      <circle cx="109" cy="112" r="5" fill={s.accent} className="e-eye" />
      {/* 魔纹 */}
      <g stroke={s.accent} strokeWidth="2" fill="none" opacity="0.8">
        <path d="M100 150 q20 24 0 60 q-20 24 0 50" />
      </g>
    </g>
  );
}

/* —— 龙公：盘绕金龙 —— */
function DragonBody({ s }: { s: { robe: string; accent: string; dark: string } }) {
  return (
    <g className="e-body">
      {/* 龙身（盘绕） */}
      <path fill="none" stroke={`url(#eBody)`} strokeWidth="26" strokeLinecap="round"
        d="M60 260 Q40 200 90 180 Q150 160 150 210 Q150 260 100 250 Q60 242 80 200" />
      {/* 龙头 */}
      <path fill={s.robe} d="M138 168 q34 -18 44 8 q-4 28 -38 24 q-14 -18 -6 -32 Z" />
      <circle cx="170" cy="184" r="6" fill="#ff3a2a" className="e-eye" />
      {/* 龙角 */}
      <path d="M150 158 q-6 -20 6 -30" stroke={s.accent} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M160 156 q-2 -22 12 -28" stroke={s.accent} strokeWidth="4" fill="none" strokeLinecap="round" />
      {/* 龙须 */}
      <path d="M176 192 q22 4 30 22" stroke={s.accent} strokeWidth="2.4" fill="none" />
      {/* 龙爪 */}
      <g fill={s.dark}>
        <path d="M70 252 l-10 18 l8 -2 l4 10 l6 -16 Z" />
        <path d="M120 250 l-6 20 l8 -2 l2 10 l6 -16 Z" />
      </g>
      {/* 鳞光 */}
      <circle cx="110" cy="205" r="5" fill={s.accent} opacity="0.8" />
      <circle cx="92" cy="222" r="4" fill={s.accent} opacity="0.6" />
    </g>
  );
}

/* —— 雪胡老祖：雪须老者 —— */
function ElderBody({ s }: { s: { robe: string; accent: string; dark: string } }) {
  return (
    <g className="e-body">
      {/* 长袍 */}
      <path fill={`url(#eBody)`} d="M68 150 Q100 138 132 150 L146 296 Q100 314 54 296 Z" />
      {/* 白发兜帽 */}
      <path fill={s.accent} d="M70 104 Q100 70 130 104 Q120 90 100 88 Q80 90 70 104 Z" opacity="0.92" />
      {/* 长须 */}
      <path fill={s.accent} d="M86 132 Q100 180 100 200 Q100 180 114 132 Q100 142 86 132 Z" opacity="0.85" />
      {/* 脸 */}
      <ellipse cx="100" cy="116" rx="17" ry="19" fill="#0d0a12" />
      <circle cx="93" cy="114" r="3.4" fill={s.dark} />
      <circle cx="107" cy="114" r="3.4" fill={s.dark} />
      {/* 雪杖 */}
      <path d="M138 150 L150 286" stroke="#cabf9a" strokeWidth="4" strokeLinecap="round" />
      <circle cx="150" cy="148" r="6" fill={s.accent} />
      {/* 雪点装饰 */}
      <g fill={s.accent} opacity="0.7">
        <circle cx="60" cy="200" r="2.4" /><circle cx="140" cy="220" r="2.4" />
        <circle cx="80" cy="260" r="2" /><circle cx="120" cy="270" r="2" />
      </g>
    </g>
  );
}
