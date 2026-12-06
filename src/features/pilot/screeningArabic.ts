import { screeningDebtExample } from '../entry/screeningExample.ts';
import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import type { ScreeningChoice } from './screeningTally.ts';

export const arabicBoroughNames = {
  bronx: 'برونكس', brooklyn: 'بروكلين', manhattan: 'مانهاتن', queens: 'كوينز', 'staten-island': 'ستاتن آيلاند',
} as const satisfies Record<AtlasBoroughId, string>;

const options = [
  { id: 'free', label: 'نتيجة الفحص مجانًا', detail: 'اطّلع مجانًا على ما إذا كان السهم يجتاز الفحص وفق المعايير الشرعية.' },
  { id: 'monthly', label: 'اشتراك شهري بقيمة ٥ دولارات', detail: 'تحصل على شرح لأسباب نتيجة الفحص وتنبيهات عند تغيّرها. السعر المقترح ٥ دولارات أمريكية شهريًا.' },
  { id: 'neither', label: 'لا أختار أيًا منهما', detail: 'لا أرغب في أيّ من هاتين الخدمتين.' },
] as const satisfies readonly { id: ScreeningChoice; label: string; detail: string }[];

const number = new Intl.NumberFormat('ar-EG');
const { debtMillions, assetsMillions, earlierPercent, latestPercent } = screeningDebtExample;

export const screeningArabic = {
  question: 'أي خيار تفضّل لفحص الأسهم؟',
  scenario: 'تخيّل أنك تريد معرفة ما إذا كان سهم ما يستوفي معاييرك الشرعية.',
  options,
  example: {
    summary: 'ماذا يتضمن كل خيار؟',
    context: 'يعرض الخياران سهم الشركة الخيالية نفسها.',
    free: { label: options[0].label, text: 'النتيجة بانتظار مراجعة بشرية.' },
    monthly: { label: options[1].label, text: `في نموذج التقرير، تبلغ نسبة الديون إلى الأصول ${number.format(latestPercent)}٪. وتبلغ ديون الشركة ${number.format(debtMillions)} مليون دولار، وإجمالي أصولها ${number.format(assetsMillions)} مليون دولار.` },
    alert: `مثال على التنبيه: ارتفعت نسبة الديون إلى الأصول من ${number.format(earlierPercent)}٪ في الربع السابق إلى ${number.format(latestPercent)}٪ في الربع الأحدث.`,
    limit: 'لا يزال على المراجع التحقق من نشاط الشركة ومن استيفائها بقية معايير الفحص.',
  },
  ui: {
    start: 'ابدأ المقابلة بالعربية',
    interviewTitle: 'مقابلة حول فحص الأسهم',
    instructions: 'اضغط على خيارك أو قله بصوتك، ثم أكّد إجابتك لتُحسب على هذا الجهاز. المشاركة طوعية ولا تتضمن أي عملية شراء.',
    optionsLabel: 'خيارات فحص الأسهم', languageLabel: 'لغة المقابلة',
    count: 'تأكيد الإجابة وإضافتها إلى الحصيلة', skip: 'تخطَّ السؤال دون إجابة',
    counted: 'تم احتساب إجابتك', skipped: 'تم تخطّي المقابلة', handback: 'أعِد الجهاز',
    thanks: 'شكرًا لك. أعِد الجهاز إلى الشخص الذي يجري المقابلة.',
    returnToTally: 'العودة إلى حصيلة الإجابات', nextInterview: 'المقابلة التالية',
    speakChoice: 'قل خيارك بصوتك', voiceHint: 'اضغط على أحد الخيارات أو قل «مجاني» أو «خمسة دولارات» أو «لا هذا ولا ذاك».',
    voicePending: 'أكّد ما قلته أو اضغط على أحد الخيارات قبل احتساب الإجابة.',
    voiceChecking: 'جارٍ التحقق من توفر التعرّف على الكلام بالعربية على هذا الجهاز.',
    voiceListening: 'الميكروفون يستمع الآن…', voiceFinish: 'انتهيت من الكلام', voiceReview: 'راجع ما التقطه الميكروفون',
    voiceUse: 'اختر هذه الإجابة', voiceRetry: 'حاول مرة أخرى', voiceCancel: 'إلغاء',
    keyboardChoice: 'استخدم ميكروفون لوحة المفاتيح', keyboardReview: 'راجع الإجابة التي أمليتها',
    keyboardHelp: 'إذا كان جهازك يدعم الإملاء بالعربية، فاضغط على ميكروفون لوحة المفاتيح وقل خيارك. يمكنك تصحيح النص قبل اختياره. تتحكم إعدادات جهازك أو لوحة المفاتيح في كيفية معالجة الصوت.',
    facilitatorFallback: 'يمكنك الضغط على أحد الخيارات أو الإشارة إليه أو إخبار الشخص الذي يجري المقابلة بخيارك.',
  },
  card: {
    title: 'مقابلة حول فحص الأسهم · Flow',
    description: 'سؤال اختياري حول فحص الأسهم وفق المعايير الشرعية في مدينة نيويورك، مع جدول لتسجيل عدد الإجابات.',
    context: 'مدينة نيويورك · مقابلة حول فحص الأسهم',
    location: 'مكان إجراء المقابلة', locationScope: 'احسب فقط المقابلات التي أُجريت في هذا الحي الإداري. ويمكن أن يقيم المشاركون في أي مكان.',
    instructions: 'يمكنك الإشارة إلى خيارك أو الإجابة بصوتك أو تخطّي السؤال. المشاركة طوعية ولا تتضمن أي عملية شراء.',
    tallyHeading: 'حصيلة الإجابات لمن يجري المقابلة',
    tallyInstructions: 'اطوِ البطاقة لإخفاء هذا الجزء عند عرض الخيارات. ادعُ ما يصل إلى ١٠ متطوعين إجمالًا. إذا قرأت الخيارات بصوت عالٍ، فبدّل ترتيب عرض الخدمتين من مقابلة إلى أخرى. ضع علامة في دائرة واحدة في صف الخيار الذي اختاره المشارك. إذا تخطّى السؤال، فاترك الدوائر كما هي.',
    tallyLabel: 'حصيلة الإجابات دون أسماء', blankTally: 'دوائر فارغة لتسجيل الإجابات',
    scope: 'تبيّن الحصيلة ما قال المشاركون إنهم يفضّلونه. ويلزم اختبار منفصل لمعرفة عدد من سيدفعون فعلًا مقابل الخدمة.',
    offline: 'احفظ البطاقة لفتحها دون اتصال بالإنترنت. ويمكنك طباعتها من المتصفح لتسجيل الإجابات على الورق.',
    priceSource: 'السعر المقترح للاختبار هو ٥ دولارات شهريًا. يستند الخيار المجاني إلى',
    sourceTitle: 'وصف Zoya المنشور لخدماتها المجانية وخدمات Pro',
    openLabel: 'افتح بطاقة المقابلة بالعربية', saveLabel: 'احفظ البطاقة العربية',
  },
} as const;
