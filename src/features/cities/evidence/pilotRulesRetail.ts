import type { MarketFinding } from './types.ts';

export const retailPilotRules = {
  tokyo: {
    title: 'Keep the Japanese food label visible',
    detail: 'Japan requires food labels in Japanese. Ask the Shinjuku shop to keep the original box label visible in both tests. Check the translated ingredient and allergen card against the supplier’s current label.',
    scope: 'Japan · Packaged food gifts sold in Tokyo',
    period: 'Checked December 15, 2026',
    sources: [
      { title: 'Japan Consumer Affairs Agency · Food labelling', url: 'https://www.caa.go.jp/en/policy/food_labeling/' },
    ],
  },
  seoul: {
    title: 'Confirm the selling price for each bottle',
    detail: 'The retailer selling cosmetics directly to shoppers must display the selling price. Ask the Myeongdong shop to verify each bottle’s price at checkout. Show the cost per mL alongside the full price.',
    scope: 'South Korea · Direct retail sales of cosmetics in Seoul',
    period: 'Checked December 15, 2026',
    sources: [
      { title: 'Korea · Cosmetics Act, Article 11', url: 'https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1032813643' },
    ],
  },
  shanghai: {
    title: 'Check the shop’s food licence or filing',
    detail: 'Retailers selling only prepackaged food without alcohol generally file with the district. Ask the shop to confirm its filing or food business licence for sealed crackers and check any notice due if adding this activity.',
    scope: 'Shanghai · Retail sales of prepackaged food on East Nanjing Road',
    period: 'Checked December 15, 2026',
    sources: [
      { title: 'Shanghai · Food licences and filings, Articles 4, 5 and 51', url: 'https://www.shanghai.gov.cn/202411bmgfxwj/20240612/be911f0c824142288d99719650c3f45e.html' },
    ],
  },
  'sao-paulo': {
    title: 'Verify the guide’s Cadastur registration',
    detail: 'Before listing the Liberdade walk, ask the guide for a current Cadastur certificate and check the guiding category. If a travel agency sells the walk, verify its own Cadastur registration too.',
    scope: 'Brazil · Tour guides and travel agencies in São Paulo',
    period: 'Checked December 15, 2026',
    sources: [
      { title: 'Brazil Ministry of Tourism · Guide registration', url: 'https://www.gov.br/pt-br/servicos/cadastrar-se-como-guia-de-turismo?id=9900&origem=servico' },
    ],
  },
  'mexico-city': {
    title: 'Check the guide’s accredited languages',
    detail: 'If the taco walk includes cultural guiding, check the guide’s current SECTUR credential for both advertised languages and confirm their national tourism registration. Get the hotel’s permission separately for referrals.',
    scope: 'Mexico · Cultural guiding on a Roma and Condesa walk',
    period: 'Checked December 15, 2026',
    sources: [
      { title: 'Mexico · Cultural guide standard NOM-008-TUR-2022, sections 4.1 and 4.4', url: 'https://www.diariooficial.gob.mx/normasOficiales/9537/turismo/turismo.html' },
    ],
  },
} satisfies Record<string, MarketFinding>;
