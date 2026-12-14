import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { annualCostsPath, buildInvestingKit, kitIndexPath } from '../src/features/entry/investingKit.ts';
import { GLOBE_CITIES } from '../src/data/globeCities.ts';
import { buildActionPlan, formatActionPlan } from '../src/features/entry/actionPlan.ts';
import { buildBoroughInvestingPlan } from '../src/features/entry/boroughInvestingPlan.ts';
import { boroughInvestingDownloadPath, boroughInvestingFilename, boroughInvestingPlanPath, boroughInvestingPlansFragment, boroughInvestingPlansPath } from '../src/features/entry/boroughInvestingRoute.ts';
import { boroughPlanPreviews } from '../src/features/entry/boroughPlanPreviews.ts';
import { boroughMarketEvidence, cellularSource } from '../src/features/entry/boroughMarketEvidence.ts';
import { bankAccessNotes, bankAccessReport, bankAccessSummary, bankingExperience } from '../src/features/nyc/bankAccess.ts';
import { annualBalances, defaultAnnualBalance, investingGuideSections } from '../src/features/entry/investingFilters.ts';
import { investingCostVisuals, investingDocument } from '../src/features/entry/investingCostReport.ts';
import { investingGuideFile } from '../src/features/entry/investingFiles.ts';
import { dividendAreas, dividendCity, dividendFile, dividendNotes, dividendShare, dividendSources, dividendSummary } from '../src/features/nyc/dividendReturns.ts';
import { explanationTallyFile, forumBenchmarks, investingKitFile, marketBriefFile, marketEvidenceFile, monthlyScreeningFiles, ownershipBenchmark, payingCustomers, preferencesFile, subscriptionEconomics, subscriptionLines, subscriptionRevenue, subscriptionUsd } from '../src/features/entry/investingBenchmarks.ts';
import { halalInvestingInterest, preferenceSources, preferenceStudy, productPreferences, topicShares } from '../src/features/nyc/halalInvestingInterest.ts';
import { cashSettings, formatCashSettings } from '../src/features/entry/cashSettings.ts';
import { dividendPurification } from '../src/features/entry/dividendPurification.ts';
import { defaultShares, exampleShares, paymentFiles } from '../src/features/entry/historicalPayments.ts';
import { fundHoldings } from '../src/features/entry/fundHoldings.ts';
import { assetComparison, assetReading, fundCheckFile, nycIndexProfile, nycIndexReading, planAssetInfo, planAssetSources } from '../src/features/nyc/planAssets.ts';
import { allIndustriesOption, nycStarterChecklist } from '../src/features/entry/planMetadata.ts';
import {
  annualComparisonFor, annualCostNote, annualFeeHeading, brokerIdentityCheck, investingChecks, investingCostNote,
  investingDemandNote, investingEvidence, investingProducts, investingResearchDownloadPath, investingResearchFilename,
  investingResearchText, investingReview, nycInvestingTakeaway, screeningMethodEvidence,
} from '../src/features/entry/investingResearchData.ts';
import {
  comparisonCardFile, formatScreeningExample, getScreeningExample, screeningCharts, screeningExampleDownloadPath, screeningExamplePdfPath,
  screeningExampleOptions, screeningExamplePlan, screeningExampleViews, screeningRuleChangeLink,
} from '../src/features/entry/screeningExample.ts';
import { screeningRecruitment } from '../src/features/pilot/screeningRecruitment.ts';
import { arabicBoroughNames, screeningArabic } from '../src/features/pilot/screeningArabic.ts';
import { bengaliBoroughNames, screeningBengali } from '../src/features/pilot/screeningBengali.ts';
import { screeningCardLanguages, screeningFieldCardFor, type ScreeningCardLanguage } from '../src/features/pilot/screeningFieldCards.ts';
import { screeningOfferExample } from '../src/features/pilot/screeningOfferExample.ts';
import { collectionLocation, screeningPilotPath, screeningTallyFile } from '../src/features/pilot/screeningPilotRoute.ts';
import { paidPilotChannelFinding, paidPilotCollectionNote, paidPilotExcel, paidPilotPath, paidPilotPaymentNote, paidPilotPaymentSource, paidPilotRoute, paidPilotSheetPdf, readPaidPilotBorough } from '../src/features/pilot/paidPilotGuide.ts';
import { formatPaidPilotWorksheet, paidPilotMethods } from '../src/features/pilot/paidPilotResults.ts';
import { paidPilotRehearsal, paidPilotTerms } from '../src/features/pilot/paidPilotRenewal.ts';
import { freshTally, screeningLimit, screeningOptions, screeningQuestion, screeningReportingSource, screeningScenario, screeningSource } from '../src/features/pilot/screeningTally.ts';
import { brooklynFinancialEducation } from '../src/features/nyc/brooklynFinancialEducation.ts';
import type { BusinessDynamics } from '../src/features/nyc/businessDynamics.ts';
import { businessDynamicsHeading, businessDynamicsReading } from '../src/features/nyc/businessDynamicsReading.ts';
import { jobsTrendCurrentLabel, jobsTrendHeading, jobsTrendPriorLabel, jobsTrendReading } from '../src/features/nyc/jobsTrend.ts';
import { householdSpending } from '../src/features/nyc/householdSpending.ts';
import { queensMuseumWorkshop } from '../src/features/nyc/queensMuseumWorkshop.ts';
import { formatNYCAtlasBrief, formatNYCSectorBrief, getNYCAtlasBrief, getNYCSectorBrief, type NYCSectorBrief } from '../src/features/nyc/index.ts';
import { atlasDownload, atlasLayerLabels, atlasWorkbookFile, boroughNoteDownload } from '../src/features/nyc/atlasDownloads.ts';
import { affiliationSummary } from '../src/features/nyc/boroughAffiliation.ts';
import { atlasBasePath, atlasLayers, atlasPath, boroughGeography, defaultAtlasSelection, type AtlasBoroughId } from '../src/features/nyc/boroughAtlasRoute.ts';
import { formatBoroughBrief } from '../src/features/nyc/boroughBrief.ts';
import { NYC_NES_METHOD_SOURCES, NYC_NES_NOISE, NYC_NES_NOTES, NYC_NES_SOURCE, NYC_NES_YEAR } from '../src/features/nyc/nonemployer.ts';
import { industryBriefDownloadPath } from '../src/features/nyc/sectorNames.ts';
import { industryExcelFiles, industryPdfFile } from '../src/features/nyc/industryDownloads.ts';
import { NYC_SECTORS } from '../src/features/nyc/sectors.ts';
import { schoolFoodExample, schoolMealRequests } from '../src/features/nyc/schoolFoodPurchase.ts';
import { summerHalalMeals, summerHalalMealsFragment } from '../src/features/nyc/summerHalalMeals.ts';
import { NYC_SOURCES } from '../src/features/nyc/sources.ts';
import { statenIslandFinancialEducation } from '../src/features/nyc/statenIslandFinancialEducation.ts';
import { statenIslandInvestHalal } from '../src/features/nyc/statenIslandInvestHalal.ts';
import { buyerBriefDownloadPath, buyerBriefFilename, buyerBriefPath, buyerTools, goodsBuyerExample, procurementNotes, procurementReport } from '../src/features/resources/procurement.ts';
import { getNycResearchHeadTags, getNycResearchMetadata, type NycResearchMetadata } from '../src/lib/nycResearchMetadata.ts';
import { cityHubBriefPath, cityHubPath, readCityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { getCityHubMetadata } from '../src/lib/cityHubMetadata.ts';
import { cityHubDownload, cityHubMarkup, cityHubStyles, regionDownloadMarkup, regionDownloadStyles } from './city-hub-html.ts';

type Link = { title: string; url: string; download?: string; language?: ScreeningCardLanguage };
type SectionContent = { details: readonly string[]; sources: readonly Link[]; action?: Link };
type ResearchContent = {
  details: readonly string[];
  sources: readonly Link[];
  links?: readonly Link[];
  linksHeading?: string;
  sections?: readonly (SectionContent & { id: string; label: string; heading: string })[];
  disclosure?: SectionContent & { title: string };
  briefDownload?: Link;
  industrySheets?: ReturnType<typeof industryExcelFiles>;
  boroughPlan?: ReturnType<typeof buildBoroughInvestingPlan>;
  screeningBorough?: AtlasBoroughId;
  businessDynamics?: BusinessDynamics;
  jobsTrend?: NYCSectorBrief['jobsTrend'];
  nonemployer?: NYCSectorBrief['nonemployer'];
};
type ResearchPage = NycResearchMetadata & ResearchContent;

function researchPage(path: string, content: ResearchContent): ResearchPage {
  const metadata = getNycResearchMetadata(path);
  if (!metadata) throw new Error('Missing metadata for public research page: ' + path);
  return { ...metadata, ...content };
}

const industryDirectoryPath = '/nyc/industries';
const sectorLinks = NYC_SECTORS.map(({ code, title, example }) => ({
  code, title, example,
  url: industryDirectoryPath + '/' + code,
}));
const cityBuyersLink = { title: 'Explore City buyers', url: buyerBriefPath };
const atlas = getNYCAtlasBrief();
const pilotLocations = [undefined, ...boroughGeography.map(({ id }) => id)];
const boroughPlanDownloads = boroughGeography.map(({ id, name }) => ({
  id,
  name,
  path: boroughInvestingPlanPath(id),
  plan: buildBoroughInvestingPlan(id),
  title: 'Download ' + name + ' plan',
  url: boroughInvestingDownloadPath(id),
  download: boroughInvestingFilename(id),
}));

const investingRegulators = investingChecks.flatMap(check => check.sources).filter(source =>
  source.url === 'https://uscode.house.gov/us/usc/t15/s80b-2/' ||
  source.url === 'https://ag.ny.gov/investment-advisers-faq' ||
  source.url === 'https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/broker-dealers',
);
const recruitmentDisclosure = {
  title: screeningRecruitment.title,
  details: [screeningRecruitment.period, screeningRecruitment.steps, screeningRecruitment.test, screeningRecruitment.limits],
  sources: screeningRecruitment.sources,
};

const investingSectionContent: Record<typeof investingGuideSections[number]['id'], SectionContent> = {
  'fi-products': {
    details: [
      'US provider and storefront prices checked ' + investingReview.label + '. Zoya offers a free stock status. Pro adds screening explanations and status alerts.',
      investingCostNote,
    ],
    sources: [],
  },
  'fi-demand': {
    action: { title: 'Test the $5 option with NYC volunteers', url: '/nyc/investing/pilot' },
    details: [investingDemandNote],
    sources: [],
  },
  'fi-checks': {
    details: [
      'Would everyone see the same stock report, or would the app recommend trades based on someone’s holdings? Paid stock analysis can raise federal and New York adviser-registration questions.',
      'Which firm would execute trades and hold customer assets? The SEC identifies handling funds or securities and receiving transaction-based fees as factors in broker registration.',
      brokerIdentityCheck.finding + ' ' + brokerIdentityCheck.action,
      screeningMethodEvidence.finding + ' ' + screeningMethodEvidence.question,
      paidPilotTerms.scope,
      ...paidPilotTerms.steps,
      paidPilotTerms.exemptions,
      screeningRecruitment.title + ' · ' + screeningRecruitment.period + '. ' + screeningRecruitment.steps,
      screeningRecruitment.test + ' ' + screeningRecruitment.limits,
      paidPilotChannelFinding.period + '. ' + paidPilotChannelFinding.finding,
      paidPilotChannelFinding.question,
    ],
    sources: [
      ...investingRegulators, ...brokerIdentityCheck.sources, ...screeningMethodEvidence.sources,
      ...paidPilotTerms.sources, ...screeningRecruitment.sources, ...paidPilotChannelFinding.sources,
    ],
  },
};

const hubs: readonly ResearchPage[] = [
  researchPage('/nyc/investing', {
    details: [],
    sources: [...investingRegulators, screeningSource, NYC_SOURCES.mcn, householdSpending.source],
    linksHeading: 'Use this guide',
    links: [
      { title: 'Run a customer test', url: '/nyc/investing/pilot' },
      { title: 'Already made a paid offer? Compare paid pilots', url: paidPilotPath },
      { title: 'Choose a borough investing plan', url: boroughInvestingPlansPath },
      investingKitFile(), marketBriefFile(), marketEvidenceFile,
      { title: 'Download full research with the $10,000 fee example', url: investingResearchDownloadPath, download: investingResearchFilename },
    ],
    sections: investingGuideSections.map(section => ({ ...section, ...investingSectionContent[section.id] })),
  }),
  researchPage(atlasBasePath, {
    briefDownload: { title: atlasDownload.label, url: atlasDownload.path, download: atlasDownload.filename },
    details: [
      NYC_SOURCES.usbcci.scope,
      `${queensMuseumWorkshop.date} · Queens Museum. ${queensMuseumWorkshop.scope}`,
      'The atlas links dated program records and general financial counseling to borough-level household and industry data. Each measure has a different scope.',
      `${brooklynFinancialEducation.title} · ${brooklynFinancialEducation.period}. ${brooklynFinancialEducation.finding}`,
      `${statenIslandInvestHalal.title} · ${statenIslandInvestHalal.period}. ${statenIslandInvestHalal.finding}`,
      `${statenIslandFinancialEducation.title} · ${statenIslandFinancialEducation.period}. ${statenIslandFinancialEducation.finding}`,
      atlas.religion.cityFinding + ' ' + atlas.religion.queensFinding,
      affiliationSummary,
      atlas.religion.congregations,
      'The one-question screening test tallies volunteers’ choices between free screening, a proposed $5 monthly plan and neither. Its field card includes a printable tally.',
    ],
    sources: [NYC_SOURCES.usbcci, NYC_SOURCES.queensMuseumProgram, NYC_SOURCES.queensMuseumRecap,
      NYC_SOURCES.meals, NYC_SOURCES.counseling, ...brooklynFinancialEducation.sources, ...statenIslandInvestHalal.sources, NYC_SOURCES.statenIslandFinancialEducation,
      NYC_SOURCES.population, NYC_SOURCES.prri, NYC_SOURCES.prriMap, ...atlas.activity.map(row => row.religionReport)],
    linksHeading: 'Research Islamic investing',
    links: [
      { title: 'Open the investing guide', url: '/nyc/investing' },
      { title: 'Run the one-question screening test', url: '/nyc/investing/pilot' },
    ],
  }),
  researchPage(industryDirectoryPath, {
    details: ['The briefs use Bureau of Labor Statistics employer data and New York State taxable sales. Industry-wide figures help frame a pilot with a specific buyer and offer.'],
    sources: [NYC_SOURCES.naics, NYC_SOURCES.qcew, NYC_SOURCES.sales],
  }),
];

function screeningPilotPage(borough?: AtlasBoroughId) {
  const fieldCard = screeningFieldCardFor(borough);
  const location = boroughGeography.find(({ id }) => id === borough);
  const links: Link[] = [
    { title: 'Open the field card', url: fieldCard.path },
    { title: 'Get a blank tally (Excel)', ...screeningTallyFile(borough) },
    { title: 'See NYC investing evidence', url: '/nyc/investing#fi-demand' },
    { title: 'Compare paid pilots', url: paidPilotRoute(borough).path },
  ];
  if (location) {
    const name = location.id === 'bronx' ? 'the Bronx' : location.name;
    links.push({ title: 'Back to ' + name + ' launch plan', url: boroughInvestingPlanPath(location.id) });
  } else links.push({ title: 'Choose a borough for your launch plan', url: boroughInvestingPlansPath });
  return researchPage(screeningPilotPath(borough), {
    screeningBorough: borough,
    briefDownload: { title: 'Save for offline use', url: fieldCard.path, download: fieldCard.filename },
    details: [
      'Invite up to ten volunteers, one at a time, to choose between a free stock status, a proposed $5 monthly plan with explanations and alerts, or neither.',
      'The interactive test counts choices in this tab. For a visit without internet, save the one-question field card before you leave. The printout includes an anonymous tally. Participation is voluntary and involves no purchase.',
    ],
    sources: [screeningSource, screeningReportingSource],
    disclosure: recruitmentDisclosure,
    linksHeading: 'Facilitator tools',
    links,
  });
}

function paidPilotPage(borough?: AtlasBoroughId) {
  const { path, worksheetFilename, worksheetPath } = paidPilotRoute(borough);
  const links: Link[] = [
    { title: 'Back to the screening test', url: screeningPilotPath(borough) },
  ];
  if (borough) links.push({ title: 'Back to the launch plan', url: boroughInvestingPlanPath(borough) });
  return researchPage(path, {
    briefDownload: { title: 'Download blank worksheet', url: worksheetPath, download: worksheetFilename },
    details: [
      'After making the offer to two groups, use payment records to enter each group’s totals. Keep volunteer interview choices in the one-question test.',
      ...paidPilotMethods,
      'Use the same eligibility, spending period and refund rules for both cohorts. Compare the counts alongside the percentages, particularly when only a few people have paid.',
      paidPilotPaymentNote,
    ],
    sources: [paidPilotPaymentSource],
    linksHeading: 'Continue your pilot',
    links,
  });
}

export const nycResearchPages: readonly ResearchPage[] = [
  ...hubs,
  screeningPilotPage(),
  paidPilotPage(),
  researchPage(buyerBriefPath, {
    briefDownload: { title: 'Download city buyer notes', url: buyerBriefDownloadPath, download: buyerBriefFilename },
    details: [
      procurementReport.source.scope + ' · ' + procurementReport.source.period,
      procurementReport.volume + ' · ' + procurementReport.total + ' in awarded procurement value (USD).',
      procurementReport.source.limit,
    ],
    sources: [procurementReport.source, ...procurementReport.references],
  }),
  ...NYC_SECTORS.map((sector, index) => {
    const brief = getNYCSectorBrief(sector.code);
    if (!brief) throw new Error('Missing sector brief for NAICS ' + sector.code);
    const suppliers = brief.certifiedSuppliers;
    const primaryKeys = new Set([sector.demand.sources[0], ...(sector.marketSources ?? []), sector.regulation.sources[0], 'qcew' as const]);
    return researchPage(sectorLinks[index].url, {
      briefDownload: industryPdfFile(sector.code),
      industrySheets: industryExcelFiles(brief),
      businessDynamics: brief.businessDynamics,
      jobsTrend: brief.jobsTrend,
      nonemployer: brief.nonemployer,
      details: [sector.marketReading, 'Example pilot · ' + sector.example, sector.pilot, suppliers.coverage, suppliers.scope],
      sources: [...Array.from(primaryKeys, key => NYC_SOURCES[key]), suppliers.example, suppliers.directory, NYC_SOURCES.sbsSuppliers],
    });
  }),
  ...boroughPlanDownloads.map(({ id, name, path, plan, url, download }) => researchPage(path, {
    boroughPlan: plan,
    briefDownload: { title: 'Download the unfilled ' + name + ' plan', url, download },
    details: [],
    linksHeading: 'Use this plan',
    links: [
      { title: 'Run the one-question screening test', url: screeningPilotPath(id) },
      { title: 'Compare paid pilot results', url: paidPilotRoute(id).path },
      { title: 'View ' + name + ' on the borough atlas', url: atlasPath({ borough: id, layer: 'finance' }) },
      { title: 'Choose another borough', url: boroughInvestingPlansPath },
    ],
    sources: [screeningSource, ...brokerIdentityCheck.sources],
  })),
  ...boroughGeography.map(({ id }) => screeningPilotPage(id)),
  ...boroughGeography.map(({ id }) => paidPilotPage(id)),
  researchPage(boroughInvestingPlansPath, { details: [], sources: [] }),
];

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => entities[character]);
}

