import { africaEvidence } from './africa.ts'
import type { MarketFinding } from './types.ts'

const checked = 'Checked December 15, 2026'

export const westernPilotRules = {
  paris: {
    title: 'Check who can lead the outdoor orientation',
    detail: 'If the orientation includes commentary in the Louvre courtyards or gardens, check that the guide holds a qualification or permission the Louvre recognises. Keep sales and promotion off the grounds.',
    scope: 'Paris · Louvre and Tuileries grounds',
    period: checked,
    sources: [
      { title: 'Louvre · Outdoor rules, articles 6 and 8, pp. 3–4 (French)', url: 'https://api-www.louvre.fr/sites/default/files/2024-07/2024-R%C3%A8glement%20des%20cours%2C%20jardins%2C%20passages%20et%20p%C3%A9ristyles%20%282%29.pdf#page=3' },
    ],
  },
  london: {
    title: 'Plan group sizes with Borough Market',
    detail: 'Borough Market asks organisers to give advance notice of large groups and split them into groups of five or six. Keep stall entrances clear. Check with the market before advertising the walk as an official tour.',
    scope: 'London · Borough Market visitor guidance',
    period: checked,
    sources: [
      { title: 'Borough Market · Group visits and official tours', url: 'https://boroughmarket.org.uk/group-visits-to-borough-market/' },
    ],
  },
  berlin: {
    title: 'Check how each stop discloses allergens',
    detail: 'For unpackaged tastings, ask how each vendor shares allergen information. If staff give it verbally, check for trained staff, a visible notice and written allergen records that guests can inspect.',
    scope: 'Berlin · Friedrichshain-Kreuzberg food vendors',
    period: checked,
    sources: [
      { title: 'Kreuzberg district office · Allergen information, p. 4 (German)', url: 'https://www.berlin.de/ba-friedrichshain-kreuzberg/politik-und-verwaltung/aemter/ordnungsamt/veterinaer-und-lebensmittelaufsicht/merkblatt-allergene.pdf#page=4' },
    ],
  },
  'cape-town': africaEvidence['cape-town'].regulations[0],
  nairobi: {
    title: 'Confirm food handler certificates and training',
    detail: 'Ask the Westlands shop to confirm that staff handling fruit for pickup have valid medical examination certificates and basic food hygiene training. Kenya’s food hygiene licensing checklist covers both.',
    scope: 'Kenya · Food handlers at the Westlands shop',
    period: checked,
    sources: [
      { title: 'Kenya Ministry of Health · Food hygiene licensing, section 11.5', url: 'https://www.health.go.ke/sites/default/files/2023-05/Checklist%20for%20Food%20Hygiene%20Licensing%20April%202023.pdf#page=3' },
    ],
  },
  lagos: {
    title: 'Match the kit price to the checkout total',
    detail: 'Ask the Oniru seller to run a test checkout for the meal kit and another for the loose ingredients. For each offer, check that what the customer pays matches the displayed price, including any packaging charge.',
    scope: 'Nigeria · Retail price disclosure in Oniru',
    period: checked,
    sources: [
      { title: 'Nigeria’s consumer protection commission · Price disclosure, section 115', url: 'https://fccpc.gov.ng/consumers/consumer-rights-responsibilities/rights-responsibilities/' },
    ],
  },
  dubai: {
    title: 'Check who sells the packaged snacks',
    detail: 'Confirm which business sells the bundle near DXB and check its licensed activities. Dubai’s Mini Store category covers packaged food from approved suppliers. If a hotel sells the bundle, check its own permissions.',
    scope: 'Dubai · Off-airport pickup and retail activity 4711004',
    period: checked,
    sources: [
      { title: 'Dubai Municipality · Mini Store licensing, p. 4', url: 'https://dmpmedia.dm.gov.ae/uploads/2025/07/DM-FSD-GU69-Food-Establishment-Requirements-Based-on-Activity.pdf#page=4' },
    ],
  },
  mumbai: {
    title: 'Check the stall’s food certificate at pickup',
    detail: 'Ask the Kurla stall to show where customers can see its FSSAI licence or registration certificate with the Food Safety Connect QR code. The pickup or billing counter is one place to display it.',
    scope: 'India · Food businesses at the Kurla mall',
    period: checked,
    sources: [
      { title: 'FSSAI · Certificate and QR code display, August 1, 2025', url: 'https://fssai.gov.in/upload/uploadfiles/files/Press%20Release_Food%20Safety%20Connect%20App%20QR%20Code.pdf' },
    ],
  },
} satisfies Record<string, MarketFinding>
