import type { CityLaunchResearch } from './cityLaunchRoutes.ts';

/** Bounded official-source research. No personal assessment or completed actions. */
export const MANILA_LAUNCH_RESEARCH: CityLaunchResearch = {
  "cityId": "manila",
  "cityName": "Manila",
  "sources": {
    "ph-adb-fia-summary": {
      "title": "Foreign Investments Act amendment: RA 11647",
      "agency": "Asian Development Bank, Law and Policy Reform Program",
      "url": "https://lpr.adb.org/resource/foreign-investments-act-1991-amended-republic-act-no-11647-philippines",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Conditional foreign ownership; separate export-enterprise and domestic-market provisions. Institutional legal summary, not a Philippine regulator determination.",
      "scope": "Philippines national law summary",
      "policyDates": [
        {
          "date": "2022-03-02",
          "meaning": "Date associated with RA 11647, not independently verified commencement of the law."
        }
      ]
    },
    "ph-sec-esparc": {
      "title": "SEC eSPARC registration gateway",
      "agency": "Securities and Exchange Commission",
      "url": "https://esparc.sec.gov.ph/application",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Registration routes, ZERO/eSECURE/eSAP authentication and post-registration Philippine Business Hub routing.",
      "scope": "Philippines national company and employer-registration routing"
    },
    "ph-dti-faq-2022": {
      "title": "FAQs on DTI Services, August 2022",
      "agency": "Department of Trade and Industry",
      "url": "https://dtiwebfiles.s3-ap-southeast-1.amazonaws.com/FAQs%20on%20DTI%20Services%20as%20of%20Aug%202022.pdf",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Sole-proprietor business names, conditional foreign-national authority and separate city or municipal permission to operate.",
      "scope": "Philippines national guidance, dated August 2022; not a verified 2026 filing checklist",
      "policyDates": [
        {
          "date": "2022-08",
          "meaning": "Publication month stated in the document; no exact day supplied."
        }
      ]
    },
    "ph-bir-rmc91-2024": {
      "title": "RMC 91-2024 registration-procedure digest",
      "agency": "Bureau of Internal Revenue",
      "url": "https://bir-cdn.bir.gov.ph/BIR/pdf/RMC%20No.%2091-2024%20Digest.pdf",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Registration timing, filing channels, books and removal of the annual registration fee.",
      "scope": "Philippines national taxpayer registration",
      "policyDates": [
        {
          "date": "2024-08-14",
          "meaning": "Circular issue date."
        },
        {
          "date": "2024-01-22",
          "meaning": "Stated effective cessation of the annual BIR registration fee."
        }
      ]
    },
    "manila-renewal-2026": {
      "title": "Resolution No. 35 S2026",
      "agency": "City Council of Manila",
      "url": "https://citycouncilofmanila.com.ph/city_resolutions/resolution-no-35-s2026/",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "A year-specific City of Manila business-permit renewal and business-tax/fee payment extension.",
      "scope": "City of Manila only; 2026 renewal cycle",
      "policyDates": [
        {
          "date": "2026-01-20",
          "meaning": "Resolution date."
        },
        {
          "date": "2026-02-13",
          "meaning": "End of the stated 2026 extension, not a standing annual deadline."
        }
      ]
    },
    "manila-fees-pia-2026": {
      "title": "Manila updates business garbage fees after a decade",
      "agency": "Philippine Information Agency",
      "url": "https://pia.gov.ph/news/manila-updates-business-garbage-fees-after-a-decade/",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Official reporting on revised business garbage charges and eSOA assessment verification.",
      "scope": "City of Manila business charges, not all Metro Manila",
      "policyDates": [
        {
          "date": "2026-01-09",
          "meaning": "Article publication date."
        },
        {
          "date": "2025-12-01",
          "meaning": "Reported approval date of Ordinance 9151, not independently verified publication/effectivity."
        }
      ]
    },
    "ph-bi-9g": {
      "title": "Pre-arranged Employment Visa (9G)",
      "agency": "Bureau of Immigration",
      "url": "https://immigration.gov.ph/pre-4-arranged-employment-visa-9g/",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Separate commercial-employment visa process and warning that the displayed fee table is old.",
      "scope": "Philippines national immigration",
      "policyDates": [
        {
          "date": "2014-03-06",
          "meaning": "Date printed on the fee table; do not treat those amounts as current prices."
        }
      ]
    },
    "ph-aep-change-pna-2026": {
      "title": "DOLE simplifies alien employment permit application",
      "agency": "Philippine News Agency",
      "url": "https://www.pna.gov.ph/article/dole-simplifies-alien-employment-permit-application",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Government reporting on DO 248-C and its publication-dependent effectivity.",
      "scope": "Philippines national labor-permit policy announcement, not the signed order",
      "policyDates": [
        {
          "date": "2026-10-29",
          "meaning": "Government article publication date; exact legal effective date was not established."
        }
      ]
    }
  },
  "routes": [
    {
      "id": "manila-establishment-route",
      "title": "Launch in City of Manila",
      "summary": "Separate national ownership and registration decisions from City of Manila operating permission, tax readiness, employer registration and individual work authorization.",
      "appliesTo": "Foreign founders or teams assessing a business establishment specifically in City of Manila.",
      "outsideScope": "Other Metro Manila LGUs, guaranteed foreign-ownership or visa eligibility, sector-specific licensing opinions, incentive awards and completed applications.",
      "decisionGate": "Which activity, ownership, vehicle, exact premises and team roles define the route, and which agency evidence is still needed before launch?",
      "reviewedAt": "2026-11-06",
      "steps": [
        {
          "id": "manila-screen-ownership",
          "title": "Screen activity and ownership",
          "scope": "Philippines national",
          "action": "Describe every activity, proposed foreign ownership, target customers and export share. Obtain the applicable ownership and capitalization analysis before choosing the entity.",
          "finding": "ADB’s RA 11647 summary distinguishes export enterprises from domestic-market enterprises and describes conditional foreign participation. This supports separate activity and market-orientation gates, not one universal foreign-investment minimum.",
          "appliesWhen": "Foreign individuals or companies will own, control or invest in the business.",
          "evidenceToCollect": "Activity description, ownership chart, domestic/export plan and regulator or adviser confirmation of the applicable statutory route.",
          "caveat": "The summary is not the current Negative List or a consolidated sector-law checklist. Exact thresholds, sector caps and exception eligibility remain unverified in this route.",
          "sourceIds": [
            "ph-adb-fia-summary"
          ]
        },
        {
          "id": "manila-choose-vehicle",
          "title": "Choose SEC or DTI route",
          "scope": "Philippines national",
          "action": "Decide whether the applicant is a new Philippine corporation or partnership, an existing foreign company, or an individual sole proprietor. Identify the responsible signatories.",
          "finding": "SEC’s eSPARC supports corporations, partnerships and foreign-company applications with electronic authentication. DTI’s dated guide distinguishes sole-proprietor business-name registration and says foreign nationals need statutory authority and the relevant sole-proprietorship certificate or authority.",
          "appliesWhen": "A legal vehicle or registered business name is needed for the proposed operation.",
          "evidenceToCollect": "Chosen vehicle, activity and ownership details, proposed name, signatories and any required foreign-national authority.",
          "caveat": "Do not equate OneSEC branding with guaranteed one-day approval. The DTI document is from August 2022; verify present requirements and fees with DTI before filing.",
          "sourceIds": [
            "ph-sec-esparc",
            "ph-dti-faq-2022"
          ]
        },
        {
          "id": "manila-verify-local-permit",
          "title": "Verify Manila operating permission",
          "scope": "City of Manila and the establishment’s barangay",
          "action": "Confirm the exact premises are within City of Manila. Check permitted use and obtain the current Bureau of Permits requirements for that activity, property and barangay.",
          "finding": "DTI distinguishes registered identity from permission to operate and directs businesses to the city or municipality where they are located. Manila’s Council separately documents its own business-permit and license renewal process.",
          "appliesWhen": "The business will operate from premises in City of Manila.",
          "evidenceToCollect": "Exact address and barangay, lease or ownership evidence, current city checklist, applicable premises/sector clearances and issued operating permit.",
          "caveat": "This is not a Metro Manila-wide permit route. Current Manila clearance, insurance, inspection, cost and timing requirements were not fully verified; ask the city rather than importing another LGU’s checklist.",
          "sourceIds": [
            "ph-dti-faq-2022",
            "manila-renewal-2026"
          ]
        },
        {
          "id": "manila-register-taxpayer",
          "title": "Prepare tax registration",
          "scope": "Philippines national; appropriate BIR Revenue District Office",
          "action": "Record relevant SEC, DTI and LGU document dates and the first-sale plan. Confirm the correct RDO, registration channel, tax types, books and invoicing arrangements.",
          "finding": "RMC 91-2024 requires registration by commencement, using the first sale or the 30-day trigger following relevant registration/permit documents, whichever comes first. It lists electronic and RDO channels, treats books separately and records cessation of the ₱500 annual registration fee.",
          "appliesWhen": "A taxable business or branch is being established.",
          "evidenceToCollect": "Registration documents and dates, TIN/COR, RDO confirmation, registered tax types and books/invoicing evidence.",
          "caveat": "Do not wait 30 days if the first sale occurs earlier. Registration is not proof all tax obligations are complete; VAT, withholding, filing schedules and invoice rules need a fact-specific check.",
          "sourceIds": [
            "ph-bir-rmc91-2024"
          ]
        },
        {
          "id": "manila-clear-team-work",
          "title": "Clear employer and work status",
          "scope": "Philippines national; employer and individual-worker requirements",
          "action": "Confirm employer registrations, then review each foreign founder or worker’s role, compensation, immigration status and proposed start date with the relevant agencies.",
          "finding": "SEC offers post-registration routing for company TIN and SSS, Pag-IBIG and PhilHealth employer numbers. BI publishes a separate commercial 9(g) process. PNA reported an October 2026 AEP amendment whose legal commencement depends on newspaper publication.",
          "appliesWhen": "The business will hire staff or a foreign founder or team member intends to work in the Philippines.",
          "evidenceToCollect": "Employer numbers, payroll-compliance plan, role and employment documents, applicable labor permit/exemption evidence and immigration authorization.",
          "caveat": "Share ownership and company registration do not establish permission to work. Confirm the operative AEP rules before relying on a filing destination, checklist or processing period. BI’s displayed fee table is dated 2014.",
          "sourceIds": [
            "ph-sec-esparc",
            "ph-bi-9g",
            "ph-aep-change-pna-2026"
          ]
        },
        {
          "id": "manila-calendar-renewal",
          "title": "Calendar renewal and assessed fees",
          "scope": "City of Manila permit year; national filings separately",
          "action": "Confirm the next permit-year deadline and any new extension. Obtain the city’s assessment and separately calendar entity, tax, employer and individual authorization obligations.",
          "finding": "Manila Resolution 35 extended the 2026 renewal and related payment period through 13 February 2026. PIA reports revised business garbage charges based on industry and waste output, with owners directed to verify eSOA assessments.",
          "appliesWhen": "A Manila establishment is renewing permission or budgeting recurring city charges.",
          "evidenceToCollect": "Current-year renewal notice, eSOA, activity classification, required financial evidence and separate national/person-specific compliance calendar.",
          "caveat": "The 2026 extension is historical, not the 2027 deadline. There is no single verified Manila setup price; check current charges and later amendments before budgeting.",
          "sourceIds": [
            "manila-renewal-2026",
            "manila-fees-pia-2026"
          ]
        }
      ]
    }
  ],
  "limits": [
    "Read on 2026-11-06. A read date is not a legal effective date or proof that no later amendment exists. This is a research starting point, not legal, tax, investment or immigration clearance.",
    "Local scope is City of Manila. Makati, Taguig, Quezon City and other Metro Manila/NCR jurisdictions require their own LGU workflows; national registrations do not replace local operating permission.",
    "Current capital thresholds and sector ownership percentages are intentionally not asserted. RA 11647 was body-read on non-government Lawphil (https://lawphil.net/statutes/repacts/ra2022/ra_11647_2022.html), but that mirror is not included in the official source registry. Official Supreme Court/Senate copies returned 403. The ADB source is an institutional summary only.",
    "Official DFA indexed content identifies a 13th Foreign Investment Negative List under EO 113 dated 2026-04-13 (https://genevapm.dfa.gov.ph/resources/doing-business), but direct retrieval returned 404. The underlying order was not read. Do not describe the 2022 list as current or use an unverified list to decide sector eligibility.",
    "The current Manila permit checklist remains incomplete: the archived 2020 and 2021 Bureau of Permits PDFs returned 403. The official Council record for Ordinance 8754 was read only for title/scope/date; its full PDF exceeded the retrieval size limit. No current exhaustive clearance list, turnaround or total cost is claimed.",
    "The production DTI BNRS FAQ returned 403. A readable DTI test-subdomain mirror is excluded from sources and is not an application destination. The included August 2022 departmental PDF supports basic route distinctions, not current filing fees or a tested production workflow.",
    "The signed 2026 AEP amendments and exact October publication/effectivity were not read. The June DOLE centralization announcement (https://dole.gov.ph/news/secretary-tolentino-orders-full-centralization-of-aep-processing-nationwide/) and October DOLE announcement (https://dole.gov.ph/news/dole-moves-to-simplify-aep-processing/) returned 403. The PNA body-read report supports an effectivity warning, not a current approval-time guarantee.",
    "Manila’s 2027 renewal deadline and later fee amendments were not verified. The 2026 extension is not a standing deadline. BI’s page expressly dates its displayed fee table to 2014, so no immigration prices are reproduced.",
    "No filing, identity upload, payment, employer registration or individual eligibility determination has been completed. Regulated sectors, retail, professional practice, premises restrictions, incentives and other special regimes need additional official review."
  ]
};
