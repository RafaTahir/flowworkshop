import { malaysianIndustrySections } from './asiaIndustrySections.ts';
import type { CityHubContent, CityHubSource } from './cityHubTypes.ts';

const population: CityHubSource = {
  title: '2026 population projection by municipality and regency', publisher: 'BPS DKI Jakarta',
  url: 'https://jakarta.bps.go.id/en/statistics-table/3/V1ZSbFRUY3lTbFpEYTNsVWNGcDZjek53YkhsNFFUMDkjMw%3D%3D/penduduk--laju-pertumbuhan-penduduk--distribusi-persentase-penduduk--kepadatan-penduduk--rasio-jenis-kelamin-penduduk-menurut-kabupaten-kota-di-provinsi-dki-jakarta--2021.html?year=2026',
};
const output: CityHubSource = {
  title: 'DKI Jakarta economic growth, Q2 2026', publisher: 'BPS DKI Jakarta',
  url: 'https://jakarta.bps.go.id/id/pressrelease/2026/08/05/1306/pertumbuhan-ekonomi-provinsi-dki-jakarta-triwulan-ii-2026.html',
};
const qris: CityHubSource = {
  title: 'QRIS payment standard and merchant discount rates', publisher: 'Bank Indonesia',
  url: 'https://www.bi.go.id/en/fungsi-utama/sistem-pembayaran/ritel/kanal-layanan/QRIS/default.aspx',
};
const moka: CityHubSource = { title: 'Moka POS subscription and features', publisher: 'Moka', url: 'https://www.mokapos.com/harga' };
const oss: CityHubSource = {
  title: 'Risk-based business licensing under Regulation 5/2025', publisher: 'Ministry of Investment and Downstream Industry / BKPM',
  url: 'https://jdih-storage.bkpm.go.id/jdih/jdih/2025Permeninvesthil005-.pdf',
};
const site: CityHubSource = {
  title: 'Jakarta detailed spatial plan (RDTR)', publisher: 'Jakarta Satu',
  url: 'https://jakartasatu.jakarta.go.id/geoportal/layanan/smart-rdtr/naskah',
};

const localSectionNames: Readonly<Record<string, string>> = {
  G: 'Wholesale and retail trade',
  L: 'Finance and insurance',
  V: 'International and extraterritorial organizations',
};

