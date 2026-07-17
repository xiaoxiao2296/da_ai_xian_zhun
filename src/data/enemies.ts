import type { EnemyDef } from '../game/types';

// ===== 敌人配置（蛊兽/异人/荒兽/蛊尊）=====
// 意图按回合循环或随机；数值随机用 maxHp 区间

export const ENEMY_DEFS: Record<string, EnemyDef> = {
  // —— 普通蛊兽（第 1~2 章）——
  gu_chong: {
    name: '噬灵蛊虫', maxHp: [22, 28],
    intents: [
      { type: 'attack', value: 7, desc: '撕咬：造成 7 点伤' },
      { type: 'attack', value: 11, desc: '群涌：造成 11 点伤' },
      { type: 'defend', value: 5, desc: '甲壳：获得 5 真气' },
    ],
  },
  yi_ren: {
    name: '低阶异人', maxHp: [26, 32],
    intents: [
      { type: 'attack', value: 10, desc: '挥击：造成 10 点伤' },
      { type: 'attackDown', value: 2, desc: '诅咒：使你攻击 -2' },
      { type: 'defend', value: 6, desc: '守势：获得 6 真气' },
    ],
  },

  // —— 普通蛊兽（第 3~4 章）：更凶的异人/蛊兽 ——
  xiong_yao: {
    name: '凶蛊·血线蜈', maxHp: [34, 42],
    intents: [
      { type: 'attack', value: 13, desc: '毒钳：造成 13 点伤' },
      { type: 'poison', value: 3, desc: '蛊毒：使你中毒 3' },
      { type: 'defend', value: 8, desc: '硬甲：获得 8 真气' },
    ],
  },
  mo_xiu: {
    name: '魔道蛊师', maxHp: [38, 46],
    intents: [
      { type: 'attack', value: 15, desc: '血刃：造成 15 点伤' },
      { type: 'charge', value: 22, desc: '蓄势：下回合造成 22 点伤' },
      { type: 'attackDown', value: 3, desc: '乱神：使你攻击 -3' },
    ],
  },

  // —— 普通蛊兽（第 5~7 章）：蛊仙战将 ——
  xian_jiang: {
    name: '天庭战将', maxHp: [46, 56],
    intents: [
      { type: 'attack', value: 18, desc: '仙戟：造成 18 点伤' },
      { type: 'defend', value: 12, desc: '守元：获得 12 真气' },
      { type: 'charge', value: 28, desc: '天威：蓄力造成 28 点伤' },
    ],
  },
  kuang_xiu: {
    name: '疯魔窟修士', maxHp: [50, 60],
    intents: [
      { type: 'attack', value: 20, desc: '魔煞：造成 20 点伤' },
      { type: 'poison', value: 5, desc: '蚀魂：使你中毒 5' },
      { type: 'attack', value: 14, desc: '连斩：造成 14 点伤' },
    ],
  },

  // —— 精英：荒兽（第 1~2 章）——
  huang_shou: {
    name: '荒兽·赤睛虎', maxHp: [60, 72], isElite: true,
    intents: [
      { type: 'attack', value: 15, desc: '猛扑：造成 15 点伤' },
      { type: 'charge', value: 22, desc: '蓄力：下回合造成 22 点伤' },
      { type: 'attack', value: 11, desc: '抓挠：造成 11 点伤' },
      { type: 'defend', value: 12, desc: '兽威：获得 12 真气' },
    ],
  },
  huang_zhi: {
    name: '荒植·噬魂藤', maxHp: [66, 78], isElite: true,
    intents: [
      { type: 'attack', value: 8, desc: '鞭笞：造成 8 点伤' },
      { type: 'poison', value: 4, desc: '缠缚：使你中毒 4' },
      { type: 'attack', value: 17, desc: '绞杀：造成 17 点伤' },
      { type: 'defend', value: 10, desc: '根系：获得 10 真气' },
    ],
  },

  // —— 精英：荒兽（第 3~4 章）——
  huang_shou_jin: {
    name: '荒兽·金瞳狮', maxHp: [88, 102], isElite: true,
    intents: [
      { type: 'attack', value: 20, desc: '狮吼：造成 20 点伤' },
      { type: 'charge', value: 30, desc: '蓄势：下回合造成 30 点伤' },
      { type: 'defend', value: 16, desc: '狮威：获得 16 真气' },
      { type: 'attack', value: 14, desc: '撕咬：造成 14 点伤' },
    ],
  },
  huang_zhi_jin: {
    name: '荒植·千丝柳', maxHp: [96, 110], isElite: true,
    intents: [
      { type: 'attack', value: 13, desc: '柳鞭：造成 13 点伤' },
      { type: 'poison', value: 6, desc: '缠魂：使你中毒 6' },
      { type: 'charge', value: 34, desc: '绞杀：蓄力造成 34 点伤' },
      { type: 'defend', value: 14, desc: '根盾：获得 14 真气' },
    ],
  },

  // —— 精英：蛊仙（第 5~7 章）——
  xian_yi: {
    name: '异人王者', maxHp: [120, 138], isElite: true,
    intents: [
      { type: 'attack', value: 24, desc: '王罡：造成 24 点伤' },
      { type: 'poison', value: 7, desc: '蚀骨：使你中毒 7' },
      { type: 'charge', value: 40, desc: '王者一击：蓄力造成 40 点伤' },
      { type: 'defend', value: 20, desc: '王体：获得 20 真气' },
    ],
  },

  // ===== 章节 BOSS（按设计文档 7 章对应小说人物）=====
  // —— 第一章·青茅山 ——
  tian_he: {
    name: '天鹤上人', maxHp: [150, 150], isBoss: true,
    intents: [
      { type: 'attack', value: 18, desc: '鹤唳：造成 18 点伤' },
      { type: 'defend', value: 14, desc: '御风：获得 14 真气' },
      { type: 'charge', value: 28, desc: '鹤影千击：蓄力造成 28 点伤' },
      { type: 'attackDown', value: 4, desc: '定身：使你攻击 -4' },
    ],
  },
  gu_yue_yidai: {
    name: '古月一代', maxHp: [165, 165], isBoss: true,
    intents: [
      { type: 'attack', value: 16, desc: '月华斩：造成 16 点伤' },
      { type: 'attack', value: 22, desc: '古月连环：造成 22 点伤' },
      { type: 'defend', value: 18, desc: '山寨护壁：获得 18 真气' },
      { type: 'poison', value: 5, desc: '蛊毒侵体：使你中毒 5' },
    ],
  },

  // —— 第二章·三王山 ——
  bai_ning_bing: {
    name: '白凝冰', maxHp: [200, 200], isBoss: true,
    intents: [
      { type: 'attack', value: 20, desc: '冰封：造成 20 点伤' },
      { type: 'charge', value: 34, desc: '极寒蓄势：蓄力造成 34 点伤' },
      { type: 'defend', value: 20, desc: '冰甲：获得 20 真气' },
      { type: 'poison', value: 6, desc: '冻髓：使你中毒 6' },
    ],
  },
  tie_ruo_nan: {
    name: '铁若男', maxHp: [215, 215], isBoss: true,
    intents: [
      { type: 'attack', value: 24, desc: '铁臂横扫：造成 24 点伤' },
      { type: 'attack', value: 16, desc: '刚拳：造成 16 点伤' },
      { type: 'charge', value: 38, desc: '铁血怒涛：蓄力造成 38 点伤' },
      { type: 'defend', value: 22, desc: '铁壁：获得 22 真气' },
    ],
  },

  // —— 第三章·义天山 ——
  ying_wu_xie: {
    name: '影无邪', maxHp: [255, 255], isBoss: true,
    intents: [
      { type: 'attack', value: 26, desc: '影袭：造成 26 点伤' },
      { type: 'charge', value: 42, desc: '无邪魔影：蓄力造成 42 点伤' },
      { type: 'poison', value: 7, desc: '蚀影：使你中毒 7' },
      { type: 'defend', value: 24, desc: '影遁：获得 24 真气' },
    ],
  },
  jian_tian_ta_zhu: {
    name: '监天塔主', maxHp: [270, 270], isBoss: true,
    intents: [
      { type: 'attack', value: 28, desc: '天罚：造成 28 点伤' },
      { type: 'attackDown', value: 8, desc: '监察：使你攻击 -8' },
      { type: 'charge', value: 46, desc: '塔镇乾坤：蓄力造成 46 点伤' },
      { type: 'defend', value: 26, desc: '镇塔：获得 26 真气' },
    ],
  },

  // —— 第四章·王庭福地 ——
  ju_yang_yizhi: {
    name: '巨阳仙尊·意志', maxHp: [320, 320], isBoss: true,
    intents: [
      { type: 'attack', value: 30, desc: '烈日：造成 30 点伤' },
      { type: 'charge', value: 50, desc: '阳煌霸体：蓄力造成 50 点伤' },
      { type: 'poison', value: 9, desc: '血祭：使你中毒 9' },
      { type: 'defend', value: 30, desc: '真阳：获得 30 真气' },
    ],
  },
  mo_yao_yizhi: {
    name: '墨瑶·意志', maxHp: [335, 335], isBoss: true,
    intents: [
      { type: 'attack', value: 32, desc: '墨染山河：造成 32 点伤' },
      { type: 'attack', value: 24, desc: '瑶光：造成 24 点伤' },
      { type: 'charge', value: 52, desc: '情丝缠绕：蓄力造成 52 点伤' },
      { type: 'defend', value: 32, desc: '墨甲：获得 32 真气' },
    ],
  },

  // —— 第五章·逆流河 ——
  xue_hu_laozu: {
    name: '雪胡老祖', maxHp: [390, 390], isBoss: true,
    intents: [
      { type: 'attack', value: 34, desc: '雪暴：造成 34 点伤' },
      { type: 'charge', value: 56, desc: '胡须绞杀：蓄力造成 56 点伤' },
      { type: 'poison', value: 10, desc: '冰封蚀骨：使你中毒 10' },
      { type: 'defend', value: 36, desc: '雪甲：获得 36 真气' },
    ],
  },
  yuan_lian_yizhi: {
    name: '元莲仙尊·意志', maxHp: [410, 410], isBoss: true,
    intents: [
      { type: 'attack', value: 36, desc: '莲华绽放：造成 36 点伤' },
      { type: 'attack', value: 26, desc: '生机汲取：造成 26 点伤并回血' },
      { type: 'charge', value: 58, desc: '画道乾坤：蓄力造成 58 点伤' },
      { type: 'defend', value: 40, desc: '莲台：获得 40 真气' },
    ],
  },

  // —— 第六章·天庭 ——
  long_gong: {
    name: '龙公', maxHp: [480, 480], isBoss: true,
    intents: [
      { type: 'attack', value: 40, desc: '龙威：造成 40 点伤' },
      { type: 'charge', value: 66, desc: '苍龙噬日：蓄力造成 66 点伤' },
      { type: 'attackDown', value: 12, desc: '镇压：使你攻击 -12' },
      { type: 'defend', value: 44, desc: '龙鳞：获得 44 真气' },
      { type: 'attack', value: 30, desc: '龙爪连击：造成 30 点伤' },
    ],
  },

  // —— 第七章·疯魔窟（最终三尊）——
  xing_xiu_xianzun: {
    name: '星宿仙尊', maxHp: [560, 560], isBoss: true,
    intents: [
      { type: 'attack', value: 44, desc: '星河倒灌：造成 44 点伤' },
      { type: 'charge', value: 72, desc: '星宿大阵：蓄力造成 72 点伤' },
      { type: 'poison', value: 13, desc: '星蚀：使你中毒 13' },
      { type: 'defend', value: 50, desc: '星辉：获得 50 真气' },
    ],
  },
  ju_yang_xianzun: {
    name: '巨阳仙尊', maxHp: [600, 600], isBoss: true,
    intents: [
      { type: 'attack', value: 48, desc: '烈日焚天：造成 48 点伤' },
      { type: 'charge', value: 78, desc: '阳煌灭世：蓄力造成 78 点伤' },
      { type: 'poison', value: 14, desc: '血祭苍生：使你中毒 14' },
      { type: 'defend', value: 54, desc: '真阳护体：获得 54 真气' },
    ],
  },
  yue_tu_xianzun: {
    name: '乐土仙尊', maxHp: [640, 640], isBoss: true,
    intents: [
      { type: 'attack', value: 50, desc: '天道之音：造成 50 点伤' },
      { type: 'attack', value: 34, desc: '仁慈镇压：造成 34 点伤' },
      { type: 'charge', value: 82, desc: '乐土降临：蓄力造成 82 点伤' },
      { type: 'defend', value: 58, desc: '天音护壁：获得 58 真气' },
    ],
  },

  // —— 隐藏秘境·最终试炼 BOSS（第 7 章通关后开启）——
  hun_dun_mu: {
    name: '混沌蛊母·无极', maxHp: [820, 820], isBoss: true,
    intents: [
      { type: 'charge', value: 90, desc: '混沌吞噬：蓄力造成 90 点伤' },
      { type: 'attack', value: 46, desc: '无极之爪：造成 46 点伤' },
      { type: 'poison', value: 16, desc: '归墟蚀：使你中毒 16' },
      { type: 'defend', value: 64, desc: '混沌之壳：获得 64 真气' },
      { type: 'attack', value: 38, desc: '万物寂灭：造成 38 点伤' },
    ],
  },
};
