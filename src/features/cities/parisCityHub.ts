import type { CityHubContent, CityHubSource } from './cityHubTypes.ts';

const insee = 'French National Institute of Statistics and Economic Studies (Insee)';
const paris = 'Ville de Paris';
const publicService = 'Entreprendre Service Public';
const population: CityHubSource = {
  title: 'Paris 2023 municipal population, Table POPREF T1',
  url: 'https://www.insee.fr/fr/statistiques/8643952?geo=COM-75056',
  publisher: insee,
};
const localEstablishments: CityHubSource = {
  title: 'Economically active establishments in Paris in 2024, Table DEN T4',
  url: 'https://www.insee.fr/fr/statistiques/2011101?geo=DEP-75',
  publisher: insee,
};
const storefronts: CityHubSource = {
  title: 'Paris street-level commerce inventory, April 2026',
  url: 'https://www.apur.org/en/economy-employment/business/commerce-paris-initial-trends-emerging-2026-survey',
  publisher: 'Apur, Ville de Paris and CCI Paris',
};
const storefrontMap: CityHubSource = {
  title: 'Paris commercial premises map and BDCom coverage',
  url: 'https://www.apur.org/fr/open-data-cartes/observatoire/observatoire-commerce-paris-bdcom',
  publisher: 'Atelier parisien d’urbanisme (Apur)',
};
const cityContracts: CityHubSource = {
  title: 'Paris public contract award records',
  url: 'https://opendata.paris.fr/explore/dataset/liste-des-marches-de-la-collectivite-parisienne/',
  publisher: 'Ville de Paris Finance and Procurement Department',
};
const marketStalls: CityHubSource = {
  title: 'Selling at Paris outdoor markets',
  url: 'https://www.paris.fr/pages/exercer-sur-les-marches-alimentaires-3508',
  publisher: paris,
};
const retailPermits: CityHubSource = {
  title: 'Paris procedures for shop premises, signs and street use',
  url: 'https://www.paris.fr/pages/commercants-et-artisans-3571',
  publisher: paris,
};

const parisSections = [
  { code: 'A', name: 'Agriculture, forestry and fishing' },
  { code: 'B', name: 'Extractive industries' },
  { code: 'C', name: 'Manufacturing' },
  { code: 'D', name: 'Electricity, gas, steam and air conditioning' },
  { code: 'E', name: 'Water, sewerage, waste and remediation' },
  { code: 'F', name: 'Construction' },
  { code: 'G', name: 'Trade and motor vehicle repair' },
  { code: 'H', name: 'Transport and storage' },
  { code: 'I', name: 'Accommodation and food service' },
  { code: 'J', name: 'Information and communication' },
  { code: 'K', name: 'Finance and insurance' },
  { code: 'L', name: 'Real estate' },
  { code: 'M', name: 'Professional, scientific and technical services' },
  { code: 'N', name: 'Administrative and support services' },
  { code: 'O', name: 'Public administration' },
  { code: 'P', name: 'Education' },
  { code: 'Q', name: 'Health and social work' },
  { code: 'R', name: 'Arts, entertainment and recreation' },
  { code: 'S', name: 'Other services' },
  { code: 'T', name: 'Household employers and own-use production' },
  { code: 'U', name: 'Extraterritorial organisations' },
];

