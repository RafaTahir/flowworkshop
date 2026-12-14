import { otherMarketEvidence } from './otherMarkets.ts';
import { pacificEuropeEvidence } from './pacificEurope.ts';
import type { MarketFinding } from './types.ts';

const checked = 'Checked December 15, 2026';

export const pacificPilotRules = {
  singapore: {
    title: 'Check who leads each nature walk',
    detail: 'If a paid guide leads tourists through a nature site they do not own or operate and explains it along the way, check their tourist guide licence. Ask the operator to verify it before the hotel refers guests.',
    scope: 'Singapore · In-person nature walks for visiting tourists',
    period: checked,
    sources: [
      { title: 'Singapore Tourism Board · Tourist guide licence', url: 'https://www.stb.gov.sg/licensing-support/licenses/tourist-guide-licence/' },
      { title: 'Singapore Tourism Board · Guide checklist for booking platforms', url: 'https://www.stb.gov.sg/content/dam/stb/documents/industries/travel-agent/STB%20Guidelines%20for%20Platform%20Operators%20on%20Requirement%20for%20a%20TG%20or%20TA%20Licence.pdf#page=3' },
    ],
  },
  'kuala-lumpur': {
    title: 'Verify the guide’s licence for both time slots',
    detail: 'Malaysia’s licensing rule covers paid tour guiding, even for local visitors. Ask the skyline walk operator to check each guide’s licence for the weekend dates. A pending renewal alone does not authorise guiding.',
    scope: 'Malaysia · Paid sightseeing walks in Kuala Lumpur',
    period: checked,
    sources: [
      { title: 'Malaysia · Tourism Industry Act 1992, sections 2 and 21', url: 'https://www.motac.gov.my/en/download/send/145-unit-perundangan/789-act-482-muktamad-tourism-industry-act-1992-en#page=22' },
      { title: 'Ministry of Tourism, Arts and Culture · Guide licence renewals', url: 'https://www.motac.gov.my/en/frequently-asked-questions-faqs/' },
    ],
  },
  bangkok: {
    title: 'Check the riverside venue’s food permit',
    detail: 'Before selling either tasting, ask the venue operator for its district paperwork. Covered food premises up to 200 m² need a notification certificate. Larger premises need a licence.',
    scope: 'Bangkok · Onshore food premises outside markets',
    period: checked,
    sources: pacificEuropeEvidence.bangkok.regulations[1].sources,
  },
  manila: {
    title: 'Confirm clearance for the Intramuros walk',
    detail: 'Confirm the tour operator’s current accreditation with the Department of Tourism. Before selling the walk after Casa Manila, check the Intramuros guide directory and ask which local commercial permits apply.',
    scope: 'Manila · Paid walking tours within Intramuros',
    period: checked,
    sources: pacificEuropeEvidence.manila.regulations[0].sources,
  },
  jakarta: {
    title: 'Check hotel tax in both weekend quotes',
    detail: 'Jakarta sets a 10% local tax (PBJT) on taxable hotel services. Ask the hotel to show what each rate includes and how it treats breakfast. Match the final guest price before comparing bookings.',
    scope: 'DKI Jakarta · Hotel services in Central Jakarta',
    period: checked,
    sources: [
      { title: 'Jakarta Revenue Agency · Hotel services tax under Regulation 1 of 2024', url: 'https://bapenda.jakarta.go.id/berita/semua-yang-perlu-anda-ketahui-tentang-pbjt-jasa-perhotelan' },
    ],
  },
  'ho-chi-minh-city': {
    title: 'Get a separate quote for 15 guests',
    detail: 'Liberty Central Saigon Centre applies its published four-hour meeting and lunch rate to groups of at least 30. Get a venue’s written all-in price for 15 guests on both dates before accepting deposits.',
    scope: 'Ho Chi Minh City · Liberty Central Saigon Centre package terms',
    period: checked,
    sources: [
      { title: 'Liberty Central Saigon Centre · Meeting package minimum', url: 'https://www.libertycentralsaigoncentre.com/en/meetings-and-events/' },
    ],
  },
  sydney: {
    title: 'Show one total for each family stay',
    detail: 'For the same room and child ages, display each offer’s full price for four. Include taxes and all known unavoidable fees. If the booking page preselects breakfast, include its cost in the displayed total.',
    scope: 'Australia · Consumer prices for family hotel bookings in Sydney',
    period: checked,
    sources: [
      { title: 'Australian Competition and Consumer Commission · Price displays', url: 'https://www.accc.gov.au/consumers/pricing/price-displays' },
    ],
  },
  auckland: {
    title: 'Check food registration at both pickup points',
    detail: 'Use MPI’s My Food Rules to identify the food plan. Food shops using a template plan in one council area register locally. Check with Auckland Council that both Queen Street pickups are covered and ask about verification.',
    scope: 'Auckland · Local food businesses using a template food control plan',
    period: checked,
    sources: otherMarketEvidence.auckland.regulations[0].sources,
  },
} satisfies Record<string, MarketFinding>;
