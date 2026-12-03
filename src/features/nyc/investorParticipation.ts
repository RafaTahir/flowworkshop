export const investorParticipation = {
  publisher: 'FINRA Investor Education Foundation',
  period: 'June–October 2024',
  scope: 'New York State · 500 adults, state-weighted online survey',
  finding: '38% reported that they or their household held stocks, bonds, mutual funds or other securities outside retirement accounts.',
  riskFinding: 'On a separate question about whether a single company’s stock usually offers a safer return than a stock mutual fund, 45% correctly answered false, 44% answered “don’t know,” and 10% answered true.',
  method: 'The survey recruited adults from opt-in online panels using quotas. State weights adjust for age and gender together, ethnicity, and education. The table rounds the percentages and omits the share who declined to answer.',
  limit: 'A local pilot would need to measure how many NYC Muslim investors would pay for a Shariah-compliant app.',
  summary: {
    title: '2024 National Financial Capability Study state summaries (ZIP) · New York, pp. 2 and 4',
    url: 'https://www.finrafoundation.org/sites/finrafoundation/files/2025-07/2024-NFCS-State-Summaries.zip',
  },
  data: {
    title: 'FINRA Foundation survey data, questionnaire and methodology',
    url: 'https://www.finrafoundation.org/knowledge-we-gain-share/nfcs/data-and-downloads',
  },
  riskReferences: [
    {
      title: 'State-by-State survey questionnaire · Investment risk (M10)',
      url: 'https://finrafoundation.org/sites/finrafoundation/files/2025-07/NFCS-2024-State-by-State-Questionnaire.pdf#page=33',
    },
    {
      title: 'State-by-State survey methodology and weighting',
      url: 'https://finrafoundation.org/sites/finrafoundation/files/2025-07/NFCS-2024-State-by-State-Methodology.pdf#page=2',
    },
  ],
};

export const investorParticipationReading = [
  investorParticipation.finding, investorParticipation.riskFinding, investorParticipation.method, investorParticipation.limit,
].join(' ');

export const investorMobileTrading = {
  title: 'Mobile app trading among U.S. investors',
  publisher: investorParticipation.publisher,
  period: 'July–December 2024 · Published December 2025',
  scope: 'United States · 2,861 adults age 18 and older with non-retirement investments',
  finding: '46% reported sometimes or frequently placing buy or sell orders through a mobile app for their non-retirement accounts.',
  method: 'Question C22_4 asks how often respondents place those orders through a mobile app. The online follow-up surveyed primary or shared household investment decision-makers. The estimate uses the full sample, weighted by age and education to match the national State-by-State survey’s investor profile.',
  limit: 'This national survey measures self-reported trading methods. Local use of Shariah screening and willingness to pay for an app require separate evidence.',
  question: 'When you last considered buying a stock on your phone, where did you check whether it met your Shariah criteria?',
  report: {
    title: 'Investors in the United States · Mobile trading, p. 11',
    url: 'https://www.finrafoundation.org/sites/finrafoundation/files/2025-11/NFCS_Investor_Survey_Report_White_Paper.pdf#page=14',
  },
  questionnaire: {
    title: 'Investor Survey questionnaire · C22_4',
    url: 'https://finrafoundation.org/sites/finrafoundation/files/2025-11/NFCS-2024-Investor-Questionnaire.pdf#page=7',
  },
  methodology: {
    title: 'Investor Survey methodology and weighting',
    url: 'https://finrafoundation.org/sites/finrafoundation/files/2025-11/NFCS-2024-Investor-Methodology.pdf#page=2',
  },
};
