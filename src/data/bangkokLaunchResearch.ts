import type { CityLaunchResearch } from './cityLaunchRoutes.ts';

/** Bounded official-source research. No personal assessment or completed actions. */
export const BANGKOK_LAUNCH_RESEARCH: CityLaunchResearch = {
  "cityId": "bangkok",
  "cityName": "Bangkok",
  "sources": {
    "th-dbd-formation": {
      "title": "First Step of Starting Business in Thailand",
      "agency": "Department of Business Development, Foreign Business Administration Division",
      "url": "https://www.boi.go.th/upload/content/20230615%20EN%20DBD.pdf",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Two-promoter formation baseline; foreign-entity classification; separate FBL and certificate routes.",
      "scope": "Thailand national. DBD-authored presentation hosted by BOI; current exemptions require separate checking.",
      "policyDates": [
        {
          "date": "2023-06-15",
          "meaning": "Presentation date, not a confirmation that all listed exemptions remain current."
        }
      ]
    },
    "th-boi-guide-2026": {
      "title": "Investment Promotion Guide 2026",
      "agency": "Thailand Board of Investment",
      "url": "https://www.boi.go.th/upload/content/BOI_A_Guide_EN.pdf?v=20260607125432",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Conditional BOI project route and activity 8.1.1 development requirements.",
      "scope": "Thailand national; project-specific conditions. Live PDF body says 2026 despite older search metadata.",
      "policyDates": [
        {
          "date": "2026-07",
          "meaning": "Guide preface/edition date. Check subsequent announcements before applying."
        }
      ]
    },
    "th-mfa-non-b": {
      "title": "Non-Immigrant Visa B: Business and Work",
      "agency": "Ministry of Foreign Affairs",
      "url": "https://www.mfa.go.th/en/publicservice/non-immigrant-visa-b-for-business-and-work?cate=5d5bcb4e15e39c30600068d3",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Visa and work permission are separate; relevant visa does not alone authorize starting work.",
      "scope": "Thailand national framework; old checklist details need mission-specific refresh.",
      "policyDates": [
        {
          "date": "2019-08-20",
          "meaning": "Page publication date."
        },
        {
          "date": "2022-11-30",
          "meaning": "Page update date, not a 2026 procedural verification."
        }
      ]
    },
    "th-mol-eworkpermit": {
      "title": "e-WorkPermit for Foreign Business Executives",
      "agency": "Ministry of Labour",
      "url": "https://www.mol.go.th/en/news/labour-minister-presents-work-permits-to-foreign-business-executives-highlights-e-workpermit-as-a-convenient-transparent-and-accountable-solution-for-migrant-workers",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Electronic permit application and approval, followed by identity/biometric appointment and collection.",
      "scope": "Thailand national administrative workflow, including foreign professionals; no eligibility guarantee.",
      "policyDates": [
        {
          "date": "2025-10-13",
          "meaning": "National platform launch date reported in the article."
        },
        {
          "date": "2025-10-24",
          "meaning": "Article publication date; event occurred 2025-10-15."
        }
      ]
    },
    "th-rd-vat": {
      "title": "Value Added Tax",
      "agency": "Revenue Department",
      "url": "https://www.rd.go.th/english/6043.html",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "VAT threshold, registration timing and monthly return requirement, with activity exemptions.",
      "scope": "Thailand national VAT guidance. Current rates, e-filing extensions and cross-border classification not resolved.",
      "policyDates": [
        {
          "date": "2020-11-23",
          "meaning": "Page last updated date. Read date is not a freshness guarantee."
        }
      ]
    },
    "th-sso-employer": {
      "title": "Employer registration for Social Security and Workmen’s Compensation Funds",
      "agency": "Social Security Office / Government Public-Service Information Portal",
      "url": "https://info.go.th/procedure/94e56d2e-9ff5-4650-97f8-e9decf925d4c/view",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "First-employee employer/insured-worker registration trigger and 30-day deadline.",
      "scope": "Thailand national duty; Bangkok area-office routing. Publication/update date not visible."
    },
    "bkk-food-license": {
      "title": "New food-selling or storage premises license",
      "agency": "Bangkok Metropolitan Administration",
      "url": "https://gov.bangkok.go.th/ServiceDetail?id=8e02a846-0fb9-438a-a35a-60c458937e2b",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Food-premises license above 200 m² and pre-construction land/building checks.",
      "scope": "Bangkok local, district Environment and Sanitation Section or BMA OSS. No visible publication/update date.",
      "policyDates": [
        {
          "date": "2022",
          "meaning": "B.E. 2565 Bangkok food-premises ordinance listed as one legal basis; not the page date."
        }
      ]
    },
    "bkk-food-notification": {
      "title": "Food-selling or storage premises notification certificate",
      "agency": "Bangkok Metropolitan Administration",
      "url": "https://gov.bangkok.go.th/ServiceDetail?id=929784a3-ad8c-495c-84cf-3dec63d380bf",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Notification-certificate branch at 200 m² or less, with premises and hygiene checks.",
      "scope": "Bangkok local, district Environment and Sanitation Section or BMA OSS. No visible publication/update date.",
      "policyDates": [
        {
          "date": "2022",
          "meaning": "B.E. 2565 Bangkok food-premises ordinance listed as one legal basis; not the page date."
        }
      ]
    },
    "th-moc-2026-exemptions": {
      "title": "Notice on two foreign-business exemption regulations",
      "agency": "Ministry of Commerce, Lamphun Provincial Commercial Affairs Office",
      "url": "https://lamphun.moc.go.th/th/content/category/detail/id/161/iid/184313",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "2026 national exemption changes exist; other sector-law duties remain. Exact activity coverage is not established here.",
      "scope": "National regulation notice published by a provincial government office, not a Lamphun-only rule.",
      "policyDates": [
        {
          "date": "2026-08-28",
          "meaning": "Effective date stated by the notice for the two regulations."
        },
        {
          "date": "2026-09-03",
          "meaning": "Notice publication date."
        }
      ]
    },
    "th-embassy-dc-non-b": {
      "title": "Non-Immigrant Visa B",
      "agency": "Royal Thai Embassy, Washington DC",
      "url": "https://washingtondc.thaiembassy.org/en/page/non-immigrant-visa-b",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Updated mission employment checklist uses WP32; supports refreshing forms with the responsible mission.",
      "scope": "Washington DC consular applicant scope. Do not generalize US-specific financial/residence documents.",
      "policyDates": [
        {
          "date": "2023-08-15",
          "meaning": "Page publication date."
        },
        {
          "date": "2026-09-01",
          "meaning": "Page last updated date."
        }
      ]
    },
    "th-rd-tax-identifier": {
      "title": "Use of 13-digit taxpayer identifiers",
      "agency": "Revenue Department",
      "url": "https://www.rd.go.th/30302.html",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "DBD-registered companies and juristic partnerships use their DBD registration number as taxpayer identifier.",
      "scope": "Thailand national identifier rule; not automatic VAT registration.",
      "policyDates": [
        {
          "date": "2012-02-01",
          "meaning": "Effective date of underlying notice as stated by the explanation."
        },
        {
          "date": "2012-03-16",
          "meaning": "Explanation notice date."
        },
        {
          "date": "2012-03-21",
          "meaning": "Page update date."
        }
      ]
    }
  },
  "routes": [
    {
      "id": "bangkok-foreign-founder-team",
      "title": "Foreign founder and team setup",
      "summary": "Separate Thailand-wide formation, foreign-business, BOI, people and tax gates from Bangkok district premises checks. Ordinary and BOI-promoted routes remain conditional until the actual activity and approvals are established.",
      "appliesTo": "Foreign founders and teams planning a Thai business presence, locally performed work or premises in Bangkok.",
      "outsideScope": "Individual legal/immigration/tax advice, automatic eligibility, complete sector-license analysis, filings, approvals and guaranteed cost or timeline estimates.",
      "decisionGate": "What exact business activities, ownership chain, local work and premises are planned, and which national permissions plus district/sector approvals apply?",
      "reviewedAt": "2026-11-06",
      "steps": [
        {
          "id": "bangkok-entity-foreign-business",
          "title": "Separate incorporation from activity permission",
          "scope": "Thailand national: DBD / Ministry of Commerce",
          "action": "Map exact revenue activities and direct/indirect ownership. Select Thai company, branch or other presence, then resolve current FBA and sector-law treatment.",
          "finding": "DBD describes at least two individual promoters, one director and a Thai registered address for a private company. Foreign classification and activity permission are separate from incorporation. A Commerce notice reports new exemptions effective 28 August 2026 while preserving sector-law duties.",
          "appliesWhen": "A foreign founder, shareholder or overseas entity plans a Thai business presence.",
          "evidenceToCollect": "Activity/revenue matrix; ownership chain and nationalities; proposed entity; address; regulator confirmation; applicable license or certificate.",
          "caveat": "Do not assign every foreign-majority service company the same license. Exact 2026 exemptions were not verified from readable regulation text. No incorporation step establishes permission to operate.",
          "sourceIds": [
            "th-dbd-formation",
            "th-moc-2026-exemptions"
          ]
        },
        {
          "id": "bangkok-boi-or-ordinary",
          "title": "Compare BOI and ordinary routes",
          "scope": "Thailand national: Board of Investment",
          "action": "Ask whether the real project fits a current activity and can satisfy its conditions. Keep the ordinary route available until promotion is approved.",
          "finding": "The July 2026 guide treats BOI promotion as conditional. For digital activity 8.1.1, it requires development in Thailand and at least THB 1.5 million per year in qualifying Thai IT salary expenditure; retail/wholesale is excluded.",
          "appliesWhen": "A proposed investment might match a promoted activity, including a locally staffed software-development project.",
          "evidenceToCollect": "Candidate activity code; Thai work processes; qualifying personnel budget; investment plan; promoted revenue boundaries; application and certificate conditions.",
          "caveat": "The expenditure threshold is not a launch-cost estimate. A startup or SaaS label does not establish eligibility. Confirm current announcements, permission dependencies and certificate conditions.",
          "sourceIds": [
            "th-boi-guide-2026"
          ]
        },
        {
          "id": "bangkok-people-permission",
          "title": "Resolve each person’s work status",
          "scope": "Thailand national: mission, immigration and employment authorities",
          "action": "Classify each person’s nationality, residence, existing status, duties, employer and planned start date. Check the responsible mission and work-permit channel.",
          "finding": "MFA separates the business/work visa from work permission. Labour’s e-WorkPermit workflow includes electronic application and a later identity/biometric appointment. Washington DC’s September 2026 checklist uses WP32, unlike older WP3 references.",
          "appliesWhen": "Founders or team members will physically perform work in Thailand.",
          "evidenceToCollect": "Person-by-person status matrix; sponsor/employer documents; duty descriptions; mission checklist; permit approval and collection requirements.",
          "caveat": "Do not treat arrival, share ownership or a business visa as blanket work authorization. Do not apply Washington-specific documents universally or promise a capital/headcount ratio.",
          "sourceIds": [
            "th-mfa-non-b",
            "th-mol-eworkpermit",
            "th-embassy-dc-non-b"
          ]
        },
        {
          "id": "bangkok-district-premises",
          "title": "Check Bangkok premises and activity licenses",
          "scope": "Bangkok local: premises district / BMA",
          "action": "Identify district, use, floor area and planned alterations before committing to a premises plan. Open only the licensing branches relevant to the activity.",
          "finding": "For food-selling/storage premises, Bangkok distinguishes a license above 200 m² from a notification certificate at 200 m² or less. Both routes require premises checks; the larger-premises manual explicitly calls for land/building compliance before construction or alteration.",
          "appliesWhen": "The business has physical premises, especially food-selling or storage operations.",
          "evidenceToCollect": "Exact address/district; floor area and plans; authorized building use; land-use check; activity list; district confirmation; required certificates.",
          "caveat": "This is not a universal Bangkok business-license requirement. Ordinary offices and other activities need their own applicability review. Liquor, manufacturing and other sector permissions are not settled.",
          "sourceIds": [
            "bkk-food-license",
            "bkk-food-notification"
          ]
        },
        {
          "id": "bangkok-tax-vat",
          "title": "Establish tax identity and VAT treatment",
          "scope": "Thailand national: Revenue Department",
          "action": "Verify the entity identifier, classify supplies/exemptions and assign an owner for registration and ongoing filing.",
          "finding": "DBD-registered companies/juristic partnerships use the DBD number for tax identity. Revenue Department guidance sets a THB 1.8 million annual-turnover VAT threshold for relevant supplies, registration within 30 days of reaching it, and monthly returns.",
          "appliesWhen": "A Thai business will invoice, receive revenue, import or acquire cross-border services.",
          "evidenceToCollect": "Registration/tax identifier; supply categories; turnover forecast and actuals; VAT decision; invoice setup; accountant and filing owner.",
          "caveat": "VAT is not automatic with incorporation. The VAT page was last updated in 2020. Current rates, e-filing extensions, withholding, corporate tax and cross-border treatment require follow-up.",
          "sourceIds": [
            "th-rd-vat",
            "th-rd-tax-identifier"
          ]
        },
        {
          "id": "bangkok-first-hire",
          "title": "Trigger employer and employee registrations",
          "scope": "Thailand national Social Security Office; Bangkok area offices",
          "action": "Use the first employee’s start date to prepare employer and insured-worker registration, after confirming coverage.",
          "finding": "The government manual states that employers with one or more employees register the employer and insured employees within 30 days of employing them. It identifies Bangkok SSO area offices and employer form SSO 1-01.",
          "appliesWhen": "The entity will hire employees covered by the relevant legislation.",
          "evidenceToCollect": "First employment date; legal employer; worker coverage review; payroll owner; employer form; workplace documents; filing evidence.",
          "caveat": "Do not assume directors or contractors are employees. Contribution rates, ceilings and individual coverage are not determined here.",
          "sourceIds": [
            "th-sso-employer"
          ]
        }
      ]
    }
  ],
  "limits": [
    "All cited source bodies were read on 2026-11-06. Read dates are not policy dates or a guarantee that no later amendment exists. Undated pages are identified as such.",
    "Core national sources are separate from Bangkok-local premises manuals. The provincial Commerce notice concerns national FBA regulations, not a special provincial exemption.",
    "BOI’s live legacy formation page and the Thailand.go.th company guide still say three promoters. The DBD-authored 15 June 2023 presentation says two. Do not copy the older count.",
    "The Gazette PDFs linked by the 2026 Commerce notice, https://ratchakitcha.soc.go.th/documents/127975.pdf and https://ratchakitcha.soc.go.th/documents/127976.pdf, opened but extracted text was corrupted. Exact exemption categories and conditions are not verified and are not sources for an exemption decision.",
    "DOE compilation https://www.doe.go.th/prd/download/download_by_pool_file/62501 could not be fetched because of a size limit. No claim relies on that inaccessible document.",
    "Not established: the proposed business’s exact FBA classification, structure legality, BOI eligibility, current capital/headcount ratios, full sector-license inventory, municipal approval for a particular office, total launch costs, tax rates, contribution rates or channel-specific filing deadlines.",
    "MFA’s 2022 checklist and the Washington mission’s September 2026 checklist use different work-approval form references. Verify the current requirements for each applicant and mission rather than presenting either as universally applicable.",
    "Food-premises licensing is a concrete conditional Bangkok branch, not a requirement for every office. Current district/sector applicability remains a task."
  ]
};