export const parisCityHub = {
  id: 'paris',
  name: 'Paris',
  heading: 'Paris market-entry guide',
  description: 'Choose an arrondissement and plan a 90-day test for digital services, retail or food service.',
  boundary: 'This guide covers Paris within its 20 arrondissements, INSEE commune 75056 and department 75. Greater Paris and Île-de-France cover larger areas. Use the exact trading address for Paris permits and street-use charges.',
  overview: [
    {
      title: 'Residents of Paris',
      reading: 'Insee reports a 2023 municipal population of 2,103,778 for Paris.',
      scope: 'Paris commune 75056. The municipal measure excludes people counted separately under French census rules.',
      period: '2023 reference population, effective January 1, 2026',
      limit: 'A resident count does not measure commuters or visitors in a trading catchment.',
      sources: [population],
    },
    {
      title: 'Paris’s economically active sites',
      reading: 'Insee counted 560,409 economically active establishments in Paris in 2024.',
      scope: 'Non-agricultural establishments of market and productive legal units in Paris department 75.',
      period: 'Calendar year 2024, Insee SIDE',
      limit: 'This counts establishments across the covered industries. Several can belong to the same organisation, and the total gives no sales or visit count.',
      sources: [localEstablishments],
    },
  ],
  industries: {
    heading: 'Explore Paris industries',
    classification: 'Nomenclature d’activités française (NAF rév. 2)',
    scope: 'These 21 sections match the classification used for the historical Insee data. The linked dashboard provides local establishments by grouped activity. Insee switches to NAF 2025 for assigning APE activity codes on January 1, 2027, so check the version before comparing codes.',
    categories: parisSections,
    source: { title: 'Official NAF rév. 2 structure and definitions', url: 'https://www.insee.fr/fr/information/2120875', publisher: insee },
    directory: { title: 'Browse Paris establishment counts by activity', url: localEstablishments.url },
  },
  priorities: [
    {
      id: 'digital-services',
      title: 'Quote a paid software trial',
      scope: 'Software development and implementation for business or institutional buyers.',
      demand: {
        title: 'One observed Paris municipal software purchase',
        reading: 'A Ville de Paris award record for rebuilding the Paris Tennis application lists a €250,000 maximum contract value.',
        scope: 'One record in the municipal budget perimeter and the custom software development purchasing category.',
        period: 'Notified February 26, 2025',
        limit: 'The award ceiling is neither payment nor a current opportunity. Use the records to identify buyer needs and test whether a comparable buyer will pay for your offer.',
        sources: [cityContracts, {
          title: 'Paris Tennis application award · Published contract record',
          url: 'https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/liste-des-marches-de-la-collectivite-parisienne/records?select=objet_du_marche%2Cdate_de_notification%2Cmontant_max&where=objet_du_marche%20%3D%20%22REFONTE%20DE%20L%27APPLICATION%20PARIS%20TENNIS%22%20AND%20date_de_notification%20%3D%20%222025-02-26%22',
          publisher: cityContracts.publisher,
        }],
      },
      competition: {
        title: 'Local information and communication establishments',
        reading: 'Insee counted 50,504 economically active information and communication establishments in Paris in 2024.',
        scope: 'Paris department 75, within the covered business register, NAF rév. 2 section J.',
        period: 'Calendar year 2024, Insee SIDE',
        limit: 'The count includes publishing, media and telecommunications alongside software and information services. Identify direct competitors for the proposed workflow.',
        sources: [localEstablishments],
      },
      cost: {
        title: 'Registration cost for an eligible solo business',
        reading: 'France’s enterprise service lists free registration for commercial, artisan and liberal micro-entrepreneur activities. It lists a separate fee for commercial agents.',
        scope: 'French micro-entreprise registration through the business formalities portal.',
        period: 'Official fee guidance verified March 2026',
        limit: 'Registration covers the filing. Check your regime and budget actual delivery labour, insurance and social contributions.',
        sources: [{ title: 'Registering a micro-entreprise and fees', url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F36746', publisher: publicService }],
      },
      rules: {
        title: 'Check the home-office address and client data use',
        reading: 'Use France’s business formalities portal for registration. Paris separately regulates professional use of residential premises. Check CNIL guidance before processing client personal data.',
        scope: 'French business formalities and data protection, plus Paris change-of-use rules.',
        period: 'Official guidance current in 2026',
        limit: 'Requirements depend on activity, address, lease and data role. A registered office and permission to work from the premises involve separate checks.',
        sources: [
          { title: 'National business formalities portal', url: 'https://formalites.entreprises.gouv.fr/', publisher: 'French National Institute of Industrial Property (INPI)' },
          { title: 'Using a dwelling for professional activity in Paris', url: 'https://www.paris.fr/pages/exercer-une-activite-dans-un-logement-172', publisher: paris },
          { title: 'GDPR guide for small businesses', url: 'https://www.cnil.fr/fr/rgpd-par-ou-commencer', publisher: 'French Data Protection Authority (CNIL)' },
        ],
      },
      test: 'Pick a software workflow and one type of Paris buyer. Quote a paid, fixed-scope trial and record delivery hours, approval steps and renewal interest.',
    },
    {
      id: 'retail',
      title: 'Compare two streets for a market stall',
      scope: 'A small physical shop, market stall or pop-up serving an arrondissement catchment.',
      demand: {
        title: 'Who actually shops in Paris Centre',
        reading: 'Of 5,182 customers surveyed leaving Paris Centre shops, 55% lived in Paris and 18% lived within the surveyed sector.',
        scope: 'Customer exit interviews in Paris Centre. These shares use the Paris Centre sample, separate from interviews in the 17th arrondissement.',
        period: 'First half of 2024',
        limit: 'This is a surveyed shopper mix. It does not represent every store, spending levels or a current footfall total.',
        sources: [{ title: 'Paris Centre shopper travel and residence survey', url: 'https://www.paris.fr/pages/la-zone-a-trafic-limite-dans-le-centre-de-paris-devrait-booster-la-frequentation-des-commerces-28771', publisher: 'Ville de Paris and Apur' }],
      },
      competition: {
        title: 'Street-level shops and commercial services',
        reading: 'Apur’s survey found 60,517 ground-floor shops, services, restaurants, bars and cafés. Apur reports a density of 28 per 1,000 residents. Use its map to compare neighbouring streets.',
        scope: 'Physical ground-floor commercial premises on Paris streets.',
        period: 'April 2026 field census, initial results published October 2026',
        limit: 'The count includes food and service businesses and gives no online seller count, footfall or revenue per site.',
        sources: [storefronts, storefrontMap],
      },
      cost: {
        title: 'Municipal outdoor-market pitch benchmark',
        reading: 'For 2026 the city lists €4.80 excluding tax per linear metre per market day for subscribed stallholders at its outdoor markets.',
        scope: 'Paris municipal outdoor-market fees for the subscribed stallholder category.',
        period: '2026 city fee schedule',
        limit: 'Check the fee, product eligibility and openings for your market and stallholder status. Shop rents and temporary pitch charges have different terms.',
        sources: [marketStalls],
      },
      rules: {
        title: 'Check the shopfront or temporary pitch',
        reading: 'Review Paris’s approvals for signs, shopfront works and use of public space before making a deposit. For a market trial, check the city’s application conditions for the specific pitch.',
        scope: 'Ville de Paris local shopfront, market and public-space procedures.',
        period: 'Current municipal instructions',
        limit: 'The permitted activity, premises and type of pitch determine which approvals apply.',
        sources: [retailPermits, marketStalls],
      },
      test: 'Compare observed buyers and neighbouring prices on two streets at the same time of day. Run an authorised short pitch or preorder offer before taking a long lease.',
    },
    {
      id: 'food-service',
      title: 'Test one dish with residents and visitors',
      scope: 'Restaurants and takeaway food sold from a suitable Paris premises.',
      demand: {
        title: 'Visitor activity near Paris food-service sites',
        reading: 'Paris’s tourism observatory reports 89.1% hotel occupancy inside Paris in September 2026, 2.3 percentage points higher than September 2025.',
        scope: 'Hotel occupancy in Paris intra-muros, separate from the wider Grand Paris geography.',
        period: 'September 2026 compared with September 2025',
        limit: 'Hotel occupancy gives context for visitor exposure. It does not establish restaurant orders, meal spend or year-round traffic.',
        sources: [{ title: 'Paris tourism observatory · October 2026 barometer', url: 'https://files.parisjetaime.com/pro/barometre-paris-je-t-aime-octobre-2026.pdf#page=1', publisher: 'Paris je t’aime Tourism Observatory' }],
      },
      competition: {
        title: 'Traditional and fast-service restaurants',
        reading: 'The Paris street survey counted 9,209 traditional restaurants and 4,053 fast-service outlets.',
        scope: 'The two restaurant categories in the ground-floor BDCom streets inventory for Paris.',
        period: 'April 2026 field census',
        limit: 'These are distinct premises categories with no order, price or dietary information. Check current comparable menus and opening times in the catchment.',
        sources: [storefronts, {
          title: 'Ville de Paris summary of the 2026 commerce survey',
          url: 'https://www.paris.fr/pages/cafes-patisseries-friperies-salles-de-sport-le-nouveau-visage-du-commerce-parisien-36819',
          publisher: paris,
        }],
      },
      cost: {
        title: 'Restaurant labour floor',
        reading: 'The French statutory minimum wage is €12.51 gross per hour from December 1, 2026, for covered employees in metropolitan France.',
        scope: 'National SMIC applicable in Paris.',
        period: 'Decree of November 25, 2026, effective December 1, 2026',
        limit: 'Applicable industry agreements and actual rates can be higher. Model employer charges, waste, kitchen costs and delivery fees as well.',
        sources: [{ title: 'French decree setting the December 2026 SMIC', url: 'https://www.legifrance.gouv.fr/eli/decret/2026/11/25/TRSX2630843D/jo/texte', publisher: 'Légifrance, Journal officiel' }],
      },
      rules: {
        title: 'Check food hygiene and the proposed service format',
        reading: 'France requires a trained or qualifying person in covered commercial kitchens and a declaration before handling foods of animal origin in applicable cases. Paris has a separate process for a public-space terrace.',
        scope: 'French food hygiene requirements and Ville de Paris terrace approval.',
        period: 'Current restaurant and municipal terrace guidance',
        limit: 'Training equivalents and declaration scope depend on the operation. Check alcohol licensing and the operating address separately.',
        sources: [
          { title: 'French food hygiene requirements', url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F32189', publisher: publicService },
          { title: 'Paris terraces and displays', url: 'https://www.paris.fr/pages/terrasses-et-etalages-3516/', publisher: paris },
        ],
      },
      test: 'Use premises approved for the proposed activity to trial one dish and one daypart. Compare paid resident and visitor demand, waste per order and the gross margin before expanding.',
    },
  ],
  phases: [
    { day: 30, title: 'Choose a buyer and arrondissement', action: 'Pick one offer and two relevant catchments. Use city sources and a street visit or buyer interview to shortlist alternatives.', outcome: 'One offer, a comparison of current alternatives and an address checklist.' },
    { day: 60, title: 'Run a priced trial', action: 'Get current quotes in euros and confirm the rules for the chosen address and format. Record actual paid results.', outcome: 'A paid response, unit costs and any approvals still needed.' },
    { day: 90, title: 'Decide where to repeat the offer', action: 'Compare margins, repeat orders and available premises or staff before committing to larger costs.', outcome: 'A reasoned decision to repeat, revise or pause.' },
  ],
  links: [
    { title: 'Open Paris’s founder launch path', url: '/#/city/paris/launch-path' },
    { title: 'Check the transition to NAF 2025', url: 'https://www.insee.fr/fr/information/8181066' },
    cityContracts,
    storefrontMap,
    retailPermits,
  ],
} satisfies CityHubContent;
