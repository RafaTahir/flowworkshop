import { screeningBengali } from './screeningBengali.ts';
import type { ScreeningChoice } from './screeningTally.ts';

const aliases: Record<ScreeningChoice, readonly string[]> = {
  free: ['বিনামূল্যে', 'বিনামূল্যের', 'বিনা খরচে', 'ফ্রি'],
  monthly: ['পাঁচ ডলার', '৫ ডলার', '5 ডলার', 'মাসে পাঁচ ডলার', 'মাসে ৫ ডলার', 'মাসে 5 ডলার'],
  neither: ['কোনোটাই না', 'কোনোটিই না', 'কোনোটাই নয়', 'কোনোটিই নয়', 'কোনোটাও না'],
};

function normalize(text: string) {
  return text.normalize('NFC').trim().replace(/[।.!?]+$/u, '').trim().replace(/\s+/gu, ' ');
}

export function spokenBengaliChoice(text: string): ScreeningChoice | null {
  const words = normalize(text);
  for (const { id, label } of screeningBengali.options) {
    if ([label, ...aliases[id]].some(phrase => normalize(phrase) === words)) return id;
  }
  return null;
}
