// 章节战斗选择规则。数据与随机选择独立于 Zustand store。
export const MAX_CHAPTER = 7;
export const HIDDEN_CHAPTER = 8;
export const HIDDEN_TRIGGER_RATE = 0.5;

const CHAPTER_BOSSES: Record<number, string[]> = {
  1: ['tian_he', 'gu_yue_yidai'],
  2: ['bai_ning_bing', 'tie_ruo_nan'],
  3: ['ying_wu_xie', 'jian_tian_ta_zhu'],
  4: ['ju_yang_yizhi', 'mo_yao_yizhi'],
  5: ['xue_hu_laozu', 'yuan_lian_yizhi'],
  6: ['long_gong'],
  7: ['xing_xiu_xianzun', 'ju_yang_xianzun', 'yue_tu_xianzun'],
};

function normalPoolFor(chapter: number): string[] {
  if (chapter <= 2) return ['gu_chong', 'yi_ren'];
  if (chapter <= 4) return ['xiong_yao', 'mo_xiu', 'gu_chong'];
  return ['xian_jiang', 'kuang_xiu', 'mo_xiu'];
}

function elitePoolFor(chapter: number): string[] {
  if (chapter <= 2) return ['huang_shou', 'huang_zhi'];
  if (chapter <= 4) return ['huang_shou_jin', 'huang_zhi_jin'];
  return ['xian_yi', 'huang_shou_jin'];
}

export function randomEnemyFor(chapter: number, isElite: boolean, isBoss: boolean): string {
  if (isBoss) {
    if (chapter >= HIDDEN_CHAPTER) return 'hun_dun_mu';
    const list = CHAPTER_BOSSES[chapter] || ['tian_he'];
    return list[Math.floor(Math.random() * list.length)];
  }
  const pool = isElite ? elitePoolFor(chapter) : normalPoolFor(chapter);
  return pool[Math.floor(Math.random() * pool.length)];
}
