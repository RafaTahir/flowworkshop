import { screeningArabic } from './screeningArabic.ts';
import type { ScreeningChoice } from './screeningTally.ts';

const aliases: Record<ScreeningChoice, readonly string[]> = {
  free: ['مجاني', 'مجانيًا', 'بالمجان', 'مجانًا', 'الخيار المجاني', 'الفحص المجاني', 'النتيجة المجانية'],
  monthly: ['خمسة دولارات', 'خمس دولارات', '٥ دولارات', '٥ دولار', 'خمسة دولارات شهريًا', '٥ دولارات شهريًا', 'الاشتراك الشهري'],
  neither: ['لا هذا ولا ذاك', 'لا هذا ولا ذلك', 'ولا واحد منهما', 'لا أريد أيًا منهما', 'لا أرغب في أي منهما', 'لا شيء منهما'],
};

function normalize(text: string) {
  return text.normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/gu, '')
    .replace(/[أإآٱ]/gu, 'ا')
    .replace(/[٠-٩]/gu, digit => String(digit.charCodeAt(0) - '٠'.charCodeAt(0)))
    .replace(/[۰-۹]/gu, digit => String(digit.charCodeAt(0) - '۰'.charCodeAt(0)))
    .trim().replace(/[.،!?؟؛]+$/u, '').trim().replace(/\s+/gu, ' ');
}

export function spokenArabicChoice(text: string): ScreeningChoice | null {
  const words = normalize(text);
  for (const { id, label } of screeningArabic.options) {
    if ([label, ...aliases[id]].some(phrase => normalize(phrase) === words)) return id;
  }
  return null;
}