function screeningOptionsMarkup(options: typeof screeningOptions = screeningOptions) {
  return options.map(option =>
    '<li><strong>' + escapeHtml(option.label) + '</strong><p>' + escapeHtml(option.detail) + '</p></li>').join('\n');
}

function screeningOfferExampleMarkup(printable = false, example: typeof screeningOfferExample | typeof screeningBengali.example | typeof screeningArabic.example = screeningOfferExample) {
  const { summary, context, free, monthly, alert, limit } = example;
  const content = `<p>${escapeHtml(context)}</p>
    <dl>
      <dt>${escapeHtml(free.label)}</dt><dd>${escapeHtml(free.text)}</dd>
      <dt>${escapeHtml(monthly.label)}</dt><dd>${escapeHtml(monthly.text)}</dd>
    </dl>
    <p>${escapeHtml(alert)}</p><p>${escapeHtml(limit)}</p>`;
  const disclosure = `<details class="flow-screening-offer"><summary>${escapeHtml(summary)}</summary>${content}</details>`;
  return printable ? `${disclosure}
    <section class="flow-screening-offer-print" aria-labelledby="flow-screening-offer-heading">
      <h2 id="flow-screening-offer-heading">${escapeHtml(summary)}</h2>${content}
    </section>` : disclosure;
}

const localizedScreeningCards = {
  bn: { copy: screeningBengali, boroughNames: bengaliBoroughNames, tools: 'Bengali field card', punctuation: '।' },
  ar: { copy: screeningArabic, boroughNames: arabicBoroughNames, tools: 'Arabic field card', punctuation: '.' },
} as const;

function screeningCollectionMarkup(borough: AtlasBoroughId, language: ScreeningCardLanguage = 'en') {
  const locale = language === 'en' ? undefined : localizedScreeningCards[language];
  const label = locale ? locale.copy.card.location + ' · ' + locale.boroughNames[borough] : collectionLocation(borough);
  const scope = locale?.copy.card.locationScope ?? 'Count only interviews held in this borough. Participants may live anywhere.';
  return `<p><strong>${escapeHtml(label)}</strong><br>${escapeHtml(scope)}</p>`;
}

function screeningPromptMarkup(borough?: AtlasBoroughId) {
  return `${borough ? screeningCollectionMarkup(borough) : ''}
    <section aria-labelledby="flow-screening-question">
      <h2 id="flow-screening-question">${escapeHtml(screeningQuestion)}</h2>
      <p>${escapeHtml(screeningScenario)}</p>
      ${screeningOfferExampleMarkup()}
      <ul>${screeningOptionsMarkup()}</ul>
    </section>`;
}

const screeningFieldCardEnglish = {
  question: screeningQuestion,
  scenario: screeningScenario,
  options: screeningOptions,
  example: screeningOfferExample,
  card: {
    title: 'stock screening field card · Flow',
    description: 'A one-question field card for a voluntary NYC interview about Shariah stock screening, with a printable facilitator tally.',
    context: 'New York City · Stock screening interview',
    instructions: 'You can point to an option, say your answer, or skip. Taking part is voluntary. There’s no purchase.',
    tallyHeading: 'Facilitator tally',
    tallyInstructions: `Fold this section out of view when showing the choices. Invite up to ${screeningLimit} volunteers in total. When reading aloud, alternate which plan you read first. Mark one circle for each answer. Leave skips uncounted.`,
    tallyLabel: 'Anonymous answer totals',
    blankTally: 'Blank tally',
    scope: 'These choices measure stated preference. Paid demand requires a separate test.',
    offline: 'This card works offline once saved. To record totals on paper, choose Print in your browser.',
    priceSource: 'The $5 price is a proposal. The free option is based on',
    sourceTitle: 'Zoya’s published free and Pro features',
  },
};

function localizedScreeningCardLinks(borough?: AtlasBoroughId) {
  return screeningCardLanguages.filter(language => language !== 'en').map(language => {
    const { path, filename } = screeningFieldCardFor(borough, language);
    const { copy, tools } = localizedScreeningCards[language];
    const direction = language === 'ar' ? ' dir="rtl"' : '';
    return `<nav class="flow-screening-card-links" aria-label="${tools}"${direction}>
      ${linkMarkup({ title: copy.card.openLabel, url: path, language })}
      ${linkMarkup({ title: copy.card.saveLabel, url: path, download: filename, language })}
    </nav>`;
  }).join('\n');
}

