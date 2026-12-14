import type { CityHubContent, CityHubSource } from './cityHubTypes';

const ibge = 'Brazilian Institute of Geography and Statistics (IBGE)';
const city = 'Municipality of São Paulo';
const census: CityHubSource = {
  title: 'IBGE municipal profile · São Paulo 3550308',
  url: 'https://www.ibge.gov.br/cidades-e-estados/sp/sao-paulo',
  publisher: ibge,
};
const censusTable: CityHubSource = {
  title: '2022 Census · São Paulo resident population, Table 4714',
  url: 'https://servicodados.ibge.gov.br/api/v3/agregados/4714/periodos/2022/variaveis/93?localidades=N6%5B3550308%5D',
  publisher: ibge,
};
const cnae: CityHubSource = {
  title: 'Official CNAE 2.0 classification · 21 industry sections',
  url: 'https://www.ibge.gov.br/biblioteca/visualizacao/livros/liv36477.pdf#page=38',
  publisher: 'IBGE and the National Classification Commission (CONCLA)',
};
const businessRegister: CityHubSource = {
  title: 'CEMPRE 2024 · São Paulo local units in CNAE 47, 56 and 62',
  url: 'https://servicodados.ibge.gov.br/api/v3/agregados/9528/periodos/2024/variaveis/706?localidades=N6%5B3550308%5D&classificacao=12762%5B117438%2C117549%2C117594%5D',
  publisher: ibge,
};
const allLocalUnits: CityHubSource = {
  title: 'CEMPRE 2024 · São Paulo total local units, Table 9528',
  url: 'https://servicodados.ibge.gov.br/api/v3/agregados/9528/periodos/2024/variaveis/706?localidades=N6%5B3550308%5D&classificacao=12762%5B117897%5D',
  publisher: ibge,
};
const cempreDirectory = {
  title: 'Browse CEMPRE local units by industry and municipality',
  url: 'https://sidra.ibge.gov.br/tabela/9528',
};
const technologyStudy: CityHubSource = {
  title: 'São Paulo Labour Observatory study of technology employment',
  url: 'https://prefeitura.sp.gov.br/web/desenvolvimento/w/s%C3%A3o-paulo-concentra-mais-de-221-mil-empregos-formais-em-tecnologia-e-registra-crescimento-de-61-em-ocupa%C3%A7%C3%B5es-no-setor-em-uma-d%C3%A9cada',
  publisher: 'São Paulo Labour Observatory and DIEESE',
};
const addressCheck: CityHubSource = {
  title: 'São Paulo public address and activity viability check',
  url: 'https://e-licenca.prefeitura.sp.gov.br/consultapublica',
  publisher: city,
};
const empreendaFacil: CityHubSource = {
  title: 'Empreenda Fácil · Company and premises setup',
  url: 'https://empreendafacil.prefeitura.sp.gov.br/',
  publisher: city,
};
const gastronomyObservatory: CityHubSource = {
  title: 'São Paulo Gastronomy Observatory',
  url: 'https://gastronomia.prefeitura.sp.gov.br/',
  publisher: city,
};

const sectors = [
  { code: 'A', name: 'Agriculture, livestock, forestry, fishing and aquaculture' },
  { code: 'B', name: 'Extractive industries' },
  { code: 'C', name: 'Manufacturing' },
  { code: 'D', name: 'Electricity and gas' },
  { code: 'E', name: 'Water, sewerage, waste and remediation' },
  { code: 'F', name: 'Construction' },
  { code: 'G', name: 'Trade and motor vehicle repair' },
  { code: 'H', name: 'Transport, storage and postal services' },
  { code: 'I', name: 'Accommodation and food services' },
  { code: 'J', name: 'Information and communication' },
  { code: 'K', name: 'Finance, insurance and related services' },
  { code: 'L', name: 'Real estate' },
  { code: 'M', name: 'Professional, scientific and technical services' },
  { code: 'N', name: 'Administrative and support services' },
  { code: 'O', name: 'Public administration, defence and social security' },
  { code: 'P', name: 'Education' },
  { code: 'Q', name: 'Health and social services' },
  { code: 'R', name: 'Arts, culture, sports and recreation' },
  { code: 'S', name: 'Other services' },
  { code: 'T', name: 'Domestic services' },
  { code: 'U', name: 'International and extraterritorial organisations' },
];

