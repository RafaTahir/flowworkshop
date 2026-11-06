/** Read-only source notes, not saved user assessments or eligibility results. */
export interface LaunchPolicyNote {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly points: readonly string[];
  readonly caution: string;
  readonly sourceIds: readonly string[];
}
export const SINGAPORE_WORK_POLICY_NOTES: readonly LaunchPolicyNote[] = [
  {
    id: 'sg-ep-salary-basis',
    title: 'Compare the same kind of salary',
    summary: 'Singapore EP uses fixed monthly salary. Malaysia EP uses basic salary only.',
    points: [
      'MOM includes basic monthly salary and fixed monthly allowances. Variable allowances, bonuses, commissions, dividends, benefits in kind and employer pension/provident contributions are excluded from this measure.',
      'Malaysia’s ESD FAQ instead uses basic salary, excluding allowances and other payments. Do not treat the two thresholds as equivalent compensation or a destination cost ranking.',
      'Singapore’s Stage 1 requirement varies by candidate age and the employer’s financial-services classification. Use the exact MOM table; the youngest-candidate floor is not universal.',
    ],
    caution: 'A work-pass salary threshold is not a hiring quote, total employer cost or evidence that a founder can obtain a pass. No salary or currency conversion is calculated here.',
    sourceIds: ['momFixedSalary','momEmploymentPass','momFinancialSector','malaysiaEpSalaryDefinition'],
  },
  {
    id: 'sg-ep-policy-dates',
    title: 'Three checks, different date triggers',
    summary: 'A renewal’s submission date and its existing pass’s expiry date are not interchangeable.',
    points: [
      'Stage 1 qualifying salary: the announced higher age/sector table starts for new applications from 1 January 2027, and renewals of passes expiring from 1 January 2028.',
      'COMPASS C1 salary benchmarks: the August 2026 release applies to new applications from 1 January 2027, and renewals of EPs expiring from 1 July 2027. C1 is a separate points criterion, not the Stage 1 minimum.',
      'COMPASS C2 qualification lists released in November 2026 use new and renewal applications from 1 January 2027. Do not apply the Stage 1 expiry-date trigger to these lists. Individual qualifications have not been assessed here.',
    ],
    caution: 'These are announced source schedules read on 6 November 2026, not a promise that requirements will remain unchanged. Check the actual application or expiry date and the current official rules before committing.',
    sourceIds: ['momEmploymentPass','momEp2026Announcement','momEp2026Factsheet','momCompassC1','momCompassC2Institutions','momCompassC2Qualifications'],
  },
  {
    id: 'sg-ep-separate-checks',
    title: 'Keep salary, COMPASS and hiring checks separate',
    summary: 'A small-company advertising exemption does not establish a COMPASS exemption.',
    points: [
      'Meeting Stage 1 cannot be replaced with COMPASS points. COMPASS ordinarily requires 40 points, subject to MOM’s stated exemptions. Ownership or incorporation does not establish work permission.',
      'For a new EP application, FCF ordinarily requires a MyCareersFuture advertisement open for at least 14 consecutive days and fair consideration before applying. Stated advertisement exemptions do not remove fair-hiring obligations.',
      'Fewer than 10 employees is one advertising exemption. Separately, firms with fewer than 25 PMET employees receive default points for COMPASS C3 and C4; that is not exemption from COMPASS. The headcounts measure different populations.',
    ],
    caution: 'The founder, actual role, employer, salary, qualifications and exception criteria remain unassessed. Record what needs verification; do not mark work eligibility confirmed from this source note.',
    sourceIds: ['momEmploymentPass','momFairConsideration'],
  },
];