export function renderScreeningFieldCard(borough?: AtlasBoroughId, language: ScreeningCardLanguage = 'en') {
  const locale = language === 'en' ? undefined : localizedScreeningCards[language];
  const { question, scenario, options, example, card } = locale?.copy ?? screeningFieldCardEnglish;
  const boroughName = boroughGeography.find(({ id }) => id === borough)?.name;
  const title = locale
    ? (borough ? locale.boroughNames[borough] + ' · ' : '') + card.title
    : (boroughName ?? 'NYC') + ' ' + card.title;
  const direction = language === 'ar' ? ' dir="rtl"' : '';
  const marks = '<i></i>'.repeat(screeningLimit);
  const tally = options.map(option =>
    `<tr><th scope="row">${escapeHtml(option.label)}</th><td aria-label="${escapeHtml(card.blankTally)}"><span class="marks" aria-hidden="true">${marks}</span></td></tr>`).join('\n');
  return `<!doctype html>
<html lang="${language}"${direction}><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="description" content="${escapeHtml(card.description)}">
  <title>${escapeHtml(title)}</title>
  <link rel="icon" href="data:,">
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #f8faf6; color: #162e23; font: 1.05rem/1.5 system-ui, sans-serif; }
    main { max-width: 40rem; margin: auto; padding: clamp(1rem, 5vw, 2.5rem); }
    .context { margin: 0 0 .6rem; color: #42604f; font-weight: 650; }
    h1 { margin: 0; font: 600 clamp(2rem, 6vw, 3rem)/1.1 Georgia, serif; }
    html:lang(bn) body { font-family: "Noto Sans Bengali", "Nirmala UI", "Bangla Sangam MN", system-ui, sans-serif; }
    html:lang(ar) body { font-family: "Noto Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif; }
    html:is(:lang(bn), :lang(ar)) h1 { font-family: inherit; font-size: clamp(1.7rem, 5vw, 2.5rem); line-height: 1.3; }
    p { margin: .55rem 0; }
    .options { list-style: none; padding: 0; margin: 1.2rem 0; border-block: 1px solid #8eaa9b; }
    .options li { padding: .8rem 0; }
    .options li + li { border-top: 1px solid #c8d6cb; }
    .options strong { font-size: 1.16rem; }
    .options p { margin: .15rem 0 0; }
    .flow-screening-offer summary { min-height: 44px; padding-block: .6rem; cursor: pointer; font-weight: 650; }
    .flow-screening-offer dt { font-weight: 650; }
    .flow-screening-offer dd { margin: 0 0 .5rem; }
    .flow-screening-offer-print { display: none; }
    footer { margin-top: 1.3rem; color: #405449; font-size: .87rem; }
    a { color: #21553a; text-underline-offset: .18em; }
    html[dir="rtl"] a { overflow-wrap: anywhere; }
    .tally { display: none; }
    @page { margin: .55in; }
    @media print {
      body { background: white; color: black; font: 11pt/1.35 sans-serif; }
      main { max-width: none; padding: 0; }
      h1 { font-size: 24pt; }
      html:is(:lang(bn), :lang(ar)) h1 { font-size: 22pt; }
      .options { margin: 12pt 0; }
      .options li { padding: 6pt 0; }
      .screen, .flow-screening-offer { display: none; }
      .flow-screening-offer-print { display: block; border: 1px solid #999; margin: 8pt 0; padding: 6pt 8pt; break-inside: avoid; }
      .flow-screening-offer-print h2 { font-size: 12pt; margin: 0; }
      .flow-screening-offer-print p, .flow-screening-offer-print dl { margin: 3pt 0; }
      .flow-screening-offer-print dt { font-weight: bold; }
      .flow-screening-offer-print dd { margin: 0; }
      .tally { display: block; margin-top: 18pt; padding-top: 8pt; border-top: 1px dashed #666; break-inside: avoid; }
      .tally h2 { font-size: 14pt; margin: 0; }
      html:is(:lang(bn), :lang(ar)) .options { margin-block: 8pt; }
      html:is(:lang(bn), :lang(ar)) .options li { padding-block: 4pt; }
      html:is(:lang(bn), :lang(ar)) .tally { margin-top: 12pt; padding-top: 6pt; }
      table { border-collapse: collapse; margin: 6pt 0; }
      th { text-align: start; padding-inline-end: 12pt; }
      td { padding: 3pt 0; }
      .marks { display: flex; gap: 6pt; }
      .marks i { width: 10pt; height: 10pt; border: 1pt solid black; border-radius: 50%; }
      footer { font-size: 9pt; margin-top: 8pt; }
    }
  </style></head><body><main>
  <p class="context">${escapeHtml(card.context)}</p>${borough ? '\n  ' + screeningCollectionMarkup(borough, language) : ''}
  <h1>${escapeHtml(question)}</h1>
  <p>${escapeHtml(scenario)} ${escapeHtml(card.instructions)}</p>
  ${screeningOfferExampleMarkup(true, example)}
  <ul class="options">${screeningOptionsMarkup(options)}</ul>
  <section class="tally" aria-labelledby="tally-heading">
    <h2 id="tally-heading">${escapeHtml(card.tallyHeading)}</h2>
    <p>${escapeHtml(card.tallyInstructions)}</p>
    <table aria-label="${escapeHtml(card.tallyLabel)}"><tbody>${tally}</tbody></table>
    <p>${escapeHtml(card.scope)}</p>
  </section>
  <footer><p class="screen">${escapeHtml(card.offline)}</p>
    <p>${escapeHtml(card.priceSource)} <a href="${escapeHtml(screeningSource.url)}">${escapeHtml(card.sourceTitle)}</a>${locale?.punctuation ?? '.'}</p>
  </footer></main></body></html>`;
}

function linkMarkup(link: Link, active = false) {
  const direction = link.language === 'ar' ? ' dir="rtl"' : '';
  const language = link.language ? ` lang="${link.language}" hreflang="${link.language}"${direction}` : '';
  const original = `<a href="${escapeHtml(link.url)}"${link.download ? ' download="' + escapeHtml(link.download) + '"' : ''}${language}${active ? ' aria-current="page"' : ''}>${escapeHtml(link.title)}</a>`;
  if (!link.download || !/\.(txt|html)$/.test(link.url)) return original;
  const pdf = link.url.replace(/\.(txt|html)$/, '.pdf');
  const filename = link.download.replace(/\.(txt|html)$/, '.pdf');
  return `<a href="${escapeHtml(pdf)}" download="${escapeHtml(filename)}"${language}>${escapeHtml(link.title)} (PDF)</a> <small class="flow-format-alternate">${original}</small>`;
}

function linkList(links: readonly Link[]) {
  return `<ul>${links.map(link => `<li>${linkMarkup(link)}</li>`).join('')}</ul>`;
}

function paragraphs(details: readonly string[]) {
  return details.map(detail => `<p>${escapeHtml(detail)}</p>`).join('\n');
}

function industryDirectoryMarkup() {
  const industries = sectorLinks.map(({ code, title, example, url }) => {
    const titleId = 'flow-industry-choice-' + code;
    const exampleId = titleId + '-example';
    return `<li><a href="${escapeHtml(url)}" aria-labelledby="${titleId}" aria-describedby="${exampleId}">
      <strong id="${titleId}">${escapeHtml(title)}</strong><small id="${exampleId}">${escapeHtml(example)}</small>
    </a></li>`;
  });
  return `<p class="flow-industry-buyer">${linkMarkup(cityBuyersLink)}</p>
    <h2 id="flow-industry-choices-heading">Choose an industry</h2>
    <nav class="flow-industry-choices" aria-labelledby="flow-industry-choices-heading"><ul>${industries.join('\n')}</ul></nav>`;
}

function boroughPlanChooserMarkup() {
  const access = boroughMarketEvidence.map(row => `<tr><th scope="row">${escapeHtml(row.name)}</th>
    <td>${row.share.toFixed(1)}%</td><td>±${row.margin.toFixed(1)}</td></tr>`).join('');
  const boroughs = boroughPlanDownloads.map(({ id, name, path }) => {
    const labelId = 'flow-borough-choice-' + id;
    const evidenceId = labelId + '-evidence';
    return `<li><a href="${escapeHtml(path)}" aria-labelledby="${labelId}" aria-describedby="${evidenceId}">
      <strong id="${labelId}">${escapeHtml(name)}</strong><small id="${evidenceId}">${escapeHtml(boroughPlanPreviews[id])}</small>
    </a></li>`;
  });
  return `<nav class="flow-borough-choices" aria-label="Borough plans"><ul>${boroughs.join('\n')}</ul></nav>
    <nav class="flow-guide-nav" aria-label="Compare investing options">
      ${linkMarkup({ title: 'See NYC investing evidence', url: '/nyc/investing#fi-demand' })}
      ${linkMarkup({ title: 'Compare investing products', url: '/nyc/investing#fi-products' })}
      ${linkMarkup({ title: 'Compare boroughs on the atlas', url: atlasBasePath })}
    </nav>
    <section class="flow-fund-holdings">
      <h2>Testing on mobile data</h2>
      <p>Try the demo with Wi-Fi off. Can a volunteer read a stock report and resume after a dropped connection?</p>
      <table><caption>Households with only a cellular internet subscription · 2025</caption>
        <thead><tr><th scope="col">Borough</th><th scope="col">Share</th><th scope="col">Margin</th></tr></thead>
        <tbody>${access}</tbody>
      </table>
      <p>Approximate 90% margins of error in percentage points. These estimates cover all households. They cannot tell us who invests or who would pay. ${linkMarkup(cellularSource)}</p>
      ${linkMarkup({ ...marketEvidenceFile, title: 'Compare all five (Excel)' })}
    </section>`;
}

function boroughPlanDownloadsMarkup() {
  return `<details class="flow-borough-plans" id="${boroughInvestingPlansFragment}">
    <summary>Download borough investing launch plans</summary>
    <p>Each plan includes an unfilled launch checklist and sources for the selected borough.</p>
    ${linkList(boroughPlanDownloads)}</details>`;
}

function boroughInvestingDownloadsMarkup() {
  const rows = boroughGeography.map(({ id, name }) => {
    const link = (label: string, { url, download }: { url: string; download: string }) =>
      `<a href="${escapeHtml(url)}" download="${escapeHtml(download)}" aria-label="${escapeHtml(label + ' for ' + name)}">${escapeHtml(label)}</a>`;
    return `<li><strong>${escapeHtml(name)}</strong>${link('Guide PDF', investingGuideFile(id))}${link('Kit ZIP', investingKitFile(id))}</li>`;
  });
  return `<details class="flow-borough-downloads">
    <summary>Download by borough</summary>
    <p>Each guide covers all products. Examples use a $${defaultAnnualBalance.toLocaleString('en-US')} balance and ${defaultShares} shares. The ZIP adds a borough launch plan and editable Excel files.</p>
    <ul>${rows.join('\n')}</ul>
  </details>`;
}

function atlasWorkbookMarkup() {
  return `<details class="flow-atlas-notes" id="borough-workbooks">
    <summary>Compare all five boroughs in Excel</summary>
    <p>Choose a topic to download the figures, sources and an editable sheet for your findings.</p>
    ${linkList(atlasLayers.map(layer => {
      const { path, filename } = atlasWorkbookFile(layer);
      return { title: atlasLayerLabels[layer] + ' (Excel)', url: path, download: filename };
    }))}
  </details>`;
}

function boroughNoteDownloadsMarkup() {
  const boroughs = boroughGeography.map(({ id, name }) => {
    const topics = atlasLayers.map(layer => {
      const { path, filename } = boroughNoteDownload(id, layer);
      return { title: atlasLayerLabels[layer], url: path, download: filename };
    });
    return `<details><summary>${escapeHtml(name)}</summary>${linkList(topics)}</details>`;
  });
  return `<details class="flow-atlas-notes" id="borough-field-notes">
    <summary>Download borough field notes</summary>
    <p>Choose a borough and topic to save its evidence and sources.</p>
    ${boroughs.join('\n')}</details>`;
}

const summerHalalMealsLink = {
  title: 'Explore halal school meals by borough',
  url: atlasPath({ ...defaultAtlasSelection, layer: 'schools' }) + '#' + summerHalalMealsFragment,
};

function summerHalalMealsMarkup() {
  const { title, period, counts, total, method, limit, queensNote, sources } = summerHalalMeals;
  const rows = boroughGeography.map(({ id, name }) =>
    `<tr><th scope="row">${escapeHtml(name)}</th><td>${counts[id]}</td></tr>`);
  return `<details class="flow-summer-halal-meals"><summary id="${summerHalalMealsFragment}">${escapeHtml(title)}</summary>
    <table><caption>${escapeHtml(period)}</caption>
    <thead><tr><th scope="col">Borough</th><th scope="col">Listed locations</th></tr></thead>
    <tbody>${rows.join('')}</tbody><tfoot><tr><th scope="row">Citywide</th><td>${total}</td></tr></tfoot></table>
    ${paragraphs([method, queensNote, limit])}
    ${linkList(sources)}
    <p>${linkMarkup(cityBuyersLink)}</p>
  </details>`;
}