const registerPeriod = '2024 CEMPRE, released June 2026';
const registerScope = 'Formal local units in the municipality of São Paulo (IBGE code 3550308).';

export const saoPauloCityHub = {
  id: 'sao-paulo',
  name: 'São Paulo',
  heading: 'São Paulo market-entry guide',
  description: 'Choose a São Paulo neighbourhood, compare local demand and costs, and plan a 90-day test for digital services, retail or food service.',
  boundary: 'This guide covers the municipality of São Paulo (IBGE 3550308). Greater São Paulo and the State of São Paulo cover larger areas. Check the operating address before applying municipal permits or using an estimate from another geography.',
  overview: [
    {
      title: 'São Paulo’s resident population',
      reading: 'IBGE’s updated 2022 census reports 11,451,999 residents in the municipality.',
      scope: 'Residents in the municipality of São Paulo, IBGE 3550308.',
      period: '2022 census, first-results series updated December 2023',
      limit: 'A resident count does not measure daytime commuters, visitors or buyers in a specific district.',
      sources: [census, censusTable],
    },
    {
      title: 'Formal operating locations',
      reading: 'IBGE’s business register counted 1,282,682 local units in São Paulo in 2024.',
      scope: registerScope,
      period: registerPeriod,
      limit: 'A local unit is an operating location within the register, and several can share an owner. The total spans industries and misses informal activity.',
      sources: [allLocalUnits],
    },
  ],
  industries: {
    heading: 'Explore São Paulo industries',
    classification: 'Classificação Nacional de Atividades Econômicas (CNAE 2.0)',
    scope: 'The 21 sections are Brazil’s broad industry categories. To reproduce the local comparisons in Table 9528, choose Município, São Paulo 3550308, 2024 and Número de unidades locais, then choose a section or division. Look up the exact subclass separately for licensing.',
    categories: sectors,
    source: cnae,
    directory: cempreDirectory,
  },
  priorities: [
    {
      id: 'digital-services',
      title: 'Offer one software change to three buyers',
      scope: 'Software implementation, IT consulting and related business services.',
      demand: {
        title: 'Technology employment as a buyer-discovery signal',
        reading: 'The city’s Labour Observatory found 221,352 formal jobs in technology services in 2025. Itaim Bibi, Santo Amaro and Jardim Paulista together accounted for 52.1% of jobs in its sector analysis.',
        scope: 'São Paulo municipality. The Observatory uses its definition of technology services.',
        period: '2025 jobs, municipal study released July 2026',
        limit: 'Employment identifies places to look for buyers or delivery partners. It does not measure software purchases or client budgets.',
        sources: [technologyStudy],
      },
      competition: {
        title: 'Registered IT services locations',
        reading: 'IBGE counted 63,141 local units with a principal activity in CNAE division 62, IT services.',
        scope: registerScope,
        period: registerPeriod,
        limit: 'The division contains several IT activities. It does not tell you which firms sell to your target buyer or how many are active today.',
        sources: [businessRegister],
      },
      cost: {
        title: 'Local technology salary benchmark',
        reading: 'The Labour Observatory reported a mean salary of R$11,606 for technology services professionals in its São Paulo analysis.',
        scope: 'Municipal technology services employment study. Amount in Brazilian reais.',
        period: 'Study released July 2026',
        limit: 'The mean mixes roles and seniority. Price the actual delivery hours and verify employer costs or contractor quotes.',
        sources: [technologyStudy],
      },
      rules: {
        title: 'Check the setup route and customer data obligations',
        reading: 'Use Empreenda Fácil for applicable municipal and state setup steps. Before handling customer personal data, check Brazil’s LGPD obligations and the ANPD guidance for small organisations.',
        scope: 'Municipal operating setup through the São Paulo state registration system, plus federal data protection rules.',
        period: 'Current setup guidance and ANPD small-agent regulation',
        limit: 'The city uses a separate route for MEI. Data protection requirements depend on the activity and role.',
        sources: [
          empreendaFacil,
          { title: 'ANPD regulation for small data-processing organisations', url: 'https://www.gov.br/anpd/pt-br/acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd/resolucao-cd-anpd-no-2-de-27-de-janeiro-de-2022', publisher: 'Brazilian National Data Protection Authority (ANPD)' },
        ],
      },
      test: 'Choose one buyer group in a technology employment cluster. Test a fixed-price workflow improvement with three budget holders, then track paid pilots, delivery hours and willingness to buy again.',
    },
    {
      id: 'retail',
      title: 'Compare one basket across two neighbourhoods',
      scope: 'Consumer retail and small physical shop or pop-up formats.',
      demand: {
        title: 'Sales revenue in the São Paulo retail survey',
        reading: 'The PCCV recorded R$35.9 billion in city retail revenue in July 2026. Real revenue was 11.8% lower than in July 2025.',
        scope: 'São Paulo municipality in the FecomercioSP and São Paulo state treasury retail sales study of nine activities.',
        period: 'July 2026 compared with July 2025',
        limit: 'The survey includes vehicle dealers, unlike the separate CNAE 47 count. One month of citywide revenue cannot establish sales at an individual pitch.',
        sources: [{
          title: 'PCCV July 2026 · City of São Paulo retail sales, Table 3',
          url: 'https://fecomercio.com.br/pesquisas/varejo-paulista-enfrenta-retracao-disseminada-nas-vendas/',
          publisher: 'FecomercioSP and São Paulo State Treasury (Sefaz-SP)',
        }],
      },
      competition: {
        title: 'Formal retail locations',
        reading: 'IBGE counted 203,555 local units in São Paulo’s retail division, CNAE 47.',
        scope: registerScope,
        period: registerPeriod,
        limit: 'The division excludes motor vehicle and motorcycle dealers and covers many formats. Walk the proposed catchment to identify relevant current sellers.',
        sources: [businessRegister],
      },
      cost: {
        title: 'State wage floor for covered retail roles',
        reading: 'São Paulo State Law 18,471 sets a monthly floor of R$1,874.36 for specified roles including non-specialised commerce workers and salespeople.',
        scope: 'São Paulo state statutory floor for the occupations and conditions in the law.',
        period: 'State law dated May 27, 2026',
        limit: 'Check the applicable role and collective agreement. Budget full employer costs, inventory and a quote for the actual commercial space.',
        sources: [{
          title: 'São Paulo State Law 18,471 on monthly wage floors',
          url: 'https://www.al.sp.gov.br/repositorio/legislacao/lei/2026/lei-18471-27.05.2026.html',
          publisher: 'Legislative Assembly of the State of São Paulo',
        }],
      },
      rules: {
        title: 'Screen the property before paying a deposit',
        reading: 'Use the free municipal viability checker with the property’s IPTU/SQL identifier and the actual CNAE activity. Follow the applicable municipal and state licensing process before trading.',
        scope: 'São Paulo municipality and its integration with the state’s VRE REDESIM system.',
        period: 'Current Empreenda Fácil guidance',
        limit: 'The public result is preliminary and has no legal validity. A pop-up, market stall and permanent shop can need different permissions.',
        sources: [addressCheck, empreendaFacil],
      },
      test: 'Compare the same product basket and daypart in two neighbourhoods. Trial one small assortment by pre-order or at an authorised pitch, then use actual sell-through to set a stock and rent ceiling.',
    },
    {
      id: 'food-service',
      title: 'Compare meal orders on workdays and event days',
      scope: 'Restaurants, takeaways and other prepared-food services.',
      demand: {
        title: 'Visitor activity for food-service catchment research',
        reading: 'The municipality’s tourism observatory reported an estimated 47.2 million tourist visits in 2025, based on Claro Geodata.',
        scope: 'Tourism in the municipality of São Paulo using the city’s mobility-based estimates.',
        period: 'Calendar year 2025',
        limit: 'The estimate measures visitor activity. It does not answer how many people buy a meal at a particular price or distinguish local neighbourhood demand.',
        sources: [{
          title: 'São Paulo tourism observatory · Full-year 2025 results',
          url: 'https://prefeitura.sp.gov.br/w/cidade-de-s%C3%A3o-paulo-fecha-2025-com-recorde-hist%C3%B3rico-de-47-2-milh%C3%B5es-de-turistas',
          publisher: 'São Paulo Tourism and Events Observatory (OTE-SPTuris)',
        }],
      },
      competition: {
        title: 'Formal food-service locations',
        reading: 'IBGE counted 47,988 local units in food service, CNAE division 56. Compare menus and opening hours in the proposed catchment and use the city gastronomy observatory to find local sector resources.',
        scope: registerScope,
        period: registerPeriod,
        limit: 'The division includes several food-service formats. The total gives no live outlet roster, order volume or dietary certification.',
        sources: [businessRegister, gastronomyObservatory],
      },
      cost: {
        title: 'Published annual inspection fee example',
        reading: 'The city’s 2026 TFE table lists R$1,676.83 per year for the sanitary-inspection category for restaurants, pizzerias, bakeries and similar outlets, code 36358.',
        scope: 'São Paulo municipality’s establishment inspection fee schedule for that specific category.',
        period: '2026 fee schedule',
        limit: 'Confirm which fee code and any exemption apply to the actual premises. Include rent, kitchen, wages, waste and delivery costs separately.',
        sources: [{
          title: 'São Paulo 2026 TFE schedule · Sanitary inspection categories',
          url: 'https://prefeitura.sp.gov.br/documents/d/fazenda/tfe_2_2026-pdf#page=1',
          publisher: 'São Paulo Municipal Treasury',
        }],
      },
      rules: {
        title: 'Check the sanitary authorisation for the kitchen',
        reading: 'Use the state integrator with the CNAE activities actually carried out at the address. The municipal health authority explains how risk classification determines whether the sanitary process is automatic or needs prior review.',
        scope: 'Municipal sanitary oversight and São Paulo state licensing integration for in-scope premises.',
        period: 'Municipal procedure under Portaria 266/2025',
        limit: 'Check requirements separately for the proposed menu, kitchen, service format and any use of public space.',
        sources: [
          { title: 'How to request a municipal sanitary licence', url: 'https://prefeitura.sp.gov.br/web/saude/w/vigilancia_em_saude/cmvs/como-solicitar', publisher: 'São Paulo Municipal Health Department' },
          empreendaFacil,
        ],
      },
      test: 'Choose one meal and daypart and price it using kitchen and ingredient quotes. Run paid pre-orders through premises authorised for the proposed service and compare working-day demand with event-day demand.',
    },
  ],
  phases: [
    { day: 30, title: 'Choose a district and buyer', action: 'Name one buyer group, two candidate catchments and a concession or delivery format. Check the applicable CNAE subclass and address.', outcome: 'One offer and a short list of comparable sellers and sites.' },
    { day: 60, title: 'Run a small paid test', action: 'Confirm the permissions for the test, get current quotes in Brazilian reais and record paid orders alongside direct costs.', outcome: 'Observed demand, unit cost and the permission status for the next step.' },
    { day: 90, title: 'Decide what to repeat', action: 'Compare repeat purchases, margins and delivery capacity across the tested catchments before signing a lease or hiring.', outcome: 'One documented decision to continue, adapt or pause the offer.' },
  ],
  links: [empreendaFacil, addressCheck, gastronomyObservatory, cempreDirectory],
} satisfies CityHubContent;