export const jakartaCityHub: CityHubContent = {
  id: 'jakarta',
  name: 'Jakarta',
  heading: 'Jakarta market-entry guide',
  description: 'Compare hotel occupancy, room rates and weekend offers. Explore digital services, retail and food in DKI Jakarta and choose a 90-day test.',
  boundary: 'Local figures cover the DKI Jakarta province, including its five administrative cities and the Thousand Islands regency. Bekasi, Depok, Tangerang and the wider Jabodetabek market extend beyond that boundary.',
  overview: [
    {
      title: 'DKI Jakarta population projection',
      reading: 'BPS projects 10,669,702 people in DKI Jakarta at mid-year 2026.',
      scope: 'DKI Jakarta province, people', period: 'June 2026 projection based on the 2020 census',
      limit: 'This is a projection. Use the intended delivery zone or shop catchment to estimate the customers you can reach.', sources: [population],
    },
    {
      title: 'Regional output',
      reading: 'BPS reports Rp1,058.02 trillion of gross regional product at current prices. Real output grew 5.52% from the same quarter a year earlier.',
      scope: 'DKI Jakarta province, current IDR and annual growth at constant 2010 prices', period: 'Q2 2026',
      limit: 'Regional output measures local production. It cannot estimate sales for a particular shop, menu or digital service.', sources: [output],
    },
  ],
  industries: {
    heading: 'Indonesian industry directory', classification: 'KBLI 2025 · 22 broad categories',
    scope: 'These shortened labels follow Indonesia’s national classification. Check the five-digit activity in OSS and the applicable version in each dataset. Historical regional accounts use their own published groups.',
    categories: malaysianIndustrySections.map(({ code, name }) => ({ code, name: localSectionNames[code] ?? name })),
    source: { title: 'Indonesian Standard Industrial Classification 2025', publisher: 'BPS-Statistics Indonesia', url: 'https://www.bps.go.id/id/publication/2025/12/24/a9b2f130776c7bea36008556/indonesia-standard-industrial-classification-2025-.html' },
    directory: { title: 'Browse DKI Jakarta statistical releases', url: 'https://jakarta.bps.go.id/en' },
  },
  priorities: [
    {
      id: 'digital-services',
      title: 'Match QRIS payments to recorded sales',
      scope: 'Use fictional transactions to help a market trader or a small business with several shops spot missing or incorrect payments.',
      demand: {
        title: 'Digital payments are part of local trading',
        reading: 'Bank Indonesia’s Jakarta report links continued growth in non-cash payments to widening QRIS acceptance.',
        scope: 'DKI Jakarta province, reported payment activity', period: 'Q2 2026; regional report published September 2026',
        limit: 'This is a payment-channel signal. Ask traders what they still check manually and whether the mismatch costs time or cash.',
        sources: [{ title: 'DKI Jakarta regional economic report, August 2026', publisher: 'Bank Indonesia', url: 'https://www.bi.go.id/id/publikasi/laporan/lpp/pages/laporan-perekonomian-provinsi-dki-jakarta-agustus-2026.aspx' }],
      },
      competition: {
        title: 'Compare the cash register before building',
        reading: 'Moka sells a point-of-sale subscription. Inspect reporting in a trader’s existing point-of-sale system and QRIS provider portal before proposing another tool.',
        scope: 'Indonesia, published offer from one provider', period: 'Provider offer checked December 2026',
        limit: 'A listing establishes an available alternative. Check actual use and which tasks the buyer still needs to solve.', sources: [moka],
      },
      cost: {
        title: 'Separate software from service time',
        reading: 'Moka’s pricing page lists plans starting at Rp299,000 per outlet per month. Quote your onboarding hours, support and any payment integrations separately.',
        scope: 'Indonesia, provider starting price in IDR per outlet per month', period: 'Provider schedule checked December 2026',
        limit: 'Confirm billing term and what the selected plan includes. This is a price reference for software, separate from labor or a custom integration quote.', sources: [moka],
      },
      rules: {
        title: 'Check business activity and protect records',
        reading: 'Verify the proposed activity in OSS and run the first prototype on synthetic records. Check Indonesia’s personal data law and agree on permitted use and retention before processing identifiable records.',
        scope: 'Indonesia national OSS and personal data law', period: 'Business licensing Regulation 5/2025 and Law 27/2022',
        limit: 'Check the actual processing role, the data fields and the applicable licensing risk level before deployment.',
        sources: [oss, { title: 'Personal Data Protection Law 27/2022 and current legal notes', publisher: 'Audit Board of Indonesia legal database', url: 'https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022' }],
      },
      test: 'With two willing shop managers, compare a close using their current workflow against the prototype with synthetic transactions. Track unresolved settlement exceptions, minutes saved and whether either buyer agrees to a paid test.',
    },
    {
      id: 'retail',
      title: 'Test household goods over two market days',
      scope: 'Sell a small range at one permitted stall in a single administrative city. Record what shoppers ask for when an item runs out.',
      demand: {
        title: 'Check the gap in one shopping area',
        reading: 'Household consumption represented 63.24% of Jakarta’s economy by expenditure, and wholesale, retail and vehicle repair generated 18.24% of regional value added at current prices.',
        scope: 'DKI Jakarta province, shares of nominal regional output', period: 'Q2 2026',
        limit: 'These measures describe the broader economy. Ask customers which exact products, pack sizes and prices they buy in the proposed market.', sources: [output],
      },
      competition: {
        title: 'Compare stalls at the selected market',
        reading: 'The Jakarta public market operator Pasar Jaya reported a network of 157 markets in its 2023 annual report.',
        scope: 'DKI Jakarta, one operator’s published market network', period: '2023 report',
        limit: 'A market count is wider than the vendors selling your products. Use the network for site discovery and compare three stalls offering the same selection.',
        sources: [{ title: 'Perumda Pasar Jaya annual report, market network', publisher: 'Perumda Pasar Jaya', url: 'https://pasarjaya.co.id/storage/gcg/Final%20Annual%20Report%20%202023%20Perumda%20Pasar%20Jaya.pdf#page=60' }],
      },
      cost: {
        title: 'Budget QRIS charges and stall costs',
        reading: 'Bank Indonesia lists QRIS merchant discount rates for the micro-business category of 0% up to Rp500,000 per transaction and 0.3% above that amount. The general small, medium and large business category is 0.7%.',
        scope: 'Indonesia, QRIS merchant discount rates by category', period: 'Bank Indonesia schedule checked December 2026',
        limit: 'Confirm your merchant classification and any separate service fees. Obtain an actual stall quote and set a ceiling for stock, breakage and replenishment.', sources: [qris],
      },
      rules: {
        title: 'Check the address and the permit',
        reading: 'Match the activity and exact site in OSS and Jakarta’s RDTR. Confirm what the market operator requires for the stall.',
        scope: 'Indonesia national licensing and Jakarta site rules', period: 'Regulation 5/2025 and Jakarta’s published spatial plan',
        limit: 'An NIB is only one part of the process. Verify any applicable standard certificate, sector permission and building use before trading.', sources: [oss, site],
      },
      test: 'At a permitted stall, offer a limited range on two comparable market days. Record paid baskets, out-of-stock requests and gross margin after stall and checkout costs. Track repeat buyers before adding products.',
    },
    {
      id: 'food-service',
      title: 'Compare lunch pickup with delivery',
      scope: 'Test one weekday menu from a compliant kitchen in one Jakarta delivery zone.',
      demand: {
        title: 'Accommodation and food service grew',
        reading: 'The accommodation and food-service industry’s real value added grew 9.52% from the same quarter a year earlier.',
        scope: 'DKI Jakarta province, annual real growth for accommodation and food service', period: 'Q2 2026 versus Q2 2025',
        limit: 'The group includes lodging and several types of food service. Check which meals nearby customers order in the time window you can serve.', sources: [output],
      },
      competition: {
        title: 'Use nearby delivery listings as the comparison',
        reading: 'GoFood makes merchant menus reachable in its delivery marketplace. Compare meals available at the selected Jakarta delivery address and at the same time of day.',
        scope: 'Indonesia, named ordering channel and one address-specific comparison', period: 'Provider materials checked December 2026',
        limit: 'Delivery availability, price, fee and discounts vary by address and time. Compare the total the customer would pay.',
        sources: [{ title: 'Gojek merchant services including GoFood', publisher: 'Gojek', url: 'https://www.gojek.com/id-id/merchant' }],
      },
      cost: {
        title: 'Start with real kitchen and staffing quotes',
        reading: 'Jakarta’s 2026 provincial minimum is Rp5,729,876 per month for covered employees with less than one year of service.',
        scope: 'DKI Jakarta province, IDR per month', period: 'Governor Decision 1142/2025, effective January 1, 2026',
        limit: 'Check applicable sector and tenure rules. Include actual staffed shifts, ingredients, waste, kitchen hire, packaging and platform commission in the per-order budget.',
        sources: [{ title: 'Jakarta Governor Decision 1142/2025, 2026 provincial minimum wage', publisher: 'DKI Jakarta legal database', url: 'https://jdih.jakarta.go.id/dokumen/detail/14763' }],
      },
      rules: {
        title: 'Verify kitchen and food assurance requirements',
        reading: 'Check the food-service activity and site in OSS. BPJPH’s October 2026 decision publishes halal assurance system guidance specifically for food and drink service.',
        scope: 'Indonesia national licensing and food assurance; Jakarta premises', period: 'BPJPH Decision 375/2026, October 12, 2026',
        limit: 'Confirm the certification, hygiene and labeling requirements that apply to the operator, products and venue before accepting orders. Check whether any host approvals cover the proposed arrangement.',
        sources: [oss, { title: 'BPJPH Decision 375/2026, food and drink service guidance', publisher: 'Halal Product Assurance Organizing Agency (BPJPH)', url: 'https://jdih.halal.go.id/jdih/dokumen/1a74e802-21ca-465d-bdb4-d0df7c374cfb' }],
      },
      test: 'From a compliant kitchen, cap one lunch offer and compare pickup versus one delivery option during two short service windows. Track portions, paid orders, spoiled stock and contribution per order after delivery costs.',
    },
  ],
  phases: [
    { day: 30, title: 'Choose one Jakarta operating area', action: 'Pick one administrative city and a specific selling address or delivery zone. Observe three comparable offers and the prices people actually pay.', outcome: 'One buyer group, one activity and one price or workflow baseline.' },
    { day: 60, title: 'Confirm the site, permissions and budget', action: 'Match the activity and site in OSS and Jakarta’s spatial plan. Obtain permission and wage, supplier and venue quotes appropriate to the format. Run one capped test.', outcome: 'A dated, costed pilot with applicable permission and a record of paid results.' },
    { day: 90, title: 'Decide using orders and unit economics', action: 'Compare paid orders, repeat orders and contribution with your starting thresholds. Repeat, revise or stop before committing to a larger site or team.', outcome: 'A decision backed by results in the chosen area and a cost limit for the next test.' },
  ],
  links: [
    { title: 'Check the full Jakarta launch route', url: '/#/city/jakarta/launch-path' },
    { title: 'Open Jakarta’s globe guide', url: '/#/city/jakarta' },
    { title: 'Check the KBLI 2025 update', url: 'https://www.bps.go.id/en/news/2025/12/19/828/bps-rilis-klasifikasi-baku-lapangan-usaha-indonesia--kbli-.html' },
  ],
};