function boroughSnapshotMarkup(path: string) {
  const row = boroughMarketEvidence.find(item => boroughInvestingPlanPath(item.id) === path);
  if (!row) return '';
  return `<section>
    <h2>${escapeHtml(row.check)}</h2>
    <p>${escapeHtml(row.period)} · ${escapeHtml(row.finding)} ${linkMarkup(row.source)}${row.filing ? ' · ' + linkMarkup(row.filing) : ''}</p>
    <p>${escapeHtml(bankAccessSummary(row.id))} ${linkMarkup({ title: 'NYC household data', url: bankAccessReport.url })}</p>
    ${linkList([{ ...marketBriefFile(row.id), title: row.name + ' brief (PDF)' }, { ...marketEvidenceFile, title: 'Compare all five (Excel)' }])}
  </section>`;
}

function boroughPlanMarkup(plan: ReturnType<typeof buildBoroughInvestingPlan>) {
  const phases = plan.phases.map(phase => {
    const tasks = phase.steps.map(({ id, title, detail }) => `<li><h4>${escapeHtml(title)}</h4><p>${escapeHtml(detail)}</p>${
      id === 'requirements' ? linkMarkup(screeningRuleChangeLink) : ''
    }</li>`);
    return `<h3>Day ${phase.day} · ${escapeHtml(phase.title)}</h3><ul>${tasks.join('\n')}</ul><p>${escapeHtml(phase.deliverable)}</p>`;
  });
  const findings = plan.findings.map(({ title, period, reading, gap, action, source, url, relatedSources = [] }) => `<li><h3>${escapeHtml(title)}</h3>
    ${paragraphs([period, reading, gap, action])}
    ${linkList([{ title: source, url }, ...relatedSources])}</li>`);
  return `<section aria-labelledby="flow-borough-checklist"><h2 id="flow-borough-checklist">Launch checklist</h2>
    ${phases.join('\n')}</section>
    <section aria-labelledby="flow-borough-evidence"><h2 id="flow-borough-evidence">Local evidence and limits</h2>
    <ul>${findings.join('\n')}</ul></section>`;
}

function employerDynamicsMarkup(data: BusinessDynamics) {
  const { summary, rows, totals } = businessDynamicsReading(data);
  const tableRows = rows.map(row => `<tr><th scope="row">${escapeHtml(row.borough)}</th><td>${escapeHtml(row.openings)}</td><td>${escapeHtml(row.closings)}</td></tr>`);
  const table = `<table><caption>U.S. Census Bureau · ${escapeHtml(data.period)} · Employer locations</caption>
    <thead><tr><th scope="col">Borough</th><th scope="col">Openings</th><th scope="col">Closings</th></tr></thead>
    <tbody>${tableRows.join('')}</tbody><tfoot><tr><th scope="row">Five-borough sum</th>
    <td>${escapeHtml(totals.openings)}</td><td>${escapeHtml(totals.closings)}</td></tr></tfoot></table>`;
  return `<details class="flow-business-dynamics"><summary>${businessDynamicsHeading}</summary>
    ${paragraphs([summary])}
    ${rows.length ? table + paragraphs([data.scope, ...data.notes]) : ''}
    ${linkList(data.sources)}</details>`;
}

function jobsTrendMarkup(data: NYCSectorBrief['jobsTrend']) {
  const { summary, scope, note, rows, totals } = jobsTrendReading(data);
  const tableRow = (name: string, values: typeof totals) => `<tr><th scope="row">${escapeHtml(name)}</th><td>${escapeHtml(values.prior)}</td><td>${escapeHtml(values.current)}</td><td>${escapeHtml(values.change)}</td></tr>`;
  return `<details class="flow-jobs-trend"><summary>${jobsTrendHeading}</summary>
    ${paragraphs([summary])}
    <table><caption>${escapeHtml(scope)}</caption><thead><tr><th scope="col">Borough</th><th scope="col">${jobsTrendPriorLabel}</th><th scope="col">${jobsTrendCurrentLabel}</th><th scope="col">Change</th></tr></thead>
    <tbody>${rows.map(row => tableRow(row.borough, row)).join('')}</tbody>
    <tfoot>${tableRow('Five-borough sum', totals)}</tfoot></table>
    ${paragraphs([note])}<details><summary>Employment sources</summary>${linkList(data.sources)}</details></details>`;
}

function nonemployerMarkup(data: NYCSectorBrief['nonemployer']) {
  const { rows, scope, totals } = data;
  const outsideScope = rows.every(row => row.status === 'outside scope');
  const sources = [NYC_NES_SOURCE, ...NYC_NES_METHOD_SOURCES];
  const summary = '<summary>Businesses without paid employees</summary>';
  if (outsideScope) return `<details class="flow-nonemployers">${summary}${paragraphs(scope ? [scope] : [])}${linkList(sources)}</details>`;

  const count = new Intl.NumberFormat('en-US');
  const receipts = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const format = (value: number | null, formatter: Intl.NumberFormat) => value === null ? 'Unavailable' : formatter.format(value);
  const tableRows = rows.map(row => {
    const borough = boroughGeography.find(item => item.fips === row.countyFips)!;
    const values = row.status === 'published'
      ? `<td>${count.format(row.establishments)}</td><td>${receipts.format(row.annualReceiptsUsd)}<small>${NYC_NES_NOISE[row.receiptsNoise]}</small></td>`
      : '<td colspan="2">No published row</td>';
    return `<tr><th scope="row">${escapeHtml(borough.name)}</th>${values}</tr>`;
  });
  return `<details class="flow-nonemployers">${summary}
    <table><caption>U.S. Census Bureau · ${NYC_NES_YEAR} · Gross receipts in current USD</caption>
    <thead><tr><th scope="col">Borough</th><th scope="col">Business count</th><th scope="col">Annual receipts</th></tr></thead>
    <tbody>${tableRows.join('')}</tbody><tfoot><tr><th scope="row">Five-borough sum</th>
    <td>${format(totals.establishments, count)}</td><td>${format(totals.annualReceiptsUsd, receipts)}</td></tr></tfoot></table>
    ${paragraphs([...(scope ? [scope] : []), ...NYC_NES_NOTES, 'The five-borough sum requires a published value for each borough.'])}
    ${linkList(sources)}</details>`;
}

function annualCostMarkup() {
  const balances = annualBalances.map(balance => {
    const rows = annualComparisonFor('all', balance).map(row =>
      `<li><strong>${escapeHtml(row.name)} · ${escapeHtml(row.amount)}</strong>
        <p>${escapeHtml(row.basis)}</p>${linkList([row.source, ...(row.references ?? [])])}</li>`,
    ).join('\n');
    return `<details class="flow-annual-balance"><summary>${escapeHtml(annualFeeHeading(balance))}</summary>
      <ul class="flow-annual-rows">${rows}</ul></details>`;
  });
  return `<details class="flow-annual-costs"><summary id="fi-costs">Compare annual costs</summary>
    <p>${escapeHtml(annualCostNote)}</p>
    ${balances.join('\n')}
    <h3>How does $5 a month compare?</h3>
    <p>Compare eight monthly offers from four screeners. In Excel, open Screening prices to change the proposed $5 price and compare annual plans.</p>
    <p><a href="/cities/new-york#business-finance-costs">See monthly and annual prices side by side</a></p>
    ${linkList(monthlyScreeningFiles)}</details>`;
}

function screeningExampleMarkup() {
  const samples = screeningExampleViews.map(view => {
    const example = getScreeningExample(view);
    const option = screeningExampleOptions[view];
    const chart = screeningCharts[view];
    const bars = chart.points.map(point =>
      `<div>${escapeHtml(point.label)} <meter aria-hidden="true" min="0" max="${chart.scaleMax}" value="${point.value}"></meter> <strong>${point.value}%</strong></div>`).join('');
    const measures = example.measures.map(({ label, value, detail }) =>
      `<div><dt>${escapeHtml(label)}</dt><dd><strong>${escapeHtml(value)}</strong> · ${escapeHtml(detail)}</dd></div>`).join('\n');
    const sources = example.sources.map(source => `<li>${linkMarkup(source)} · ${escapeHtml(source.detail)}</li>`).join('');
    return `<details class="flow-screening-view"><summary>${escapeHtml(option.label)}</summary>
      <h2 id="fi-example-${view}" tabindex="-1">${escapeHtml(example.heading)}</h2>
      ${paragraphs([example.company, example.period, example.summary])}
      <figure class="flow-screening-chart"><figcaption>${escapeHtml(chart.unit)}</figcaption>${bars}</figure>
      <dl>${measures}</dl>
      <p><strong>${escapeHtml(example.status)}.</strong> ${escapeHtml(example.scope)}</p>
      ${example.delivery ? paragraphs([example.delivery]) : ''}
      ${linkMarkup({ title: option.downloadLabel, url: screeningExampleDownloadPath(view), download: option.filename })}
      ${paragraphs([example.sourceNote])}
      <ul>${sources}</ul>
    </details>`;
  });
  return `<details class="flow-screening-example"><summary>Preview the $5 screening plan</summary>
    <div id="fi-example" tabindex="-1">
      <p>${escapeHtml(screeningExamplePlan)} · Fictional company and financial figures</p>
      ${samples.join('\n')}
    </div></details>`;
}

function paidPilotTermsMarkup() {
  const { title, scope, steps, exemptions, sources } = paidPilotTerms;
  const checklist = steps.map(step => `<li>${escapeHtml(step)}</li>`).join('\n');
  const { title: rehearsalTitle, notice, receipt, task, stopped } = paidPilotRehearsal;
  const receiptMarkup = Object.values(receipt).map(({ label, value }) =>
    `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`).join('\n');
  return `<details><summary>${escapeHtml(title)}</summary>
    ${paragraphs([scope])}<ul>${checklist}</ul>
    <details><summary>${escapeHtml(rehearsalTitle)}</summary>
      ${paragraphs([notice])}<dl>${receiptMarkup}</dl>
      ${paragraphs([task])}
      <details><summary>Read the sample confirmation</summary>${paragraphs([stopped])}</details>
    </details>
    ${paragraphs([exemptions])}${linkList(sources)}</details>`;
}

function paidPilotStartMarkup(path: string, borough?: AtlasBoroughId) {
  const scope = collectionLocation(borough) + (borough ? '. ' + paidPilotCollectionNote(borough) : '');
  const locations = [
    { title: 'Borough unspecified', url: paidPilotPath },
    ...boroughGeography.map(({ id, name }) => ({ title: name, url: paidPilotRoute(id).path })),
  ];
  return `${paragraphs([scope])}
    <p class="flow-brief-download">${linkMarkup(paidPilotExcel(borough))}</p>
    ${paidPilotTermsMarkup()}
    <details class="flow-paid-pilot-locations"><summary>Change collection location</summary>
      <p>Open Borough unspecified for the unassigned worksheet or for earlier unassigned comparisons in the interactive app.</p>
      <nav class="flow-guide-nav" aria-label="Collection locations">${locations.map(link => linkMarkup(link, link.url === path)).join('\n')}</nav>
    </details>`;
}

function investingProductsMarkup() {
  return investingProducts.map(product => `<details class="flow-investing-product"><summary>${escapeHtml(product.name)}</summary>
    <p>${escapeHtml(product.price)} · ${escapeHtml(product.period)}</p>
    ${paragraphs([product.summary, product.service, product.cost])}
    ${product.renewal ? '<p><strong>How to stop renewal</strong></p>' + paragraphs([product.renewal]) : ''}
    ${paragraphs([product.question])}
    ${product.kind === 'fund' ? linkMarkup({ title: 'See two dividend purification examples', url: '#fi-purification' }) : ''}
    ${product.cashExample ? linkMarkup({ title: 'Check uninvested cash', url: '#' + cashSettings.id }) : ''}
    ${linkList(product.sources)}</details>`).join('\n');
}

