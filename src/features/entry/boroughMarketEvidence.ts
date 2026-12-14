import { baruchScreeningPractice } from '../nyc/baruchScreeningPractice.ts';
import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { habibiTechSummit } from '../nyc/habibiTechSummit.ts';
import { getNYCAtlasBrief, NYC_SOURCES } from '../nyc/index.ts';
import { queensMuseumWorkshop } from '../nyc/queensMuseumWorkshop.ts';
import { statenIslandAdviserFiling, statenIslandInvestHalal } from '../nyc/statenIslandInvestHalal.ts';

type Observation = {
  period: string;
  finding: string;
  check: string;
  source: { title: string; url: string };
  filing?: { title: string; url: string };
};

const observations: Record<AtlasBoroughId, Observation> = {
  bronx: {
    period: 'May 17, 2026',
    finding: 'Muslim Community Network ran a Bronx workshop on saving, debt and riba. It did not measure interest in stock screening.',
    check: 'Can volunteers tell the $5 fee from the money they would invest?',
    source: { title: 'Muslim Community Network · Bronx workshop', url: NYC_SOURCES.mcn.url },
  },
  brooklyn: {
    period: habibiTechSummit.date,
    finding: 'Brooklyn’s Habibi Tech Summit covered interest-free home finance and halal real estate. Interest in a stock app remains open.',
    check: 'Can volunteers tell what a stock screen covers and where it stops?',
    source: habibiTechSummit.source,
  },
  manhattan: {
    period: 'Reviewed December 2026',
    finding: 'Baruch students apply Shariah screens to companies and track a simulated portfolio. This is a teaching example.',
    check: 'Which part of a sample stock report would volunteers use to verify the result?',
    source: { title: 'Baruch College · Student screening process', url: baruchScreeningPractice.sources[0].url },
  },
  queens: {
    period: queensMuseumWorkshop.date,
    finding: 'A Queens Museum workshop discussed investing from an Islamic perspective. The organizer reported no subscription figures.',
    check: 'Can volunteers explain what a status alert adds to a free stock check?',
    source: queensMuseumWorkshop.source,
  },
  'staten-island': {
    period: 'October 2019 · March 2026',
    finding: 'Hajdari Group advertised InvestHalal in 2019. A 2026 filing lists its Staten Island office. The filing gives no InvestHalal customer count or confirmation of current service.',
    check: 'When would volunteers want a person to review a stock screen with them?',
    source: { title: 'Hajdari Group · Branch announcement', url: statenIslandInvestHalal.sources[0].url },
    filing: statenIslandAdviserFiling,
  },
};

export const cellularSource = { title: 'U.S. Census Bureau · 2025 ACS B28002', url: NYC_SOURCES.acsBroadband.url };

export const boroughMarketEvidence = getNYCAtlasBrief().activity.map(({ borough, households }) => ({
  id: borough.id,
  name: borough.name,
  ...observations[borough.id],
  share: Number(households.cellularOnlyPercent.estimate.toFixed(1)),
  margin: Number(households.cellularOnlyPercent.marginOfError.toFixed(1)),
}));
