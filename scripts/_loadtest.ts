import { readFileSync } from 'node:fs';
import {
  applyCardsCsv,
  applyRelicsCsv,
  currentCards,
  currentRelics,
} from '../src/data/configLoader';

const c = readFileSync('public/data/cards.csv', 'utf-8');
const r = readFileSync('public/data/relics.csv', 'utf-8');

console.log('before cards:', currentCards().length, 'relics:', currentRelics().length);
try {
  applyCardsCsv(c);
  console.log('after cards apply:', currentCards().length);
} catch (e) {
  console.error('CARDS APPLY ERROR:', (e as Error).message);
  console.error((e as Error).stack);
}
try {
  applyRelicsCsv(r);
  console.log('after relics apply:', currentRelics().length);
} catch (e) {
  console.error('RELICS APPLY ERROR:', (e as Error).message);
  console.error((e as Error).stack);
}