function fundHoldingsMarkup() {
  const row = ({ company, spus, hlal }: typeof fundHoldings.combined) =>
    `<tr><th scope="row">${escapeHtml(company)}</th><td>${escapeHtml(spus)}</td><td>${escapeHtml(hlal)}</td></tr>`;
  return `<details class="flow-fund-holdings"><summary>${escapeHtml(fundHoldings.heading)}</summary>
    <table><caption>${escapeHtml(fundHoldings.period)}</caption>
    <thead><tr><th scope="col">Company</th><th scope="col">SPUS</th><th scope="col">HLAL</th></tr></thead>
    <tbody>${fundHoldings.rows.map(row).join('')}</tbody><tfoot>${row(fundHoldings.combined)}</tfoot></table>
    <p>${escapeHtml(fundHoldings.note)}</p>${linkList(fundHoldings.sources)}</details>`;
}

function dividendPurificationMarkup() {
  const { heading, description, examples } = dividendPurification;
  const rows = examples.map(example => `<li><h3>${escapeHtml(example.title)}</h3>
    ${paragraphs([example.period, example.calculation, example.responsibility])}
    ${linkList(example.sources)}</li>`).join('\n');
  return `<details><summary>${escapeHtml(heading)}</summary>
    <p id="fi-purification" tabindex="-1">${escapeHtml(description)}</p>
    <p>Choose a share count for the examples. The full guide and kit use 100 shares.</p>
    ${exampleShares.map(n => '<p>' + n + ' shares · ' + paymentFiles(n).map(file => linkMarkup(file)).join(' · ') + '</p>').join('')}
    <ul>${rows}</ul></details>`;
}

function cashSettingsMarkup() {
  const { id, heading, intro, period, example, records, checks, downloadLabel, downloadPath, filename } = cashSettings;
  const rows = records.map(({ label, amount, detail }) =>
    `<div><dt>${escapeHtml(label)}</dt><dd><strong>${escapeHtml(amount)}</strong> · ${escapeHtml(detail)}</dd></div>`).join('\n');
  const checklist = checks.map(({ title, text, sources }) =>
    `<li><h3>${escapeHtml(title)}</h3>${paragraphs([text])}${linkList(sources)}</li>`).join('\n');
  return `<details class="flow-cash-settings"><summary>${escapeHtml(heading)}</summary>
    <p id="${escapeHtml(id)}" tabindex="-1">${escapeHtml(intro)}</p>
    ${paragraphs([period, example])}
    <dl>${rows}</dl>
    ${linkMarkup({ title: downloadLabel, url: downloadPath, download: filename })}
    <ul>${checklist}</ul>
  </details>`;
}

function preferenceMarkup() {
  const table = (caption: string, points: readonly { label: string; value: number }[], total?: number) =>
    `<table><caption>${escapeHtml(caption)}</caption><tbody>${points.map(point =>
      `<tr><th scope="row">${escapeHtml(point.label)}</th><td>${point.value}${total ? ' of ' + total : '%'}</td></tr>`).join('')}</tbody></table>`;
  return `<details class="flow-preferences"><summary>${escapeHtml(preferenceStudy.title)}</summary>
    ${table(preferenceStudy.topics + ' · ' + halalInvestingInterest.period, topicShares)}
    ${paragraphs([preferenceStudy.rounding, preferenceStudy.scope])}
    ${productPreferences.map(group => table(group.title, group.points, group.total)).join('')}
    ${paragraphs([preferenceStudy.pickingLimit, preferenceStudy.method, preferenceStudy.caution, preferenceStudy.ask, preferenceStudy.test])}
    <p>Switch the order between conversations and ask about price separately.</p>
    <ul>${[false, true].map(first => '<li>' + linkMarkup({ ...comparisonCardFile(first),
      title: 'Volunteer card · ' + (first ? 'Calculation first' : 'Summary first') + ' (PDF)' }) + '</li>').join('')}</ul>
    <p>Enter group totals in Excel to compare choices by display order. Leave out names and personal details.</p>
    ${linkMarkup(explanationTallyFile())}
    ${linkMarkup(preferencesFile())}
    ${paragraphs([preferenceStudy.credit])}${linkList(preferenceSources)}</details>`;
}

function dividendMarkup() {
  const rows = [...dividendAreas, dividendCity].map(row =>
    `<tr><th scope="row">${escapeHtml(row.name)}</th><td>${dividendShare(row)}</td><td>${row.dividends.toLocaleString('en-US')} of ${row.returns.toLocaleString('en-US')}</td></tr>`).join('');
  return `<details class="flow-dividends"><summary>${escapeHtml(dividendNotes.title)}</summary>
    ${paragraphs([dividendSummary(), dividendNotes.period])}
    <table><caption>Returns reporting dividends by borough</caption>
      <thead><tr><th scope="col">Area</th><th scope="col">Share</th><th scope="col">Returns</th></tr></thead>
      <tbody>${rows}</tbody></table>
    ${paragraphs([dividendNotes.method, dividendNotes.scope, dividendNotes.test])}
    ${linkMarkup({ title: 'See how two funds handle dividends', url: '#fi-purification' })}
    ${linkList([dividendFile(), { ...marketEvidenceFile, title: 'Borough data (Excel)' }, ...dividendSources])}</details>`;
}

function fundCheckMarkup() {
  const rows = assetComparison.map(row =>
    `<tr><th scope="row">${row.year}</th><td>${row.balance}</td><td>${row.share}</td></tr>`).join('');
  const examples = fundHoldings.rows.map(row =>
    `<tr><th scope="row">${escapeHtml(row.company)}</th><td>${row.spus}</td><td>${row.hlal}</td></tr>`).join('');
  return `<details class="flow-plan-assets flow-fund-holdings"><summary id="fi-plan-assets">${escapeHtml(planAssetInfo.title)}</summary>
    ${paragraphs([assetReading.summary, planAssetInfo.scope])}
    <table><caption>${escapeHtml(assetReading.caption)}</caption>
      <thead><tr><th scope="col">Year</th><th scope="col">Balance</th><th scope="col">Share</th></tr></thead>
      <tbody>${rows}</tbody></table>
    ${paragraphs([assetReading.note, planAssetInfo.limit])}${linkList(planAssetSources)}
    <h3>${escapeHtml(nycIndexProfile.title)}</h3>
    ${paragraphs([nycIndexProfile.period, nycIndexProfile.description, nycIndexReading.holdings, nycIndexProfile.note])}
    ${linkList([nycIndexProfile.source])}
    <h3>Can they spot the overlap?</h3>
    ${paragraphs([assetReading.example])}
    <table><caption>${escapeHtml(fundHoldings.period)}</caption>
      <thead><tr><th scope="col">Company</th><th scope="col">SPUS</th><th scope="col">HLAL</th></tr></thead>
      <tbody>${examples}</tbody></table>
    ${paragraphs([nycIndexReading.question, assetReading.question])}
    <details><summary>Show answer</summary>
      ${paragraphs(['SPUS held ' + fundHoldings.combined.spus + ' and HLAL held ' + fundHoldings.combined.hlal + '.', fundHoldings.note, nycIndexReading.answer, assetReading.check])}
    </details>
    ${linkList([...fundHoldings.sources, fundCheckFile, { ...marketEvidenceFile, title: 'Plan and fund data (Excel)' }])}</details>`;
}

function bankAccessMarkup() {
  const rows = [...bankAccessReport.boroughs, bankAccessReport.city].map(row =>
    `<tr><th scope="row">${escapeHtml(row.name)}</th><td>${row.percent.toFixed(1)}%</td><td>${row.households.toLocaleString('en-US')}</td></tr>`).join('');
  return `<details class="flow-bank-access"><summary>${escapeHtml(bankAccessNotes.title)}</summary>
    ${paragraphs([bankAccessSummary(), bankAccessNotes.scope])}
    <table><caption>Households without a bank account · 2023</caption>
      <thead><tr><th scope="col">Area</th><th scope="col">Share</th><th scope="col">Count</th></tr></thead>
      <tbody>${rows}</tbody></table>
    ${paragraphs([bankAccessNotes.rounding])}${linkMarkup(bankAccessReport)}
    <table><caption>${escapeHtml(bankingExperience.title)} · U.S. adults · 2022</caption>
      <thead><tr><th scope="col">Group</th><th scope="col">Share</th><th scope="col">Sample</th></tr></thead>
      <tbody>${bankingExperience.points.map(row => `<tr><th scope="row">${escapeHtml(row.label)}</th><td>${row.share}%</td><td>${row.sample.toLocaleString('en-US')}</td></tr>`).join('')}</tbody></table>
    ${paragraphs([bankingExperience.examples, bankingExperience.method, bankingExperience.limit])}
    ${linkList(bankingExperience.sources)}${paragraphs([bankAccessNotes.test])}</details>`;
}

function demandEvidenceMarkup() {
  const forum = forumBenchmarks[0];
  const forumRows = forumBenchmarks.map(series =>
    `<tr><th scope="row">${escapeHtml(series.title)}</th>${series.points.map(p => `<td>${p.value}</td>`).join('')}</tr>`).join('');
  const comparisons = `<details class="flow-market-study"><summary>New York investors and industry events</summary>
    <table><caption>${escapeHtml(ownershipBenchmark.title)} · ${escapeHtml(ownershipBenchmark.period)}</caption>
    <thead><tr><th scope="col">Area</th><th scope="col">Share</th></tr></thead>
    <tbody>${ownershipBenchmark.points.map(row => `<tr><th scope="row">${escapeHtml(row.label)}</th><td>${row.value}%</td></tr>`).join('')}</tbody></table>
    ${paragraphs([ownershipBenchmark.scope, ownershipBenchmark.note])}${linkList(ownershipBenchmark.sources)}
    <table><caption>${escapeHtml(forum.scope)}</caption>
    <thead><tr><th scope="col">Forum activity</th>${forum.points.map(p => `<th scope="col">${p.label}</th>`).join('')}</tr></thead>
    <tbody>${forumRows}</tbody></table>
    ${paragraphs([forum.note])}${linkList(forum.sources)}</details>
    <details class="flow-market-study"><summary>Musaffa customers, revenue and costs worldwide</summary>
    <table><caption>${escapeHtml(payingCustomers.title)} · ${escapeHtml(payingCustomers.scope)}</caption>
    <thead><tr><th scope="col">Filing</th><th scope="col">Customers</th></tr></thead>
    <tbody>${payingCustomers.points.map(row => `<tr><th scope="row">${escapeHtml(row.label)}</th><td>Over ${row.value.toLocaleString('en-US')}</td></tr>`).join('')}</tbody></table>
    ${paragraphs([payingCustomers.note])}${linkList(payingCustomers.sources)}
    <table><caption>Musaffa subscription revenue and costs · Audited USD · ${escapeHtml(subscriptionRevenue.scope)}</caption>
    <thead><tr><th scope="col">Year end</th>${subscriptionEconomics.rows.map(row => `<th scope="col">${row.year}</th>`).join('')}</tr></thead>
    <tbody>${subscriptionLines.map(line =>
      `<tr><th scope="row">${escapeHtml(line.label)}</th>${subscriptionEconomics.rows.map(row =>
        `<td>${subscriptionUsd(row[line.key])}</td>`).join('')}</tr>`).join('')}</tbody></table>
    ${paragraphs([subscriptionRevenue.note, subscriptionEconomics.test])}${linkList(subscriptionRevenue.sources)}</details>`;
  const groups = investingEvidence.map(group => {
    const findings = group.findings.map(finding => `<li><h4>${escapeHtml(finding.title)}</h4>
      ${paragraphs([finding.period, finding.finding, finding.question])}
      ${linkList(finding.sources)}</li>`).join('\n');
    return `<details class="flow-demand-group"><summary><h3>${escapeHtml(group.title)}
      <small>${group.findings.length} ${group.findings.length === 1 ? 'finding' : 'findings'}</small></h3></summary>
      <ul>${findings}</ul></details>`;
  }).join('\n');
  return groups + preferenceMarkup() + dividendMarkup() + bankAccessMarkup() + fundCheckMarkup() + comparisons;
}

