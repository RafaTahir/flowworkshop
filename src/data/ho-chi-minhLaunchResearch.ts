import type { CityLaunchResearch } from './cityLaunchRoutes.ts';

/** Bounded official-source research. No personal assessment or completed actions. */
export const HO_CHI_MINH_LAUNCH_RESEARCH: CityLaunchResearch = {
  "cityId": "ho-chi-minh-city",
  "cityName": "Ho Chi Minh City",
  "routes": [
    {
      "id": "foreign-invested-services",
      "title": "Foreign-invested services company",
      "summary": "Plan the actual activity, entity sequence, site and people separately. The 2026 framework is not a one-certificate permission to operate.",
      "appliesTo": "A proposed foreign-invested company providing software, business or professional services from a Ho Chi Minh City base; activity classification must be checked before this route is used.",
      "outsideScope": "Acquisitions, regulated financial services, retail or food operations, construction and industrial projects, tax incentives and special-zone fast-track eligibility are not resolved. No company or person has been assessed.",
      "decisionGate": "Can the activity, investment project, company dossier, exact premises and founder work route all be documented under the rules applying on the intended dates?",
      "reviewedAt": "2026-11-06",
      "steps": [
        {
          "id": "hcm-market-access",
          "title": "Separate market access from operating conditions",
          "scope": "Vietnam national rules; HCMC is the intended base",
          "action": "Describe every revenue-producing activity, then ask for its current foreign-investor and operating-condition classification.",
          "finding": "Article 8 covers foreign-investor market-access restrictions, including ownership, form and scope. Article 7 separately covers conditional business activities. A company registration alone does not satisfy every operating condition.",
          "appliesWhen": "Before choosing shareholders, promising services or relying on a generic “software company” description.",
          "evidenceToCollect": "A business-line assessment matching the actual services, ownership and applicable treaty position, with the authority or adviser and source date.",
          "caveat": "These are separate checks, not a conclusion that the proposed activity is unrestricted or licensed.",
          "sourceIds": [
            "investmentLaw"
          ]
        },
        {
          "id": "hcm-entity-sequence",
          "title": "Choose the entity and IRC sequence deliberately",
          "scope": "Vietnam foreign-invested entity and investment project",
          "action": "Document the sequence and its deadlines before incorporation.",
          "finding": "Article 19 allows entity establishment before IRC procedures. Decree 96 Article 72 requires that route to complete the IRC within 12 months of establishment and prohibits implementing the investment project before IRC issuance or adjustment is completed.",
          "appliesWhen": "If considering entity-first registration rather than completing investment procedures first.",
          "evidenceToCollect": "A written sequence, establishment date, IRC timetable and start-of-project hold point.",
          "caveat": "The 12-month window is not permission to trade for 12 months without the project approvals. Charter capital and total project investment are not automatically the same.",
          "sourceIds": [
            "investmentLaw",
            "investmentDecree"
          ]
        },
        {
          "id": "hcm-company-dossier",
          "title": "Use the current company dossier and disclose ownership",
          "scope": "Vietnam single-member LLC example",
          "action": "Choose the company form and confirm the current filing pack rather than reusing an old template.",
          "finding": "The official single-member LLC guide lists application, charter, beneficial-owner list if any, and identity/legal evidence. It calls for consular legalization of foreign organizational legal documents and now links forms under Circular 121/2026.",
          "appliesWhen": "When a single-member LLC is the intended form; other structures require their own dossier.",
          "evidenceToCollect": "Current form version, ownership/control map, legalization and translation assessment, and confirmation of how the chosen investment sequence affects the pack.",
          "caveat": "The generic page also lists an IRC. Reconcile it with the entity-first provisions rather than claiming either that every filing requires a prior IRC or that all foreign filers can omit it.",
          "sourceIds": [
            "companyDossier",
            "registrationAmendment",
            "investmentDecree"
          ]
        },
        {
          "id": "hcm-site-authority",
          "title": "Verify the exact site and current authority",
          "scope": "HCMC address; national investment rules and administrative structure",
          "action": "Identify the present address and authority, then check lawful use and project compatibility before committing to a lease.",
          "finding": "Decree 96 requires location-use evidence and planning conformity for the described IRC route. Investment authorities differ inside and outside relevant zones. District-level administrations ceased operating from 1 July 2025 under the two-tier reform.",
          "appliesWhen": "Before using a former district address, signing premises or assuming an industrial-zone route applies to an ordinary office.",
          "evidenceToCollect": "Current ward/commune and provincial authority, zone status, landlord/location-use documents and activity-specific premises assessment.",
          "caveat": "Flow has not checked a particular address, lease, building, fire approval or local operating permit. The globe marker does not define an administrative or licensing boundary.",
          "sourceIds": [
            "investmentDecree",
            "investmentLaw",
            "twoTierAuthority"
          ]
        },
        {
          "id": "hcm-founder-work",
          "title": "Match the work route to the actual start date",
          "scope": "Vietnam foreign founder or employee working locally",
          "action": "Assess work permission independently from owning or incorporating the business.",
          "finding": "Government guidance on Decree 219/2025 describes an employer need/permit request and provincial-level authority. A separate October 2026 announcement states Decree 393/2026 starts on 5 December 2026; its announced exemption categories must not be treated as already effective on the read date.",
          "appliesWhen": "When a foreign founder or employee will perform work in Vietnam, especially across the announced December change.",
          "evidenceToCollect": "Role, employer, intended start date and a qualified assessment of the applicable permit or exemption-confirmation and immigration process.",
          "caveat": "Ownership alone does not establish a work exemption. Flow has not determined anyone’s category, required evidence or transition treatment; verify the rules and filing route for the actual date.",
          "sourceIds": [
            "workPermit2025",
            "workPermitUpcoming"
          ]
        },
        {
          "id": "hcm-investment-reporting",
          "title": "Assign the investment-reporting calendar",
          "scope": "Economic organizations implementing investment projects under Decree 96",
          "action": "Nominate who will maintain the investment records and confirm the applicable reporting regime.",
          "finding": "Article 94 describes reports to local investment-registration and statistics authorities: quarterly before the next quarter’s first-month tenth, and annually before 31 March of the following year, with specified operational and investment information.",
          "appliesWhen": "After establishing an entity implementing an investment project covered by these provisions.",
          "evidenceToCollect": "Responsible person, reporting account/access, project-record owner and authority-confirmed calendar.",
          "caveat": "These Article 94 deadlines are not the complete investment-reporting calendar. Separately confirm supervision and assessment reporting under Decree 19/2026 as amended by Article 99 of Decree 96. Company, tax, invoice, payroll and social-insurance calendars also need separate research.",
          "sourceIds": [
            "investmentDecree"
          ]
        }
      ]
    }
  ],
  "sources": {
    "investmentLaw": {
      "title": "Law on Investment 143/2025/QH15, Articles 7, 8, 19, 26–28 and 51",
      "agency": "Viet Nam Government News, official English translation",
      "url": "https://en.baochinhphu.vn/viet-nams-law-on-investment-2025-111260731145214387.htm",
      "scope": "Vietnam national investment law; English translation is a research aid",
      "supports": "Separate foreign-investor market access from operating conditions; entity-first option; IRC scope and responsible authorities.",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "policyDates": [
        {
          "date": "2026-03-01",
          "meaning": "General commencement, subject to the express exceptions in Article 51."
        },
        {
          "date": "2026-07-01",
          "meaning": "Article 7 and Appendix IV conditional business-investment provisions commence."
        }
      ]
    },
    "investmentDecree": {
      "title": "Decree 96/2026/ND-CP, Articles 36, 39, 72 and 94",
      "agency": "Ho Chi Minh City Investment and Trade Promotion Centre (ITPC)",
      "url": "https://itpc.hochiminhcity.gov.vn/web/en/investors/how_to_invest/law/-/asset_publisher/Hy1pCW2RfofC/content/decree-no-96-2026-nd-cp?inheritRedirect=true",
      "scope": "Vietnam national implementation rules, hosted by HCMC ITPC",
      "supports": "Entity-first market-access commitment, 12-month IRC deadline, project-start restriction, site evidence and investor reporting.",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "policyDates": [
        {
          "date": "2026-03-31",
          "meaning": "Signing date and general commencement under Article 111; Articles 11 and 12 are excepted."
        },
        {
          "date": "2026-07-01",
          "meaning": "Articles 11 and 12 commence."
        }
      ]
    },
    "companyDossier": {
      "title": "Single-member limited liability company: new establishment dossier",
      "agency": "National Business Registration Portal",
      "url": "https://dangkykinhdoanh.gov.vn/vn/Pages/Noidunghuongdan.aspx?htID=18&lhID=3",
      "scope": "Vietnam single-member LLC; not every company form or investment sequence",
      "supports": "Application, charter, beneficial-owner list if any, identity/legal evidence and foreign-entity legalization; current page names forms under Circular 121/2026.",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read"
    },
    "registrationAmendment": {
      "title": "Decree 296/2026/ND-CP: amendment metadata",
      "agency": "National Business Registration Portal",
      "url": "https://dangkykinhdoanh.gov.vn/vn/pages/ChiTietVanBan.aspx?TypeVB=1&vID=27049",
      "scope": "Vietnam enterprise-registration amendment register; metadata only",
      "supports": "Official register identifies amendment of Decree 168/2025 and the stated issuance/effective date. Full amendment contents not assessed here.",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "policyDates": [
        {
          "date": "2026-07-23",
          "meaning": "Register gives this as both issuance and commencement date."
        }
      ]
    },
    "workPermit2025": {
      "title": "Fresh regulations on work permit issuance to foreign workers",
      "agency": "Viet Nam Government News",
      "url": "https://en.baochinhphu.vn/fresh-regulations-on-work-permit-issuance-to-foreign-workers-111250808104813884.htm",
      "scope": "Vietnam foreign-worker process under Decree 219/2025; not a personal assessment",
      "supports": "Employer need/permit request and provincial-level authority; separate exemption categories and evidence.",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "policyDates": [
        {
          "date": "2025-08-07",
          "meaning": "Source states Decree 219/2025 took effect on this date."
        }
      ]
    },
    "workPermitUpcoming": {
      "title": "Cases in which foreign workers are not required to apply for work permit",
      "agency": "Viet Nam Government News",
      "url": "https://en.baochinhphu.vn/cases-in-which-foreign-workers-are-not-subject-to-work-permit-requirements-111261022085318854.htm",
      "scope": "Vietnam announced Decree 393/2026; future at the 6 November 2026 read date",
      "supports": "Announced exemption changes are expressly future-dated; do not apply December rules to a November start.",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "policyDates": [
        {
          "date": "2026-12-05",
          "meaning": "Source states Decree 393/2026 shall take effect. This was future-dated when read."
        }
      ]
    },
    "twoTierAuthority": {
      "title": "National Assembly passes Constitutional amendments",
      "agency": "Viet Nam Government News",
      "url": "https://en.baochinhphu.vn/national-assembly-passes-constitutional-amendments-111250616161247654.htm",
      "scope": "Vietnam nationwide administrative structure; not a HCMC address lookup",
      "supports": "District-level administrations cease operations and governance moves to provincial and communal levels.",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "policyDates": [
        {
          "date": "2025-07-01",
          "meaning": "District-level administrations cease operations under the described reform."
        }
      ]
    }
  },
  "limits": [
    "Source bodies were read on 6 November 2026. Read dates, issuance dates and commencement dates are separate; this is not a continuing-freshness guarantee.",
    "National investment rules are not HCMC neighbourhood data. No premises, local permit, rent, customer demand, wage quote or administrative-boundary map has been verified for a specific site.",
    "The single-member LLC portal dossier still lists an IRC while the newer investment framework permits an entity-first sequence. Confirm the live filing treatment with the responsible authority instead of treating the generic list as a universal sequence.",
    "Decree 393/2026 was announced with a 5 December 2026 commencement, future when read. Its full transition, confirmation and implementation rules have not been assessed.",
    "The investment-decree and law links are official-hosted English translations. The applicable Vietnamese text and current authority interpretation must be checked before relying on a legal conclusion.",
    "Current tax, invoice, social-insurance, banking, sector-specific work qualifications and full premises procedures remain gaps. This route does not supply a launch-cost total or eligibility decision.",
    "Separate government pages about the HCMC merger and industrial-zone authority returned 502/timeout. Their search snippets are not used as verified source claims here."
  ]
};
