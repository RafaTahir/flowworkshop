import type { CityLaunchResearch } from './cityLaunchRoutes.ts';

/** Bounded official-source research. No personal assessment or completed actions. */
export const JAKARTA_LAUNCH_RESEARCH: CityLaunchResearch = {
  "cityId": "jakarta",
  "cityName": "Jakarta",
  "sources": {
    "jk-bkpm-5-2025": {
      "title": "Minister of Investment/BKPM Regulation 5/2025: official full text",
      "agency": "Ministry of Investment and Downstream Industry/BKPM",
      "url": "https://jdih-storage.bkpm.go.id/jdih/jdih/2025Permeninvesthil005-.pdf",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Articles 10, 26–28, 35, 186, 189, 286, 393–400: activity restrictions, PMA capital/investment, location, risk permits, reporting and transition.",
      "scope": "National law and OSS implementation, not a Jakarta-only entitlement. Selected operative clauses and PDF pages 25–27, 121 and 253–256 were inspected; not every sector annex was reviewed.",
      "policyDates": [
        {
          "date": "2025-10-02",
          "meaning": "Promulgation date shown in BKPM legal record; Article 400 makes commencement the promulgation date."
        },
        {
          "date": "2025-10-05",
          "meaning": "Article 399 deadline for OSS system adjustment, distinct from legal commencement."
        }
      ]
    },
    "jk-bkpm-status": {
      "title": "Legal record: Regulation 5/2025",
      "agency": "Ministry of Investment and Downstream Industry/BKPM",
      "url": "https://jdih.bkpm.go.id/id/document/peraturan-menteri-investasi-dan-hilirisasikepala-badan-koordinasi-penanaman-modal-nomor-5-tahun-2025-tentang-pedoman-dan-tata-cara-penyelenggaraan-perizinan-berusaha-berbasis-risiko-dan-fas",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Official record marks Regulation 5/2025 in force and records repeal of BKPM Regulations 3, 4 and 5 of 2021.",
      "scope": "National regulation status and dates; does not independently establish an applicant’s eligibility.",
      "policyDates": [
        {
          "date": "2025-10-01",
          "meaning": "Adoption date."
        },
        {
          "date": "2025-10-02",
          "meaning": "Promulgation date, BN 2025 (738)."
        }
      ]
    },
    "jk-bkpm-kbli-2025": {
      "title": "Joint circular implementation of KBLI 2025",
      "agency": "Ministry of Investment and Downstream Industry/BKPM",
      "url": "https://bkpm.go.id/id/info/siaran-pers/pemerintah-terbitkan-surat-edaran-bersama-implementasi-kbli-2025-2",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Explains KBLI 2025 transition: existing approved/verified permits remain valid, numerical-only recoding is automatic, substantive activity changes require AHU adjustment.",
      "scope": "National announcement about OSS/AHU transition, not a sector-code lookup or evidence that a particular account has migrated.",
      "policyDates": [
        {
          "date": "2026-03-28",
          "meaning": "Dateline of announcement."
        },
        {
          "date": "2026-03-30",
          "meaning": "Website publication date."
        }
      ]
    },
    "jk-bkpm-oss-2026": {
      "title": "OSS adjustments under Government Regulation 28/2025",
      "agency": "Ministry of Investment and Downstream Industry/BKPM",
      "url": "https://www.bkpm.go.id/id/info/siaran-pers/pemerintah-sesuaikan-sistem-oss-dengan-pp-28-tahun-2025-perkuat-kepastian-dan-kemudahan-berusaha",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Confirms phased OSS implementation and conditional shared-building/basic-requirement and KKPR exceptions.",
      "scope": "National procedural update. Shared premises do not create an unconditional exemption and micro-business relief is not a PMA entitlement.",
      "policyDates": [
        {
          "date": "2026-02-26",
          "meaning": "Announcement date."
        }
      ]
    },
    "jk-ahu-formation": {
      "title": "Perseroan Terbatas: incorporation service",
      "agency": "Directorate General of General Legal Administration (AHU), Ministry of Law",
      "url": "https://www.ahu.go.id/perseroan-terbatas",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "PT formation through a notary and SABH, deed, name reservation and beneficial-owner data.",
      "scope": "National legal-entity formation. Service processing-time and fee examples are not end-to-end launch estimates."
    },
    "jk-ahu-foreign": {
      "title": "PT FAQ: foreign shareholders and business classification",
      "agency": "Directorate General of General Legal Administration (AHU), Ministry of Law",
      "url": "https://portal.ahu.go.id/page/faq/faq-perseroan-terbatas",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "A foreign individual or foreign legal entity may hold PT shares with the PT becoming a PMA company; business activities refer to KBLI.",
      "scope": "National FAQ; its general PT capital explanations do not override PMA or sector-specific capital rules."
    },
    "jk-jakarta-rdtr": {
      "title": "Jakarta Satu: Smart RDTR legal text",
      "agency": "Provincial Government of Jakarta",
      "url": "https://jakartasatu.jakarta.go.id/geoportal/layanan/smart-rdtr/naskah",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Articles 210–215 distinguish spatial conformity, environmental requirements and building requirements; KKKPR links proposed site/activity to RDTR.",
      "scope": "Jakarta premises and zoning, not national foreign ownership. The displayed RDTR text must be read with current national procedural changes."
    },
    "jk-jakarta-slf": {
      "title": "Jakarta SIMBG: SLF application requirements",
      "agency": "Jakarta Dinas Cipta Karya, Tata Ruang dan Pertanahan",
      "url": "https://simbg.jakarta.go.id/slf",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "SLF concerns fitness for building use; the checklist branches by building and applicant and calls for applicable planning, environmental and building documents.",
      "scope": "Jakarta building use and fitness. Applies differently to landlords, owners, tenants, new buildings and existing buildings; page cites SK Kadis CKTRP 11/2023."
    },
    "jk-djp-coretax": {
      "title": "Coretax official guidance hub",
      "agency": "Directorate General of Taxes (DJP)",
      "url": "https://pajak.go.id/id/reformdjp/coretax",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Official route to taxpayer registration, entity access roles, PKP/VAT registration, withholding, filings and payments.",
      "scope": "National tax administration only. This source does not calculate effective tax, permanent-establishment exposure or eligibility for incentives.",
      "policyDates": [
        {
          "date": "2025-07-14",
          "meaning": "Displayed update date for registration tutorial list, not commencement of tax obligations."
        }
      ]
    },
    "jk-manpower-rptka": {
      "title": "Minister of Manpower Regulation 8/2021: official legal record",
      "agency": "Ministry of Manpower (Kemnaker)",
      "url": "https://jdih.kemnaker.go.id/peraturan/detail/1835/peraturan-menteri-ketenagakerjaan-nomor-8-tahun-2021",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "In-force implementing framework for PP 34/2021: RPTKA approval, employer/worker documentation, local counterparts, compensation, duration and reporting.",
      "scope": "National foreign-worker employment. Exact exemption and role eligibility must be checked for each founder/worker.",
      "policyDates": [
        {
          "date": "2021-03-31",
          "meaning": "Adoption date."
        },
        {
          "date": "2021-04-01",
          "meaning": "Promulgation date; record marked in force when read."
        }
      ]
    },
    "jk-immigration-itas": {
      "title": "Jakarta Central Immigration: ITAS and extensions",
      "agency": "Directorate General of Immigration, Jakarta Central office",
      "url": "https://jakartapusat.imigrasi.go.id/layanan/warga-negara-asing-wna/izin-tinggal-keimigrasian/perpanjangan-itas",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Distinguishes work-related limited-stay categories, including E23 and E24, from foreign-investment E28A.",
      "scope": "National immigration categories described by a local office; extension guidance is not a complete initial-visa eligibility determination."
    },
    "jk-bpjs-registration": {
      "title": "Employer and worker registration",
      "agency": "BPJS Ketenagakerjaan",
      "url": "https://www.bpjsketenagakerjaan.go.id/cara-mendaftar-jadi-peserta.html",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Employer registration is followed by worker and wage registration; page specifies supporting passport data for foreigners working at least six months.",
      "scope": "National employment social-security registration, not the complete health-insurance, payroll or Jakarta wage framework."
    },
    "jk-minimum-wage-2026": {
      "title": "DKI Jakarta provincial minimum wage for 2026",
      "agency": "Governor of DKI Jakarta · Decision 1142/2025",
      "url": "https://jdih.jakarta.go.id/dokumen/detail/14763/keputusan-gubernur-nomor-1142-tahun-2025tentang-upah-minimum-provinsi-tahun-2026",
      "readAt": "2026-11-06",
      "verification": "official-page-content-read",
      "supports": "Provincial monthly wage floor, employee-tenure distinction, protection of existing higher wages and 1 January 2026 effectivity. Decree PDF pages 2–3 read.",
      "scope": "DKI Jakarta provincial wage rule; not all Jabodetabek municipalities and not observed salary data.",
      "policyDates": [
        {
          "date": "2025-12-23",
          "meaning": "Decision adopted; not its commencement date."
        },
        {
          "date": "2026-01-01",
          "meaning": "2026 provincial minimum-wage rule takes effect."
        }
      ]
    }
  },
  "routes": [
    {
      "id": "jakarta-foreign-owned-operating-company",
      "title": "Foreign-owned operating company",
      "summary": "Build an Indonesian PT PMA launch plan around the actual activity, capital and operating risk, then validate the Jakarta site, tax administration and people permissions. The national 2025 OSS framework and 2026 KBLI transition must not be confused with local premises approval.",
      "appliesTo": "A foreign founder or foreign-owned company considering a new Indonesian operating business with premises in Jakarta.",
      "outsideScope": "A personalized legal or tax opinion, an ownership/visa eligibility decision, a guaranteed timetable or price, and specialized sector, representative-office, branch, acquisition or special-zone routes.",
      "decisionGate": "Do the specific activity and foreign ownership qualify, can the project meet the applicable investment and capital tests, and are site, operating and people permissions sufficient before commercial activity?",
      "reviewedAt": "2026-11-06",
      "steps": [
        {
          "id": "jakarta-activity-ownership",
          "title": "Classify activities and ownership",
          "scope": "Indonesia national; not Jakarta-specific",
          "action": "Describe each revenue-generating activity, identify its current five-digit KBLI and any transition mapping, then verify foreign-ownership, reserved-activity and partnership conditions before selecting a structure.",
          "finding": "Regulation 5/2025 Article 10 separates restricted, reserved, partnership and special-purpose activities. AHU confirms that foreign shareholding makes a PT a PMA company. BKPM’s March 2026 circular announcement says previously approved/verified permits remain valid during KBLI 2025 transition; numerical-only changes are automatic, while substantive business changes need AHU adjustment.",
          "appliesWhen": "A foreign founder or foreign company will own shares or an existing Indonesian company will add foreign ownership or change activities.",
          "evidenceToCollect": "Activity description and revenue model; KBLI version and mapping; shareholding/beneficial-owner chart; applicable sector and investment-list provisions; confirmation of permitted foreign percentage or partnership.",
          "caveat": "Do not label Indonesia universally 100% foreign-owned or require a local shareholder universally. No exact KBLI, foreign percentage or activity was supplied. A code conversion is not proof of sector eligibility.",
          "sourceIds": [
            "jk-bkpm-5-2025",
            "jk-bkpm-kbli-2025",
            "jk-ahu-foreign"
          ]
        },
        {
          "id": "jakarta-entity-capital",
          "title": "Establish the PMA company",
          "scope": "Indonesia national incorporation and investment",
          "action": "Use an Indonesian notary to align the deed, purposes, ownership and management with the approved activity route, then assess investment and share capital separately.",
          "finding": "AHU’s PT service uses a notary, SABH and an incorporation deed. Regulation 5/2025 Article 26 sets the ordinary PMA investment test above IDR10 billion, generally excluding land/buildings per five-digit KBLI per project location, with sector and location exceptions. Article 26(10) separately sets at least IDR2.5 billion placed/paid-up capital per PT unless another law provides otherwise. Article 27 limits transfers for 12 months with asset-purchase, building-construction and business-operation exceptions.",
          "appliesWhen": "Establishing a new Indonesian foreign-investment operating company, or materially changing an existing one.",
          "evidenceToCollect": "Notarial deed and AHU approval; beneficial-owner record; itemized investment by activity/site; share subscription and deposit evidence; capital-use plan; legal basis for any exception.",
          "caveat": "These are conditional statutory tests, not a universal launch budget or investor-visa threshold. Wholesale, food/beverage, construction, integrated production, property and other categories have special treatment. Existing permits may have transitional treatment under Article 395. Have counsel confirm capital-use commitments and sector rules.",
          "sourceIds": [
            "jk-ahu-formation",
            "jk-bkpm-5-2025",
            "jk-bkpm-status"
          ]
        },
        {
          "id": "jakarta-oss-permits",
          "title": "Clear risk-based operating permissions",
          "scope": "Indonesia national OSS framework with competent sector/local authorities",
          "action": "Run the specific activity and site through the current OSS workflow. Track basic requirements, NIB, applicable standard certificate or licence, and supporting-business permits as separate gates.",
          "finding": "Regulation 5/2025 Article 186 maps low risk to NIB; medium-low to NIB plus a standard certificate without verification; medium-high to NIB plus a verified standard certificate; and high risk to NIB plus licence. Article 189 limits a medium-high unverified certificate to preparation, not operations or commercial activity. Required PB UMKU remains additional. The official record confirms the 2025 implementing rules replace the 2021 BKPM framework.",
          "appliesWhen": "A business will begin operations or add an activity/site, rather than merely hold an incorporated entity.",
          "evidenceToCollect": "OSS activity/project record, assigned risk category, NIB, certificate verification or licence status, basic-requirement completion, applicable PB UMKU and authority correspondence.",
          "caveat": "NIB is not a universal permission to trade. Existing projects and partially completed applications require transition review. Do not promise approval from an advertised SLA or assume an automatic-approval mechanism applies without its statutory conditions.",
          "sourceIds": [
            "jk-bkpm-5-2025",
            "jk-bkpm-status",
            "jk-bkpm-oss-2026"
          ]
        },
        {
          "id": "jakarta-premises",
          "title": "Validate the Jakarta premises",
          "scope": "Jakarta site and building, within national OSS procedures",
          "action": "Check the actual parcel/building and activity against Jakarta RDTR before a lease commitment. Determine applicable spatial, environmental and building-use evidence, including what is already held by the building owner.",
          "finding": "Jakarta’s RDTR text links KKKPR to the proposed activity and location and distinguishes environmental and building requirements. Jakarta SIMBG describes SLF as building fitness for use and branches its checklist by building status. BKPM’s February 2026 update describes conditional shared-building and KKPR exceptions. Regulation 5/2025 Article 28(3) places Jakarta’s otherwise district/city basic-requirement authority at provincial level.",
          "appliesWhen": "Using an office, shared building, retail unit, warehouse, factory or other physical Jakarta premises, including a change of use.",
          "evidenceToCollect": "Exact site and permitted use; current zoning result and KKPR decision or documented exception; lease/owner authority; applicable environmental screening; PBG/legacy IMB and SLF; fire/safety or fit-out requirements where relevant.",
          "caveat": "A Jakarta mailing address or coworking lease alone is not site clearance. Do not apply Jakarta conditions to Bekasi, Tangerang, Depok or other Greater Jakarta municipalities. The current workflow may allow reliance on building-level documents rather than a fresh tenant application; verify the precise case.",
          "sourceIds": [
            "jk-jakarta-rdtr",
            "jk-jakarta-slf",
            "jk-bkpm-oss-2026",
            "jk-bkpm-5-2025"
          ]
        },
        {
          "id": "jakarta-tax-reporting",
          "title": "Prepare tax and reporting",
          "scope": "Indonesia national administration; local taxes need separate screening",
          "action": "Confirm the entity’s NPWP and Coretax access, assign accountable filing roles and ask a tax adviser to map sales, payroll and cross-border transactions. Establish the applicable investment-reporting calendar.",
          "finding": "DJP’s Coretax hub provides entity registration, access-role, PKP, withholding, filing and payment guidance. Regulation 5/2025 Article 286 contains quarterly LKPM reporting rules for medium/large businesses, with separate preparation and operational reporting and holiday-adjustment notices.",
          "appliesWhen": "An entity is formed or begins transactions, hires staff or realizes investment, even before profitable operations.",
          "evidenceToCollect": "NPWP confirmation; authorized Coretax roles; PKP assessment; bookkeeping and invoice process; withholding/payroll analysis; LKPM project inventory and responsible owner; current OSS reporting deadlines.",
          "caveat": "No tax rate, VAT threshold, incentive, treaty benefit or local tax determination is made here. The source is an administrative starting point, not a tailored tax opinion. Do not infer that NIB issuance completes tax registration or all ongoing reporting.",
          "sourceIds": [
            "jk-djp-coretax",
            "jk-bkpm-5-2025"
          ]
        },
        {
          "id": "jakarta-people-permission",
          "title": "Authorize staff and check the wage floor",
          "scope": "Indonesia national employment/immigration; DKI Jakarta provincial minimum-wage rule",
          "action": "Separate share ownership from the founder’s planned work. Confirm the proper visa/stay category and employer-side RPTKA requirement or documented exemption, then prepare employee registrations. Build the payroll budget from role-specific quotes and the applicable wage rules, not the provincial floor alone.",
          "finding": "Kemnaker’s in-force Regulation 8/2021 framework covers RPTKA approval, employer/worker documents, local counterparts, compensation and reporting. Immigration lists work categories separately from E28A foreign investment. BPJS Ketenagakerjaan directs employers to register workers and wages after employer registration and identifies foreigners working at least six months. DKI Jakarta Decision 1142/2025 sets the 2026 provincial minimum at Rp5,729,876 per month from 1 January 2026 for workers with less than one year of service. Longer service uses a proportional wage structure and scale; existing higher wages cannot be reduced.",
          "appliesWhen": "A founder will work or reside in Indonesia or the business hires Indonesian or foreign staff.",
          "evidenceToCollect": "Role, duties, work location and duration; nationality; shareholding where relevant; appropriate visa/ITAS and permitted activities; RPTKA decision or exemption basis; employment and payroll records; BPJS employer/worker confirmations. Employment tenure, applicable wage category, sector rules, existing-pay commitments and actual role-specific salary quotations.",
          "caveat": "An incorporated company, NIB or PMA shareholding does not by itself authorize every type of work. The immigration source is not a full initial-visa checklist; no investor eligibility threshold is asserted. The provincial floor is not an average salary or total employer cost and does not apply to neighbouring municipalities outside DKI Jakarta. Sector rules, exceptions, BPJS Kesehatan, employment contracts and mandatory reports still need targeted review. Do not assume this 2026 amount applies in 2027.",
          "sourceIds": [
            "jk-manpower-rptka",
            "jk-immigration-itas",
            "jk-bpjs-registration",
            "jk-minimum-wage-2026"
          ]
        }
      ]
    }
  ],
  "limits": [
    "Read on 2026-11-06. Read date is not an effective date or a guarantee that no later law, sector standard or OSS deployment change exists. No application, account, filing, immigration submission or premises check was performed.",
    "One national PT PMA operating-company research route with six workstreams is supplied. Domestic micro-enterprises, representative offices, foreign branches, acquisition transactions, special zones, regulated finance/health/education and sector-specific permits require separate route research.",
    "The activity list, foreign ownership, nationality, investment plan, headcount and exact premises are unknown. The app must preserve unresolved gates rather than render this checklist as legal eligibility or completed approvals.",
    "Capital numbers are supported by the official Regulation 5/2025 PDF and must retain Article 26 exceptions and Article 395 transition caveats. Article 27 text references Article 26(6), while the general paid-up-capital rule appears in Article 26(10); do not silently rewrite that cross-reference or give a definitive legal interpretation. Confirm applicability with BKPM/counsel.",
    "The full PP 28/2025 PDF at https://peraturan.bpk.go.id/Download/381375/PP%20Nomor%2028%20Tahun%202025.pdf could not be fetched because the retrieval tool rejected its 20.9 MB size. Its implementing Regulation 5/2025 was body-read from BKPM instead. The peraturan.go.id copy of Regulation 5/2025 timed out; the BKPM official copy succeeded.",
    "The BPS April 30, 2026 KBLI article at https://www.bps.go.id/id/news/2026/04/30/908/pemerintah-memastikan-kbli-2025-tidak-memerlukan-perizinan-baru.html returned HTTP 403; it is not a verified source here. KBLI 2025 transition claims instead use the body-read BKPM joint-circular announcement. Live system migration for a specific code/account remains unverified.",
    "JAKEVO basic-requirements page https://jakevo.jakarta.go.id/perizinan/persyaratan-dasar?from=je-perizinan_nav returned no readable body. It is excluded from verified sources. Readable Jakarta Satu and Jakarta SIMBG pages supply the local findings.",
    "The national E28A visa page https://www.imigrasi.go.id/wna/daftar-visa-indonesia/E28A returned HTTP 403. The 2025 visa-classification PDF at https://kemenimipas.go.id/attachments/2025/peraturan/20250813_09_Kepmen_No_M.IP-08.GR.01.01_Th_2025_Tentang_Klasifikasi_Visa.pdf timed out. Neither is a verified source; exact investor-visa criteria are intentionally unresolved.",
    "The OSS January 9, 2026 notice at https://oss.go.id/id/pengumuman/penegasan-keberlakuan-perizinan-berusaha-pasca-pp-28-tahun-2025 exposed title/date and a transition banner but not its substantive notice. It is excluded as a verified body source. The operative 2025 regulation and body-read 2026 BKPM releases provide transition findings.",
    "Official-source bodies covered: BKPM/OSS, AHU/Ministry of Law, Jakarta provincial government, DJP, Kemnaker, Directorate General of Immigration and BPJS Ketenagakerjaan. Multiple pages per body support different decisions. No third-party adviser page is used as evidence."
  ]
};