function sectionMarkup(sections: NonNullable<ResearchContent['sections']>) {
  const nav = sections.map(section => linkMarkup({ title: section.label, url: '#' + section.id })).join('\n');
  const content = sections.map(section => {
    const id = escapeHtml(section.id);
    return `<section aria-labelledby="${id}"><h2 id="${id}" tabindex="-1">${escapeHtml(section.heading)}</h2>
      ${section.id === 'fi-checks' ? cashSettingsMarkup() + dividendPurificationMarkup() : ''}
      ${section.action ? linkMarkup(section.action) : ''}
      ${paragraphs(section.details)}
      ${section.id === 'fi-products' ? annualCostMarkup() + fundHoldingsMarkup() + investingProductsMarkup() : ''}
      ${section.id === 'fi-demand' ? demandEvidenceMarkup() : ''}
      ${section.sources.length ? linkList(section.sources) : ''}</section>`;
  });
  return '<nav class="flow-guide-nav" aria-label="In this guide">' + nav + '</nav>\n' + screeningExampleMarkup() + '\n' + content.join('\n');
}

function replaceTemplate(html: string, token: RegExp, replacement: string) {
  if (!token.test(html)) throw new Error('NYC research pages could not find an HTML template field: ' + token);
  return html.replace(token, () => replacement);
}

function cityBuyersMarkup() {
  const number = new Intl.NumberFormat('en-US');
  const rows = procurementReport.categories.map(row => `<tr><th scope="row">${escapeHtml(row.name)}</th>
    <td>${number.format(row.count)}</td><td>${escapeHtml(row.value)}<br><small>${escapeHtml(row.share)}</small></td></tr>`);
  return `<table class="flow-city-buyer-table">
    <caption>FY 2026 procurement by category</caption>
    <thead><tr><th scope="col">Category</th><th scope="col">Transactions</th><th scope="col">Awarded value</th></tr></thead>
    <tbody>${rows.join('\n')}</tbody>
  </table>
  <p>${escapeHtml(procurementReport.note)}</p>
  <section aria-labelledby="flow-goods-buyer-heading">
    <h2 id="flow-goods-buyer-heading">${escapeHtml(goodsBuyerExample.title)}</h2>
    ${paragraphs([goodsBuyerExample.reading, goodsBuyerExample.action])}
    ${linkList(goodsBuyerExample.sources)}
  </section>
  <details><summary>${escapeHtml(schoolFoodExample.title)}</summary>
    ${paragraphs([schoolFoodExample.period, schoolFoodExample.reading, schoolFoodExample.action])}
    <p><strong>${escapeHtml(summerHalalMeals.title)}</strong> · ${escapeHtml(summerHalalMeals.period)}</p>
    <p>${summerHalalMeals.total} listed summer halal meal locations citywide. ${escapeHtml(summerHalalMeals.limit)}</p>
    <p>${escapeHtml(summerHalalMeals.supplierCheck)}</p>
    <p>${linkMarkup(summerHalalMealsLink)}</p>
    <p><strong>${escapeHtml(schoolMealRequests.title)}</strong></p>
    ${paragraphs([schoolMealRequests.reading, schoolMealRequests.action])}
    ${linkList([schoolFoodExample.source, ...summerHalalMeals.sources, schoolMealRequests.report, schoolMealRequests.source])}
  </details>
  <section aria-labelledby="flow-buyer-tools-heading">
    <h2 id="flow-buyer-tools-heading">Check current opportunities and payments</h2>
    ${linkList(buyerTools.map(tool => tool.source))}
  </section>`;
}

