import type { NYCSourceKey } from './sources.ts';

export const NYC_SECTOR_CODES = ['11', '21', '22', '23', '31-33', '42', '44-45', '48-49', '51', '52', '53', '54', '55', '56', '61', '62', '71', '72', '81', '92'] as const;

export type NYCSectorCode = typeof NYC_SECTOR_CODES[number];
export type NYCEvidenceAction = { text: string; sources: readonly NYCSourceKey[] };

export type NYCSector = {
  code: NYCSectorCode;
  title: string;
  example: string;
  marketReading: string;
  taxGroup: string;
  demand: NYCEvidenceAction;
  competition: NYCEvidenceAction;
  regulation: NYCEvidenceAction;
  audience: NYCEvidenceAction;
  pilot: string;
};

const check = (text: string, ...sources: NYCSourceKey[]): NYCEvidenceAction => ({ text, sources });

export const NYC_SECTORS: readonly NYCSector[] = [
  {
    code: '11', title: 'Agriculture, Forestry, Fishing and Hunting', example: 'Indoor specialty greens grower', taxGroup: '1112',
    marketReading: 'NYC farm production and regional produce supply serve different parts of the same market. A buyer needs consistent case sizes and delivery even if the grower has a local premium.',
    demand: check('Ask produce buyers for weekly standing-order volumes, reject rates and the price they pay across seasons. Test two varieties on actual order forms.', 'agriculture', 'sales'),
    competition: check('Compare USDA county farms with regional greenhouse suppliers and wholesale distributors. Request delivered case prices, order minimums and fill-rate commitments.', 'agriculture', 'bic'),
    regulation: check('Review the lawful premises use, water use, waste and any food handling or processing triggered by washing, packaging or selling the crop.', 'wizard', 'zoning', 'premises'),
    audience: check('Start with produce managers and chef-buyers on an existing delivery route. Ask which varieties are unavailable in consistent quantities at their current suppliers.', 'agriculture', 'procurement'),
    pilot: 'Secure two weekly trial orders and run four deliveries. Record yield, usable pounds, time to pack, buyer rejection, and contribution margin after spoilage.',
  },
  {
    code: '21', title: 'Mining, Quarrying, and Oil and Gas Extraction', example: 'Permitted aggregate extraction feasibility', taxGroup: '2123',
    marketReading: 'A sales-tax row for mining activity in the city gives little information about where material is extracted. Confirm operating mines and source distances across the regional supply area.',
    demand: check('Identify civil contractors with a published material specification and a known project. Obtain needed tonnage, required grade and delivered-price thresholds.', 'procurement', 'sales'),
    competition: check('Filter the state mining inventory by active permit and material. Compare quarry, recycled-aggregate and delivered supplier quotes for the same spec.', 'mines'),
    regulation: check('Confirm whether the proposed activity is extraction, processing or resale. For extraction, confirm mined-land, environmental and exact parcel constraints with relevant agencies before pricing a site.', 'mines', 'zoning'),
    audience: check('Focus the comparison on civil works, concrete and infrastructure purchasers with repeat bulk deliveries. Verify access and delivery windows with the purchasing team.', 'procurement', 'freight'),
    pilot: 'Model a real bill of materials using three written delivered-price quotes. Gate any site commitment on water, siting, reclamation and hauling feasibility.',
  },
  {
    code: '22', title: 'Utilities', example: 'Building energy service or distributed generation pilot', taxGroup: '2211',
    marketReading: 'Taxable electric power activity mixes generation, transmission and distribution. Use building-level consumption and customer tariffs to test a specific offer.',
    demand: check('Use monthly metered use at covered buildings to identify a baseline. Ask a facility manager for a year of bills and current tariff before promising savings.', 'energy', 'psc'),
    competition: check('Compare the utility default service, eligible retail suppliers and in-house energy work. Quote the same load shape, contract term and performance obligations.', 'psc', 'energy'),
    regulation: check('Determine whether the model installs equipment, generates power or sells energy. Check applicable trade licensing, interconnection and tariff rules with the relevant utility and regulator.', 'psc', 'wizard', 'premises'),
    audience: check('Start with facilities managers for buildings with metered consumption and decision authority. Segment by load pattern and capex budget.', 'energy', 'pluto'),
    pilot: 'Use one consenting building and a documented baseline. Compare measured operating performance and actual project costs before pricing a portfolio rollout.',
  },
  {
    code: '23', title: 'Construction', example: 'Commercial tenant fit-out contractor', taxGroup: '2362',
    marketReading: 'A building permit records allowed or proposed work. Project stages, scope and delivery dates determine how much work can still be won.',
    demand: check('Identify filed alterations and recent awarded projects in the target trade. Confirm the landlord’s handover and procurement dates with whoever controls the bid.', 'premises', 'procurement'),
    competition: check('Compare awarded contractors and applicable DCWP licensees on the same scope. Check insurance, mobilization cost and which trades each firm self-performs.', 'procurement', 'dcwp'),
    regulation: check('Map the work to DOB approvals, licensed trades, permits and occupancy sign-off. Confirm which permits belong to the owner, architect or contractor.', 'premises', 'wizard'),
    audience: check('Start with commercial tenants, project managers and building owners already pricing their first upgrade. Qualify the budget and whether the space is operating during construction.', 'pluto', 'premises'),
    pilot: 'Quote a defined renovation with explicit exclusions, lead times and expected change orders. Compare labor and rework with the actual completed job.',
  },
  {
    code: '31-33', title: 'Manufacturing', example: 'Packaged specialty food production', taxGroup: '3119',
    marketReading: 'Food manufacturing is one group inside a broad sector. Verify buyers and suitable production space for the precise process and product.',
    demand: check('Get repeat wholesale orders or buyer letters for one SKU. Record pack size, retailer markup, returns and required shelf life, then compare with published context.', 'sales', 'industrial'),
    competition: check('Compare NYC co-packers and regional manufacturers for batch minimum, inventory lead time and freight. Confirm beyond a business-directory listing.', 'industrial', 'halal'),
    regulation: check('Review food processing and zoning requirements before selecting equipment. If the product is represented as halal, check certifier registration and labeling as additional requirements.', 'foodPermit', 'halalLaw', 'zoning'),
    audience: check('Interview specialty grocers, restaurant distributors or meal-program buyers. Ask for the packaging, certification and inventory turns they require from each SKU.', 'bic', 'procurement'),
    pilot: 'Use a permitted co-packer for one documented batch. Confirm certificates, traceability, reorder, yield loss, and margin before buying a production line.',
  },
  {
    code: '42', title: 'Wholesale Trade', example: 'Grocery distribution to independent stores', taxGroup: '4244',
    marketReading: 'Wholesale suppliers and grocery stores have different cost structures. Compare delivered cases and service reliability at target stores, where markup alone tells little.',
    demand: check('Ask independent stores and food-service buyers what they reorder, how often and how much stock space they have. Get commitments by case and route.', 'sales', 'bic'),
    competition: check('Start at the city wholesale markets and validate regional distributors against like-for-like delivered cases. Include suppliers that carry different brands but fill the same need.', 'bic', 'industrial'),
    regulation: check('Review business and tax registration, food warehouse handling rules and any wholesale market approvals. Confirm temperature, recall and labeling responsibilities with suppliers.', 'bic', 'wizard', 'halalLaw'),
    audience: check('Group buyer prospects by route density, order minimum and handling requirements. Verify cold-storage capacity with each decision-maker.', 'industrial', 'procurement'),
    pilot: 'Fill trial orders on one fixed route with a tight assortment. Track sold cases, fill rate, drops per hour, receivable days, and shrink.',
  },
  {
    code: '44-45', title: 'Retail Trade', example: 'Neighborhood grocery or specialty retail', taxGroup: '4451',
    marketReading: 'Taxable grocery transactions omit exempt categories, while the larger resident population includes people outside any one shop’s walkable market.',
    demand: check('Use households, income and daytime access for two candidate catchments. Count footfall by time and compare consigned or preorder basket sizes in each corridor.', 'acs', 'mta', 'sales'),
    competition: check('Compare active local stores and delivery substitutes for basket price, convenience, hours and product availability. Use storefront records to develop a list and then visit.', 'storefront', 'dcwp'),
    regulation: check('Run the exact assortment and premises through the license and occupancy checks. Food, alcohol, fuel, signage and advertised halal items can trigger different requirements.', 'wizard', 'premises', 'halal'),
    audience: check('Segment by trip mission, budget and carried basket. Ask opt-in customers which products, checkout options and delivery slots matter to them.', 'acs', 'geography'),
    pilot: 'Try a narrow selection through an existing permitted outlet. Compare weekly repeat baskets, shrink, gross margin and customer acquisition against a smaller assortment.',
  },
  {
    code: '48-49', title: 'Transportation and Warehousing', example: 'Commercial delivery and short-term storage', taxGroup: '4841',
    marketReading: 'Port throughput spans the region. A local route depends on stop density, loading constraints, and the cost of idle vehicle and driver time.',
    demand: check('Ask shippers for actual weekly lane schedules and fallback needs. Price one repeated lane with its dwell time, cargo volume and proof-of-delivery requirements.', 'freight', 'procurement'),
    competition: check('Compare parcel, courier, freight and shipper-owned fleets on their actual delivery windows and surcharge terms. Verify operating authority for like-for-like carriers.', 'fmcsa', 'freight'),
    regulation: check('Determine whether trips are interstate and what licenses apply to the fleet and cargo. Verify warehouse occupancy and loading, insurance and cold-chain conditions.', 'fmcsa', 'premises', 'wizard'),
    audience: check('Prioritize shippers with repeat stop patterns and scheduling flexibility. Separate institutional customers from on-demand drop-offs.', 'industrial', 'procurement'),
    pilot: 'Complete a controlled trial for one contracted lane. Recalculate price using actual vehicle utilization, lateness, delivery exceptions and paid driver hours.',
  },
  {
    code: '51', title: 'Information', example: 'Software publisher selling a recurring subscription', taxGroup: '5132',
    marketReading: 'A city tax line for software publishers covers a broad category. A prospective buyer may use a manual workflow or national competitor that has no local office.',
    demand: check('Identify one recurring workflow and budget owner. Interview users about measured time or error cost, then seek a paid pilot with a defined implementation limit.', 'sales', 'procurement'),
    competition: check('Compare incumbent software, shared spreadsheets and specialist services. Use public contracts to identify agencies’ purchased tools and suppliers where relevant.', 'procurement', 'dos'),
    regulation: check('Check how New York treats the product’s contract, access and customization. Identify additional privacy, security and regulated-customer requirements before exchanging customer data.', 'software', 'wizard'),
    audience: check('Define buyers by organization size, recurring workflow, system compatibility and procurement process. Prioritize buyers who control both data access and budget.', 'procurement', 'cbp'),
    pilot: 'Contract a paid pilot with a narrow workflow and agreed before-and-after measurements. Check onboarding time and willingness to renew before creating more features.',
  },
  {
    code: '52', title: 'Finance and Insurance', example: 'Small-business financial workflow or licensed service', taxGroup: '5221',
    marketReading: 'The selected tax group covers depository institutions. A new product’s opportunity depends on the activity, licensing and access to counterparties.',
    demand: check('Interview owners who already pay for the financial workflow. Establish how often they use it, actual fees, integration constraints and which problem a buyer will pay to solve.', 'dfs', 'procurement'),
    competition: check('Identify supervised firms by activity, then check federal oversight where relevant. Collect actual price disclosures and compare bank, broker and manual alternatives.', 'dfs'),
    regulation: check('Map the model to the precise activities it performs and who holds funds, sets terms or advises customers. Verify licensing and consumer protections before accepting payments or offering regulated products.', 'dfs', 'wizard', 'rights'),
    audience: check('Segment by business cash flow, transaction type and authorizing role. Track product needs independently of any religious affiliation or other protected characteristic.', 'dfs', 'rights'),
    pilot: 'Run interviews or a no-funds process prototype. Progress to a live pilot once responsibilities, permissions and customer disclosures have been confirmed.',
  },
  {
    code: '53', title: 'Real Estate and Rental and Leasing', example: 'Small commercial property or leasing service', taxGroup: '5311',
    marketReading: 'Vacancy and tax-lot use describe space conditions. The lease economics depend on condition, allowed use, concessions and tenant improvements.',
    demand: check('Use lot and storefront data to frame two submarkets. Verify recent quoted space terms, occupied and vacant listings, and the features paying tenants require.', 'pluto', 'storefront'),
    competition: check('Compare other premises a tenant could occupy or manage. Check brokers’ status and distinguish vacancy duration from stale or duplicated ads.', 'realEstate', 'storefront'),
    regulation: check('Determine whether brokering, managing or leasing owned space. Before marketing a use, verify licensing and legal use, occupancy and any site conditions.', 'realEstate', 'zoning', 'premises'),
    audience: check('Specify the tenant’s actual loading, electrical, accessibility, service and permitted-use requirements along with the term and all-in spend.', 'pluto', 'premises', 'rights'),
    pilot: 'Get written terms for three comparable units and document legal use. Calculate occupancy cost from rent, concessions and fit-out before making an offer.',
  },
  {
    code: '54', title: 'Professional, Scientific, and Technical Services', example: 'Computer systems implementation consultancy', taxGroup: '5415',
    marketReading: 'A strong services cluster can offer prospects, suppliers and competitors. Buying timelines, scoping and repeat work determine the actual entry case.',
    demand: check('Review recent requests for comparable work and interview buyer teams about budget ownership, switching windows and their required sign-off.', 'procurement', 'sales'),
    competition: check('Compare two local firms, a remote specialist and the in-house team for the same deliverables. Check public awards for vendors and actual contract scope.', 'procurement', 'dos'),
    regulation: check('Define whether the service crosses into a licensed profession. Check entity and individual credentials, contract tax treatment, and access to protected data.', 'professions', 'software', 'wizard'),
    audience: check('Choose a client segment with repeat implementation problems and authority to purchase externally. Identify the buyer, technical lead and security approver.', 'procurement', 'cbp'),
    pilot: 'Sell a fixed-price diagnostic with clear deliverables and acceptance criteria. Record time, approval delays, and paid follow-on intent.',
  },
  {
    code: '55', title: 'Management of Companies and Enterprises', example: 'Shared-services office for an operating group', taxGroup: '5511',
    marketReading: 'A headquarters that manages affiliates and a consultancy serving outside clients fall under different activities. Confirm the entity’s operational role before benchmarking.',
    demand: check('List which affiliates would fund the office, what work they would transfer and what a central service would cost each unit. Confirm this with affiliate decision-makers.', 'naics', 'qcew'),
    competition: check('Compare running the function locally, centrally, or with a vendor. Use providers’ actual contract fees and transition costs to compare the same workload.', 'procurement', 'cbp'),
    regulation: check('Review legal structure, qualification, service agreements and related-party costs. Check required employer registration and licensed activities for the office.', 'dos', 'professions', 'wizard'),
    audience: check('Map internal owners, operating teams and their service levels. Use borough labor context when comparing possible office locations.', 'qcew', 'pluto'),
    pilot: 'Move one measurable internal process for one affiliate. Capture costs, turnaround and rework versus the current process before adding responsibilities.',
  },
  {
    code: '56', title: 'Administrative and Support and Waste Management and Remediation Services', example: 'Commercial cleaning and facilities support', taxGroup: '5617',
    marketReading: 'Cleaning and buildings services have their own demand and operating rules within a wide sector that includes staffing and waste.',
    demand: check('Use property records to find building types that procure the work. Ask managers for actual occupied square feet, frequency and renewal dates.', 'pluto', 'procurement'),
    competition: check('Compare awards and active contractors for the same scope, including staffing, consumables and special-hours fees. For trade waste, use BIC’s approved list.', 'procurement', 'bic'),
    regulation: check('Check whether work includes regulated carting, remediation or staffing. Review worker safety and license obligations for the exact activities in the contract.', 'bic', 'wizard'),
    audience: check('Segment property managers by site portfolio, staffing access and required service level. Validate the decision-maker’s contract term and insurance requirements.', 'pluto', 'procurement'),
    pilot: 'Deliver one building contract with agreed inspection criteria. Compare observed labor hours, route travel, consumables and rebid margin.',
  },
  {
    code: '61', title: 'Educational Services', example: 'After-school tutoring or skills instruction', taxGroup: '6116',
    marketReading: 'Public enrollment establishes a base population. Family willingness to pay depends on subject, format, schedule and available school and nonprofit alternatives.',
    demand: check('Use enrollment and neighborhood data to distinguish grade groups. Ask parents or institutions about the exact format and run prepaid or budget-approved trial registration.', 'education', 'acs'),
    competition: check('Check public programs, nonprofit and private tutoring, and remote options. Collect hours, capacity and aligned prices rather than assuming geographic availability.', 'education', 'procurement'),
    regulation: check('Verify rules for the format, age group and premises. When care, special education, occupational training or credentials are involved, confirm relevant approvals independently.', 'education', 'wizard', 'premises'),
    audience: check('Identify who pays and who participates. Select classes by expressed learning needs, language accessibility and a workable schedule.', 'education', 'acs'),
    pilot: 'Run a paid short cohort using only a confirmed format and venue. Track attendance, completion, cost per student and repeat signups.',
  },
  {
    code: '62', title: 'Health Care and Social Assistance', example: 'Outpatient support service or referral partnership', taxGroup: '6214',
    marketReading: 'Employment and taxable transactions do not measure unmet care. Compare appointment access and authorized provider capacity by service line.',
    demand: check('Identify a service with dated referral delays or scheduling problems reported by providers. Validate whether a payer or partner funds the relevant work.', 'health', 'acs'),
    competition: check('Use official provider profiles to identify clinics and comparable services. Confirm current appointment availability, eligibility and coverage directly.', 'health', 'professions'),
    regulation: check('Distinguish clinical and nonclinical work. Confirm facility approvals, professional licensure, privacy and handling of health information before delivering the service.', 'health', 'professions', 'wizard'),
    audience: check('Define eligibility by service needs, payers and accessibility. Use opted-in partner feedback without identifying individuals in public evidence.', 'health', 'rights'),
    pilot: 'Test an agreed referral or scheduling workflow with an authorized partner. Measure turnaround, completed referrals and cost without collecting unnecessary health data.',
  },
  {
    code: '71', title: 'Arts, Entertainment, and Recreation', example: 'Ticketed cultural program or recreation studio', taxGroup: '7139',
    marketReading: 'Grant records, attendance and taxes describe different parts of the market. Event timing and fixed venue costs matter more than borough-wide interest alone.',
    demand: check('Identify a format and time slot, compare observed local calendars, and test paid reservations against total venue costs.', 'culture', 'sales', 'mta'),
    competition: check('Compare fund-supported, independent and commercial programs within the same time and price brackets. Confirm venue capacity and recently announced dates.', 'culture', 'procurement'),
    regulation: check('Confirm event permits, lawful occupancy, accessibility and insurance with the venue. Check additional food, alcohol and music rights for the activities included.', 'events', 'premises', 'rights'),
    audience: check('Segment by price, program interest and time of day. Validate travel access and organizer channels rather than treating all neighborhood residents as potential buyers.', 'mta', 'acs'),
    pilot: 'Pre-sell a single time slot before expanding. Track bookings, attendance, staffing expenses, contribution margin and interest in another event.',
  },
  {
    code: '72', title: 'Accommodation and Food Services', example: 'Restaurant or certified halal catering', taxGroup: '7225',
    marketReading: 'Restaurant taxable transactions are useful market context. Menu niche, kitchen format and actual catering buyers need separate tests.',
    demand: check('Compare observed taxable restaurant activity with dated menu prices, traffic at meal times and quote requests from event or institutional buyers.', 'sales', 'mta', 'mealBuy'),
    competition: check('Build a deduplicated restaurant list by establishment ID. Compare like-for-like serving formats and confirm current menu, certification claims and delivery reach.', 'restaurants', 'halal'),
    regulation: check('Check restaurant, shared-kitchen, mobile or temporary permits for the format. For food represented as halal, check applicable state filing, display and certifier responsibilities.', 'foodPermit', 'halal', 'halalLaw'),
    audience: check('Ask consenting customers and buyers about actual dietary preferences, service format, certification expectations and price limits.', 'meals', 'rights'),
    pilot: 'Use a licensed kitchen for a small preorder or catering trial. Measure portions sold, on-time delivery, direct food cost and repeat orders before signing a lease.',
  },
  {
    code: '81', title: 'Other Services (except Public Administration)', example: 'Appointment-led personal care business', taxGroup: '8121',
    marketReading: 'Personal care is one part of a sector that also includes repairs and associations. A business needs repeat visits at sustainable staffing and space costs.',
    demand: check('Compare neighborhood access and published taxable activity, then test willingness to book one defined appointment with a real price.', 'acs', 'sales'),
    competition: check('Check licensed establishments and home or mobile substitutes. Compare service duration, booking lead times and qualified staff availability.', 'personalCare', 'dcwp'),
    regulation: check('Verify establishment and worker licensing for the specific service. Review sanitation, premises and accessibility conditions before making appointments.', 'personalCare', 'wizard', 'premises'),
    audience: check('Segment by bookings, convenience and express customer preferences. Ask about privacy and access without assuming requirements based on religion or identity.', 'acs', 'rights'),
    pilot: 'Test bookable slots in an appropriately licensed premises. Measure utilization, rebooking rate, sanitation time, supplies and contribution per staffed hour.',
  },
  {
    code: '92', title: 'Public Administration', example: 'Supplier to New York City agencies', taxGroup: '9211',
    marketReading: 'Public Administration describes government establishments. A supplier’s own sector follows the goods or services it sells. Contract history is the useful buying evidence.',
    demand: check('Read upcoming procurement plans and past awards for one agency and category. Separate a solicitation, registered contract and actual spending.', 'procurement'),
    competition: check('Compare vendors with relevant awards, matching scope and eligibility. Verify current vendor status and whether subcontracting was used.', 'procurement', 'dos'),
    regulation: check('Check solicitation-specific vendor registration, insurance, certification, compliance and reporting. Public administration QCEW uses federal, state and local ownership.', 'procurement', 'qcew'),
    audience: check('Find the buying agency, end-user program, procuring unit and budget cycle. Use actual procurement requirements for qualification.', 'procurement'),
    pilot: 'Qualify one published opportunity without submitting. Draft the evidence checklist, cost proposal and delivery schedule against its actual requirements.',
  },
];
