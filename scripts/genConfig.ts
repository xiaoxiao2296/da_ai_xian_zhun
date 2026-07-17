// 一次性脚本：把内置默认配置导出为 public/data/*.csv（可被 Excel 编辑）
// 运行：npx tsx scripts/genConfig.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cardsToCsv, relicsToCsv, currentCards, currentRelics } from '../src/data/configLoader';

const outDir = join(process.cwd(), 'public', 'data');
mkdirSync(outDir, { recursive: true });

writeFileSync(join(outDir, 'cards.csv'), cardsToCsv(currentCards()), 'utf-8');
writeFileSync(join(outDir, 'relics.csv'), relicsToCsv(currentRelics()), 'utf-8');

console.log('已生成：');
console.log('  public/data/cards.csv  (' + currentCards().length + ' 张蛊虫)');
console.log('  public/data/relics.csv (' + currentRelics().length + ' 件至宝)');