export function renderGlobeLanding(template: string) {
  const styles = `<style>
    ${regionDownloadStyles}
    .flow-native-globe details { margin:1rem auto 0; max-width:36rem; }
    .flow-native-globe details summary { cursor:pointer; line-height:44px; color:var(--accent); }
    .flow-native-globe { --ink:#f2f3e8; --muted:#becdc2; --accent:#d9e6aa; --panel:#10221e; --line:#546d60; min-height:100svh; box-sizing:border-box; padding:0 clamp(20px,5vw,80px) 2rem; color:var(--ink); background:radial-gradient(ellipse at 58% 46%,#173a36,transparent 57%),radial-gradient(ellipse at 12% 11%,#283025,transparent 42%),#081513; font:1rem/1.5 system-ui,sans-serif; }
    .flow-native-globe header { display:flex; justify-content:space-between; align-items:center; padding-block:clamp(7px,1.35vw,18px); border-bottom:1px solid #becdc243; }
    .flow-native-globe header a { display:inline-flex; align-items:center; min-height:44px; color:var(--muted); font-size:.9rem; text-decoration:none; }
    .flow-native-globe header a:hover { text-decoration:underline; text-underline-offset:.24em; }
    .flow-native-globe header .flow-native-brand { color:var(--ink); font-size:1.75rem; font-weight:750; letter-spacing:-.095em; }
    .flow-native-brand span { color:var(--accent); }
    .flow-native-globe header div { display:flex; flex-wrap:wrap; justify-content:end; column-gap:clamp(15px,3vw,32px); font-weight:600; }
    .flow-native-globe header div a:first-child { color:var(--accent); }
    .flow-native-globe section { display:grid; place-items:start center; gap:1rem; padding-block:clamp(21px,3.6vw,52px) 1.5rem; }
    .flow-native-globe section div { justify-self:start; }
    .flow-native-globe h1 { margin:0; font:normal clamp(2.8rem,5.8vw,5.7rem)/.99 Georgia,serif; letter-spacing:-.065em; }
    .flow-native-globe p { margin:.85rem 0 0; max-width:32ch; color:var(--muted); font-size:clamp(.92rem,1.25vw,1.04rem); line-height:1.55; }
    .flow-native-globe section a { display:inline-flex; align-items:center; min-height:44px; margin-top:.35rem; color:var(--accent); font-size:.95rem; font-weight:600; text-decoration:underline; text-underline-offset:.24em; }
    .flow-native-globe img { width:min(76vw,48svh,29rem); height:auto; border-radius:50%; }
    .flow-native-globe nav { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,9.5rem),1fr)); gap:.5rem; margin-inline:auto; max-width:72rem; }
    .flow-native-globe nav a { display:flex; align-items:center; min-height:46px; padding:0 .7rem; color:inherit; background:var(--panel); border:1px solid var(--line); border-radius:.5rem; text-decoration:none; }
    .flow-native-globe nav a:hover { color:var(--accent); text-decoration:underline; text-underline-offset:.24em; }
    .flow-native-globe :is(a, summary):focus-visible { outline:3px solid var(--accent); outline-offset:3px; }
    @media (min-width:801px) { .flow-native-globe section { grid-template-columns:1fr 1.4fr; align-items:center; } }
  </style>`;
  const cities = releasedCities.map(city => linkMarkup({ title: city.name, url: cityHubPath(city.id) })).join('\n');
  const body = `<main class="flow-native-globe" aria-labelledby="flow-globe-heading">
    <header><a class="flow-native-brand" href="/" aria-label="Flow home">flow<span aria-hidden="true">.</span></a><div><a href="/pricing">Compare cities</a><a href="/pricing#plans">Pricing</a></div></header>
    <section>
      <div><h1 id="flow-globe-heading">Choose a city</h1><p>Explore local market research and 90-day launch plans.</p>
        <a href="#gl-research-downloads">Skip to regional downloads</a>
      </div>
      <img src="/globe/world-poster.webp" width="512" height="512" alt="" />
    </section>
    <nav aria-label="Browse cities">${cities}</nav>
    <details><summary id="gl-research-downloads">Download research</summary>${regionDownloadMarkup()}</details>
  </main>`;
  const html = replaceTemplate(template, /<\/head>/i, styles + '\n  </head>');
  return replaceTemplate(html, /<div\s+id=["']root["']\s*>\s*<\/div>/i, '<div id="root">' + body + '</div>');
}

export function renderCityHubPage(template: string, id: string) {
  const page = getCityHubMetadata(cityHubPath(id));
  if (!page) return template;
  const tags = getNycResearchHeadTags(page).slice(1).map(({ tag, keyAttribute, key, valueAttribute, value }) =>
    `<${tag} ${keyAttribute}="${key}" ${valueAttribute}="${escapeHtml(value)}" />`).join('\n');
  let html = replaceTemplate(template, /<title>[^<]*<\/title>/i, '<title>' + escapeHtml(page.title) + '</title>');
  html = replaceTemplate(html, /<meta\b[^>]*\bname=["']description["'][^>]*>/i, `<meta name="description" content="${escapeHtml(page.description)}" />`);
  html = replaceTemplate(html, /<\/head>/i, tags + '\n<style>' + cityHubStyles + '</style>\n  </head>');
  return replaceTemplate(html, /<div\s+id=["']root["']\s*>\s*<\/div>/i, '<div id="root">' + cityHubMarkup(id) + '</div>');
}

export function renderNycResearchPage(template: string, page: ResearchPage) {
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const paidPilotBorough = readPaidPilotBorough(page.path);
  const isInvestingGuide = page.path === '/nyc/investing';
  const isScreeningPilot = page.path === screeningPilotPath() || Boolean(page.screeningBorough);
  const [, ...shareTags] = getNycResearchHeadTags(page);
  const shareMarkup = shareTags.map(({ tag, keyAttribute, key, valueAttribute, value }) =>
    `<${tag} ${keyAttribute}="${key}" ${valueAttribute}="${escapeHtml(value)}" />`,
  ).join('\n    ');
  const social = `
    ${shareMarkup}
    <style>
      .flow-research-document { max-width: 48rem; margin: auto; padding: 1.5rem 1rem 3rem; line-height: 1.6; }
      .flow-research-document nav { display: flex; flex-wrap: wrap; gap: .75rem 1.25rem; }
      .flow-guide-nav a, .flow-brief-download a, .flow-screening-card-links a, .flow-industry-buyer a, :is(.flow-borough-plans, .flow-atlas-notes) a[download] { display: inline-flex; align-items: center; min-height: 44px; }
      .flow-research-document :is(.flow-borough-choices, .flow-industry-choices) ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr)); width: 100%; gap: .5rem; padding: 0; list-style: none; }
      .flow-research-document :is(.flow-borough-choices, .flow-industry-choices) a { display: block; min-height: 44px; padding: .5rem .75rem; border: 1px solid #ccdad1; border-radius: .4rem; text-decoration: none; }
      :is(.flow-borough-choices, .flow-industry-choices) a:focus-visible { outline: 2px solid #254735; outline-offset: 2px; }
      :is(.flow-borough-choices, .flow-industry-choices) strong { text-decoration: underline; text-underline-offset: .2em; }
      :is(.flow-borough-choices, .flow-industry-choices) small { display: block; }
      .flow-brief-download a { font-weight: 650; }
      .flow-research-document h1 { margin: 1rem 0; font-size: clamp(1.8rem, 5vw, 2.6rem); line-height: 1.15; font-weight: 650; }
      .flow-research-document h2 { margin-top: 1.25rem; font-size: 1.25rem; font-weight: 650; }
      .flow-research-document h2[id] { scroll-margin-top: .75rem; }
      .flow-research-document p { margin: .75rem 0; }
      .flow-research-document ul { padding-left: 1.5rem; list-style-type: disc; }
      .flow-research-document a { text-decoration: underline; text-underline-offset: .2em; }
      .flow-research-document summary { cursor: pointer; padding-block: .55rem; }
      .flow-screening-offer summary { min-height: 44px; font-weight: 650; }
      .flow-screening-offer dt { font-weight: 650; }
      .flow-screening-offer dd { margin: 0 0 .5rem; }
      .flow-screening-chart { margin: 1rem 0; padding: 1rem; background: #eef4eb; border-radius: .6rem; }
      .flow-screening-chart div { display: grid; grid-template-columns: 1fr auto; margin-top: .6rem; font-variant-numeric: tabular-nums; }
      .flow-screening-chart meter { grid-area: 2 / 1 / 3 / -1; width: 100%; }
      :is(.flow-borough-plans, .flow-atlas-notes, .flow-paid-pilot-locations) summary { min-height: 44px; font-weight: 650; }
      ${isInvestingGuide ? `.flow-borough-downloads { border-block: 1px solid #ccdad1; margin-block: 1rem; }
      .flow-borough-downloads summary { min-height: 44px; font-weight: 650; }
      .flow-borough-downloads ul { list-style: none; padding: 0; margin: 0; }
      .flow-borough-downloads li { display: flex; flex-wrap: wrap; align-items: center; column-gap: .75rem; border-top: 1px solid #ccdad1; }
      .flow-borough-downloads strong { flex: 1 1 6rem; overflow-wrap: anywhere; }
      .flow-borough-downloads a { display: inline-flex; align-items: center; justify-content: center; min-width: 44px; min-height: 44px; }
      .flow-borough-downloads :focus-visible { outline: 2px solid #254735; outline-offset: 2px; }` : ''}
      .flow-paid-pilot-locations [aria-current="page"] { font-weight: 650; }
      .flow-atlas-notes details { margin-inline-start: .75rem; }
      .flow-demand-group { border-bottom: 1px solid #ccdad1; }
      :is(.flow-preferences, .flow-dividends, .flow-bank-access, .flow-market-study) summary { min-height: 44px; font-weight: 650; cursor: pointer; }
      .flow-demand-group summary { min-height: 44px; }
      .flow-demand-group summary h3 { display: inline; font-weight: 650; }
      .flow-demand-group summary small { margin-inline-start: .35rem; font-weight: 400; }
      .flow-annual-costs { margin-block: 1rem; }
      .flow-investing-product { border-bottom: 1px solid #ccdad1; }
      .flow-investing-product summary { min-height: 44px; font-weight: 650; }
      .flow-annual-costs summary { font-weight: 650; scroll-margin-top: .75rem; }
      .flow-annual-balance { margin-inline-start: .75rem; }
      .flow-research-document .flow-annual-rows { list-style: none; padding: 0; overflow-wrap: anywhere; }
      .flow-annual-rows > li { margin-block: .75rem 1rem; }
      .flow-annual-rows > li p { margin-block: .25rem; }
      .flow-annual-rows a { display: inline-block; min-height: 40px; align-content: center; }
      .flow-screening-example { margin-block: 1rem; }
      :is(.flow-screening-example, .flow-cash-settings) summary { min-height: 44px; font-weight: 650; }
      #fi-example { padding-inline-start: .75rem; scroll-margin-top: .75rem; }
      :is(.flow-screening-view, .flow-cash-settings) dl > div + div { margin-block-start: .55rem; }
      :is(.flow-screening-view, .flow-cash-settings) dd { margin-inline-start: 0; }
      :is(.flow-screening-view, .flow-cash-settings) a[download] { display: inline-flex; align-items: center; min-height: 44px; }
      :is(.flow-business-dynamics,.flow-jobs-trend,.flow-nonemployers,.flow-industry-sheets) summary { min-height: 44px; font-weight: 650; }
      .flow-industry-sheets a { display: inline-flex; align-items: center; min-height: 44px; }
      :is(.flow-business-dynamics,.flow-jobs-trend,.flow-nonemployers) table { width: 100%; table-layout: fixed; border-collapse: collapse; font-variant-numeric: tabular-nums; }
      :is(.flow-business-dynamics,.flow-jobs-trend,.flow-nonemployers) :is(th,td) { padding: .45rem; border-bottom: 1px solid #ccdad1; text-align: right; overflow-wrap: anywhere; }
      :is(.flow-business-dynamics,.flow-jobs-trend,.flow-nonemployers) :is(th:first-child,caption) { text-align: left; }
      .flow-nonemployers :is(th,td) { padding-inline: .25rem; vertical-align: top; }
      .flow-nonemployers thead th:last-child { width: 44%; }
      .flow-nonemployers td small { display: block; }
      .flow-city-buyer-table { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: .9rem; font-variant-numeric: tabular-nums; }
      .flow-city-buyer-table caption { margin-top: 1rem; font-weight: 650; text-align: left; }
      .flow-city-buyer-table :is(th,td) { padding: .35rem; border-bottom: 1px solid #ccdad1; overflow-wrap: anywhere; text-align: right; vertical-align: top; }
      .flow-city-buyer-table th:first-child { width: 44%; text-align: left; }
      .flow-fund-holdings summary { min-height: 44px; align-content: center; }
      .flow-fund-holdings table { width: 100%; max-width: 36rem; border-collapse: collapse; font-variant-numeric: tabular-nums; }
      .flow-fund-holdings caption { text-align: left; margin-block: .75rem; }
      .flow-fund-holdings :is(th, td) { padding: .45rem .35rem; border-bottom: 1px solid #ccdad1; text-align: right; }
      .flow-fund-holdings tr > :first-child { text-align: left; }
      .flow-summer-halal-meals summary { min-height: 44px; align-content: center; font-weight: 650; }
      .flow-summer-halal-meals table { width: 100%; max-width: 30rem; border-collapse: collapse; font-variant-numeric: tabular-nums; }
      .flow-summer-halal-meals caption { text-align: left; margin-block: .5rem; }
      .flow-summer-halal-meals :is(th, td) { padding: .3rem .35rem; border-bottom: 1px solid #ccdad1; text-align: right; }
      .flow-summer-halal-meals tr > :first-child { text-align: left; }
    </style>`;
  const body = `<main class="flow-research-document" aria-labelledby="flow-research-heading">
    <nav aria-label="New York research">${hubs.map(hub => linkMarkup({ title: hub.heading, url: hub.path }, hub.path === page.path)).join('\n')}</nav>
    <h1 id="flow-research-heading">${escapeHtml(page.heading)}</h1>
    ${page.briefDownload ? '<p class="flow-brief-download">' + linkMarkup(page.briefDownload) + '</p>' : ''}
    ${page.industrySheets ? '<details class="flow-industry-sheets"><summary>Download borough tables in Excel</summary>' + linkList(page.industrySheets) + '</details>' : ''}
    ${isScreeningPilot ? localizedScreeningCardLinks(page.screeningBorough) : ''}
    <p>${isInvestingGuide ? escapeHtml(nycInvestingTakeaway) : description}</p>
    ${isScreeningPilot ? screeningPromptMarkup(page.screeningBorough) : ''}
    ${page.path === atlasBasePath ? summerHalalMealsMarkup() + atlasWorkbookMarkup() + boroughNoteDownloadsMarkup() + boroughPlanDownloadsMarkup() : ''}
    ${page.path === paidPilotPath || paidPilotBorough ? paidPilotStartMarkup(page.path, paidPilotBorough) : ''}
    ${paragraphs(page.details)}
    ${page.path === industryDirectoryPath ? industryDirectoryMarkup() : ''}
    ${page.path === buyerBriefPath ? cityBuyersMarkup() : ''}
    ${page.jobsTrend ? jobsTrendMarkup(page.jobsTrend) : ''}
    ${page.businessDynamics ? employerDynamicsMarkup(page.businessDynamics) : ''}
    ${page.nonemployer ? nonemployerMarkup(page.nonemployer) : ''}
    ${page.links ? '<h2>' + escapeHtml(page.linksHeading ?? 'Industries') + '</h2>' + linkList(page.links) : ''}
    ${isInvestingGuide ? boroughInvestingDownloadsMarkup() : ''}
    ${page.sections ? sectionMarkup(page.sections) : ''}
    ${page.boroughPlan ? boroughSnapshotMarkup(page.path) + boroughPlanMarkup(page.boroughPlan) : ''}
    ${page.path === boroughInvestingPlansPath ? boroughPlanChooserMarkup() : ''}
    ${page.sources.length ? '<h2>Primary sources</h2>\n' + linkList(page.sources) : ''}
    ${page.disclosure ? `<details><summary>${escapeHtml(page.disclosure.title)}</summary>
      ${paragraphs(page.disclosure.details)}
      ${linkList(page.disclosure.sources)}</details>` : ''}
  </main>`;

  let html = replaceTemplate(template, /<title>[^<]*<\/title>/i, '<title>' + title + '</title>');
  html = replaceTemplate(html, /<meta\b[^>]*\bname=["']description["'][^>]*>/i, `<meta name="description" content="${description}" />`);
  html = replaceTemplate(html, /<\/head>/i, social + '\n  </head>');
  return replaceTemplate(html, /<div\s+id=["']root["']\s*>\s*<\/div>/i, '<div id="root">' + body + '</div>');
}

export function nycResearchHtml(): Plugin {
  const newYork = GLOBE_CITIES.find(city => city.id === 'new-york');
  if (!newYork) throw new Error('The public NYC checklist requires the New York market.');
  const starterPlan = buildActionPlan(newYork, allIndustriesOption.id, allIndustriesOption.label);
  const documents = new Map(nycResearchPages.map(page => [page.path, { page, fileName: page.path.slice(1) + '/index.html' }]));
  const cityDocuments = new Map(releasedCities.map(({ id }) => [cityHubPath(id), { id, fileName: cityHubPath(id).slice(1) + '/index.html' }]));
  const standaloneFiles = new Map([
    [nycStarterChecklist.textPath, { source: formatActionPlan(starterPlan), contentType: 'text/plain; charset=utf-8' }],
    ...releasedCities.map(({ id }) => [cityHubBriefPath(id), {
      source: cityHubDownload(id), contentType: 'text/plain; charset=utf-8',
    }] as const),
    ...screeningCardLanguages.flatMap(language => pilotLocations.map(borough => [screeningFieldCardFor(borough, language).path, {
      source: renderScreeningFieldCard(borough, language), contentType: 'text/html; charset=utf-8',
    }] as const)),
    ...pilotLocations.map(borough => [paidPilotRoute(borough).worksheetPath, {
      source: formatPaidPilotWorksheet(borough), contentType: 'text/plain; charset=utf-8',
    }] as const),
    [investingResearchDownloadPath, { source: investingResearchText(), contentType: 'text/plain; charset=utf-8' }],
    [cashSettings.downloadPath, { source: formatCashSettings(), contentType: 'text/plain; charset=utf-8' }],
    [buyerBriefDownloadPath, { source: procurementNotes().join('\n'), contentType: 'text/plain; charset=utf-8' }],
    [atlasDownload.path, { source: formatNYCAtlasBrief(), contentType: 'text/plain; charset=utf-8' }],
    ...boroughGeography.flatMap(({ id }) => atlasLayers.map(layer => [boroughNoteDownload(id, layer).path, {
      source: formatBoroughBrief(id, layer), contentType: 'text/plain; charset=utf-8',
    }] as const)),
    ...boroughPlanDownloads.map(({ plan, url }) => [url, {
      source: formatActionPlan(plan, []), contentType: 'text/plain; charset=utf-8',
    }] as const),
    ...screeningExampleViews.map(view => [screeningExampleDownloadPath(view), {
      source: formatScreeningExample(view), contentType: 'text/plain; charset=utf-8',
    }] as const),
    ...NYC_SECTORS.map(({ code }) => [industryBriefDownloadPath(code), {
      source: formatNYCSectorBrief(code), contentType: 'text/plain; charset=utf-8',
    }] as const),
  ]);
  const companionPdfs = new Map<string, string>();
  for (const [path, file] of standaloneFiles) {
    if (path.endsWith('.txt') && !path.startsWith('/cities/')) companionPdfs.set(path.replace(/\.txt$/, '.pdf'), file.source);
  }
  const investingPdfPath = investingResearchDownloadPath.replace(/\.txt$/, '.pdf');
  const industryPdfs = new Map<string, NYCSectorBrief>();
  const investingFiles = new Map<string, { contentType: string; render: () => Promise<Uint8Array> }>();
  for (const page of nycResearchPages) {
    if (!page.industrySheets || !page.jobsTrend) continue;
    const brief = getNYCSectorBrief(page.jobsTrend.sector);
    if (!brief) throw new Error('Missing industry workbook data for ' + page.path);
    industryPdfs.set(industryPdfFile(brief.code).url, brief);
    for (const { url, measure } of page.industrySheets) {
      investingFiles.set(url, {
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        async render() {
          const { industryWorkbook } = await import('../src/features/nyc/industryWorkbook.ts');
          const { buildSelectionWorkbook } = await import('../src/lib/selectionWorkbook.ts');
          return buildSelectionWorkbook(industryWorkbook(brief, measure));
        },
      });
    }
  }
  for (const calculationFirst of [false, true]) {
    investingFiles.set(comparisonCardFile(calculationFirst).url, {
      contentType: 'application/pdf',
      async render() {
        const { comparisonCardPdf } = await import('../src/features/entry/screeningExamplePdf.ts');
        return comparisonCardPdf(calculationFirst);
      },
    });
  }
  for (const borough of pilotLocations) {
    investingFiles.set(screeningTallyFile(borough).url, {
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      async render() {
        const { screeningWorkbook } = await import('../src/features/pilot/pilotWorkbooks.ts');
        const { buildSelectionWorkbook } = await import('../src/lib/selectionWorkbook.ts');
        return buildSelectionWorkbook(screeningWorkbook(freshTally(), borough));
      },
    });
    investingFiles.set(explanationTallyFile(borough).url, {
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      async render() {
        const { explanationTallyWorkbook } = await import('../src/features/entry/explanationTallyWorkbook.ts');
        const { buildSelectionWorkbook } = await import('../src/lib/selectionWorkbook.ts');
        return buildSelectionWorkbook(explanationTallyWorkbook(borough));
      },
    });
    investingFiles.set(paidPilotExcel(borough).url, {
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      async render() {
        const { paidPilotWorkbook } = await import('../src/features/pilot/pilotWorkbooks.ts');
        const { buildSelectionWorkbook } = await import('../src/lib/selectionWorkbook.ts');
        return buildSelectionWorkbook(paidPilotWorkbook({ A: {}, B: {} }, borough));
      },
    });
    investingFiles.set(dividendFile(borough).url, {
      contentType: 'application/pdf',
      async render() {
        const { dividendPdf } = await import('../src/features/nyc/dividendPdf.ts');
        return dividendPdf(borough);
      },
    });
    investingFiles.set(preferencesFile(borough).url, {
      contentType: 'application/pdf',
      async render() {
        const { investingPreferencesPdf } = await import('../src/features/entry/investingPreferencesPdf.ts');
        return investingPreferencesPdf(borough);
      },
    });
    if (borough) investingFiles.set(investingGuideFile(borough).url, {
      contentType: 'application/pdf',
      async render() {
        const { textReportPdf } = await import('../src/lib/textReportPdf.ts');
        return textReportPdf(investingDocument(undefined, defaultAnnualBalance, undefined, borough));
      },
    });
    investingFiles.set(kitIndexPath(borough), {
      contentType: 'application/pdf',
      async render() {
        const { investingKitIndexPdf } = await import('../src/features/entry/investingKitIndexPdf.ts');
        return investingKitIndexPdf(borough);
      },
    });
    investingFiles.set(marketBriefFile(borough).url, {
      contentType: 'application/pdf',
      async render() {
        const { investingMarketBriefPdf } = await import('../src/features/entry/investingMarketBriefPdf.ts');
        return investingMarketBriefPdf(screeningPilotPath(borough));
      },
    });
  }
  for (const layer of atlasLayers) {
    investingFiles.set(atlasWorkbookFile(layer).path, {
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      async render() {
        const { boroughComparisonWorkbook } = await import('../src/features/nyc/boroughComparisonWorkbook.ts');
        const { buildSelectionWorkbook } = await import('../src/lib/selectionWorkbook.ts');
        return buildSelectionWorkbook(boroughComparisonWorkbook(layer));
      },
    });
  }
  for (const { url, path, plan } of boroughPlanDownloads) {
    investingFiles.set(url.replace(/\.txt$/, '.xlsx'), {
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      async render() {
        const { actionPlanWorkbook } = await import('../src/features/entry/actionPlanWorkbook.ts');
        const { buildSelectionWorkbook } = await import('../src/lib/selectionWorkbook.ts');
        return buildSelectionWorkbook(actionPlanWorkbook(plan, [], 'https://flowworkshop.vercel.app' + path));
      },
    });
  }
  for (const shares of exampleShares) {
    const [pdf, workbook] = paymentFiles(shares);
    investingFiles.set(pdf.url, {
      contentType: 'application/pdf',
      async render() {
        const { historicalPaymentsPdf } = await import('../src/features/entry/historicalPaymentsPdf.ts');
        return historicalPaymentsPdf(shares);
      },
    });
    investingFiles.set(workbook.url, {
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      async render() {
        const { historicalPaymentsWorkbook } = await import('../src/features/entry/historicalPaymentsWorkbook.ts');
        const { buildSelectionWorkbook } = await import('../src/lib/selectionWorkbook.ts');
        return buildSelectionWorkbook(historicalPaymentsWorkbook(shares));
      },
    });
  }
  investingFiles.set(annualCostsPath, {
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    async render() {
      const { investingCostWorkbook } = await import('../src/features/entry/investingCostWorkbook.ts');
      const { buildSelectionWorkbook } = await import('../src/lib/selectionWorkbook.ts');
      return buildSelectionWorkbook(investingCostWorkbook('all', defaultAnnualBalance));
    },
  });
  investingFiles.set(monthlyScreeningFiles[0].url, {
    contentType: 'application/pdf',
    async render() {
      const { screeningPricesPdf } = await import('../src/features/nyc/screeningPricesPdf.ts');
      return screeningPricesPdf();
    },
  });
  investingFiles.set(monthlyScreeningFiles[1].url, {
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    async render() {
      const { screeningPricesWorkbook } = await import('../src/features/nyc/screeningPricesWorkbook.ts');
      const { buildSelectionWorkbook } = await import('../src/lib/selectionWorkbook.ts');
      return buildSelectionWorkbook(screeningPricesWorkbook());
    },
  });
  investingFiles.set(fundCheckFile.url, {
    contentType: 'application/pdf',
    async render() {
      const { fundCheckPdf } = await import('../src/features/nyc/fundCheckPdf.ts');
      return fundCheckPdf();
    },
  });
  investingFiles.set(marketEvidenceFile.url, {
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    async render() {
      const { investingBenchmarksWorkbook } = await import('../src/features/entry/investingBenchmarksWorkbook.ts');
      const { buildSelectionWorkbook } = await import('../src/lib/selectionWorkbook.ts');
      return buildSelectionWorkbook(investingBenchmarksWorkbook());
    },
  });
  const fieldNotes = new Map(boroughGeography.flatMap(({ id }) => atlasLayers.map(layer =>
    [boroughNoteDownload(id, layer).path.replace(/\.txt$/, '.pdf'), { id, layer }] as const)));
  const paidWorksheets = new Map(pilotLocations.map(borough => [paidPilotSheetPdf(borough).url, borough]));
  async function renderResearchPdf(path: string, source: string) {
    if (paidWorksheets.has(path)) {
      const { paidPilotWorksheetPdf } = await import('../src/features/pilot/paidPilotWorksheetPdf.ts');
      return paidPilotWorksheetPdf(paidWorksheets.get(path));
    }
    const industry = industryPdfs.get(path);
    if (industry) {
      const { industryBriefPdf } = await import('../src/features/nyc/industryBriefPdf.ts');
      return industryBriefPdf(industry);
    }
    if (path === atlasDownload.path.replace(/\.txt$/, '.pdf')) {
      const { atlasMarketPdf } = await import('../src/features/nyc/atlasMarketPdf.ts');
      return atlasMarketPdf();
    }
    const note = fieldNotes.get(path);
    if (note) {
      const { boroughFieldPdf } = await import('../src/features/nyc/boroughFieldPdf.ts');
      return boroughFieldPdf(note.id, note.layer);
    }
    const sample = screeningExampleViews.find(view => screeningExamplePdfPath(view) === path);
    if (sample) {
      const { screeningExamplePdf } = await import('../src/features/entry/screeningExamplePdf.ts');
      return screeningExamplePdf(sample);
    }
    const { textReportPdf } = await import('../src/lib/textReportPdf.ts');
    const [title, ...body] = source.trim().split(/\r?\n/);
    const boroughPlan = boroughPlanDownloads.find(plan => plan.url.replace(/\.txt$/, '.pdf') === path);
    return textReportPdf({
      title: boroughPlan ? boroughPlan.name + ' halal investing plan' : title,
      subtitle: boroughPlan ? 'New York City · 90-day checklist · Blank copy' : 'New York City market research',
      lines: body,
      headings: [/^(?=.*[A-Z])[A-Z0-9 &(),/–-]{3,76}$/],
      ...(path === investingPdfPath && investingCostVisuals('all', defaultAnnualBalance, true)),
    });
  }
  const kits = new Map(pilotLocations.map(borough => [investingKitFile(borough).url, { borough }]));
  const printedCards = new Set(pilotLocations.flatMap(borough => screeningCardLanguages.map(language =>
    screeningFieldCardFor(borough, language).path.replace(/\.html$/, '.pdf'))));
  async function readBinary(path: string) {
    if (printedCards.has(path)) return readFile(new URL('../public' + path, import.meta.url));
    const file = investingFiles.get(path);
    if (file) return file.render();
    const source = companionPdfs.get(path);
    if (source) return renderResearchPdf(path, source);
    throw new Error('Missing research file ' + path);
  }
  return {
    name: 'flow-nyc-research-html',
    transformIndexHtml(html, { server, originalUrl }) {
      if (!server) return html;
      const path = originalUrl?.split('?', 1)[0].replace(/\/(?:index\.html)?$/, '') ?? '';
      const city = readCityHubPath(path);
      if (city) return renderCityHubPage(html, city);
      return path === '' ? renderGlobeLanding(html) : html;
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.method !== 'GET' && request.method !== 'HEAD') return next();
        const path = request.url?.split('?', 1)[0];
        if (!path) return next();
        const kit = kits.get(path);
        const marketFile = investingFiles.get(path);
        if (kit || marketFile || companionPdfs.has(path)) {
          const binary = kit ? buildInvestingKit(kit.borough, readBinary) : readBinary(path);
          void binary.then(bytes => {
            response.setHeader('Content-Type', kit ? 'application/zip' : marketFile?.contentType ?? 'application/pdf');
            response.setHeader('Content-Length', bytes.byteLength);
            response.end(request.method === 'HEAD' ? undefined : Buffer.from(bytes));
          }).catch(next);
          return;
        }
        const file = standaloneFiles.get(path);
        if (!file) return next();
        response.setHeader('Content-Type', file.contentType);
        response.setHeader('Content-Length', Buffer.byteLength(file.source));
        response.end(request.method === 'HEAD' ? undefined : file.source);
      });
    },
    configurePreviewServer(server) {
      const outDir = resolve(server.config.root, server.config.build.outDir);
      server.middlewares.use((request, response, next) => {
        if (request.method !== 'GET' && request.method !== 'HEAD') return next();
        const path = request.url?.split('?', 1)[0].replace(/\/$/, '');
        const entry = path && (documents.get(path) ?? cityDocuments.get(path));
        if (!entry) return next();

        // Vite's SPA fallback intercepts slashless directory requests before serving their index.
        void readFile(resolve(outDir, entry.fileName)).then(html => {
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.setHeader('Content-Length', html.length);
          response.end(request.method === 'HEAD' ? undefined : html);
        }).catch(next);
      });
    },
    generateBundle: {
      order: 'post',
      async handler(_options, bundle) {
        const index = bundle['index.html'];
        if (index?.type !== 'asset' || typeof index.source !== 'string') {
          throw new Error('Vite must produce the Flow index.html entry before generating NYC research pages.');
        }
        const template = index.source;
        index.source = renderGlobeLanding(template);
        for (const [path, { source }] of standaloneFiles) {
          this.emitFile({ type: 'asset', fileName: path.slice(1), source });
        }
        for (const { page, fileName } of documents.values()) {
          this.emitFile({
            type: 'asset',
            fileName,
            source: renderNycResearchPage(template, page),
          });
        }
        for (const { id, fileName } of cityDocuments.values()) {
          this.emitFile({ type: 'asset', fileName, source: renderCityHubPage(template, id) });
        }
        // Reuse the emitted files so each kit contains byte-for-byte copies of the individual downloads.
        const rendered = new Map<string, Uint8Array>();
        for (const path of [...companionPdfs.keys(), ...investingFiles.keys()]) {
          const source = await readBinary(path);
          rendered.set(path, source);
          this.emitFile({ type: 'asset', fileName: path.slice(1), source });
        }
        for (const [path, kit] of kits) {
          const source = await buildInvestingKit(kit.borough, async member => {
            if (printedCards.has(member)) return readBinary(member);
            const bytes = rendered.get(member);
            if (!bytes) throw new Error('Missing kit file ' + member);
            return bytes;
          });
          this.emitFile({ type: 'asset', fileName: path.slice(1), source });
        }
      },
    },
  };
}
