import type { NYCSource } from './sources.ts';

export const moneySmartSource = {
  id: 'college-of-staten-island-money-smart',
  title: 'College of Staten Island · Money Smart Financial Literacy',
  publisher: 'College of Staten Island, CUNY',
  url: 'https://www.csi.cuny.edu/admissions/paying-college/financial-aid/financial-literacy',
  use: 'Reference',
  scope: 'The college describes its general financial education program for students and lists its fall 2025 and spring 2026 course terms.',
} as const satisfies NYCSource;

export const statenIslandFinancialEducation = {
  title: 'General financial education at the College of Staten Island',
  period: 'Staten Island · Fall 2025 and spring 2026 courses listed',
  finding: 'The college describes a Money Smart program with Chase for students covering budgeting, building credit and saving, plus one-on-one financial coaching. Check the college page for eligibility and future offerings.',
  question: 'What help, if any, would you want before comparing free stock screening with a paid explanation?',
  sources: [moneySmartSource],
};
