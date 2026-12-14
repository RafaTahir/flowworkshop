import type { CityHubPriority } from '../cityHubTypes.ts';

const destinations = {
  title: 'Where travelers go in Tokyo', publisher: 'Tokyo Metropolitan Government',
  url: 'https://data.tourism.metro.tokyo.lg.jp/en/data/case-02/',
};
const activities = {
  title: 'Activities during a Tokyo visit', publisher: 'Tokyo Metropolitan Government',
  url: 'https://data.tourism.metro.tokyo.lg.jp/en/data/case-03/',
};

export const tokyoPriorities = [
  {
    id: 'digital-services', title: 'Walking directions for hotel guests',
    scope: 'Shibuya · From the hotel lobby to the Hachiko statue',
    demand: {
      title: 'Where visitors go', reading: 'Shibuya was the most visited area in Tokyo’s survey. It drew 66.1% of international respondents.',
      scope: 'Shibuya area, foreign travelers surveyed in Tokyo', period: '2025',
      limit: 'Count requests for directions at the hotel before designing the guide.',
      sources: [destinations],
    },
    competition: {
      title: 'A route guests can already find', reading: 'GO TOKYO covers Shibuya Station and the Hachiko statue in its walking guide. Check where guests still hesitate on the way from the hotel.',
      scope: 'Shibuya, Tokyo', period: 'Checked December 2026',
      limit: 'The guide gives no completion rate for this hotel route.',
      sources: [{ title: 'Explore around Shibuya', publisher: 'Tokyo Convention & Visitors Bureau', url: 'https://www.gotokyo.org/en/story/walks-and-tours/shibuya/index.html' }],
    },
    cost: {
      title: 'Print a pair of lobby signs', reading: 'Seven-Eleven lists JPY 50 per A4 color print on plain paper. Two versions of the QR sign would cost JPY 100 to print.',
      scope: 'Japan, in-store printing with the multicopy app', period: 'Checked December 2026',
      limit: 'Budget separately for creating the guide, translation and hosting.',
      sources: [{ title: 'Plain paper printing rates', publisher: 'Seven-Eleven Japan', url: 'https://www.sej.co.jp/services/multicopy/print.html' }],
    },
    rules: {
      title: 'Use original directions and pictures', reading: 'GO TOKYO requires permission to reproduce its copyrighted content. If linking to its guide, follow its request to notify the bureau.',
      scope: 'GO TOKYO website terms', period: 'Checked December 2026',
      limit: 'Get the hotel’s approval for the sign separately.',
      sources: [{ title: 'Copyright and links', publisher: 'Tokyo Convention & Visitors Bureau', url: 'https://www.gotokyo.org/en/about-tcvb/index.html' }],
    },
    test: 'Alternate QR signs linking to text or photo directions over four matched shifts. For every 20 guests who start, count those who confirm arrival without further help and record staff time spent giving directions.',
  },
  {
    id: 'retail', title: 'Translated ingredient cards for gift boxes',
    scope: 'Shinjuku · A confectionery counter near the station',
    demand: {
      title: 'Shopping on a Tokyo trip', reading: 'In Tokyo’s survey, 64.8% of international respondents shopped for everyday goods, cosmetics, food or confectionery.',
      scope: 'Tokyo Metropolis, foreign traveler activities', period: '2025',
      limit: 'This broad shopping category cannot isolate gift purchases in Shinjuku.',
      sources: [activities],
    },
    competition: {
      title: 'Two boxes on the same shortlist', reading: 'Isetan Shinjuku features 12 mini castella cakes from CONGALI Bunmeido and 12 mooncakes from Enkaten. Compare how each explains its flavors to visitors.',
      scope: 'Isetan Shinjuku, Japanese confectionery gifts', period: 'April 22, 2026',
      limit: 'The same piece count can hide differences in weight and shelf life.',
      sources: [{ title: 'Shinjuku confectionery gift guide', publisher: 'Isetan Mitsukoshi', url: 'https://www.mistore.jp/shopping/feature/foods_f2/teppanmiyage_wagashi_f.html' }],
    },
    cost: {
      title: 'Check a sample before printing', reading: 'Isetan lists a 12-piece honey and maple castella box at JPY 3,240 including tax. Use one sample to check the translation against the packaging.',
      scope: 'Japan, Isetan online retail price per box', period: 'Checked December 2026',
      limit: 'Delivery is extra. Ask the supplier for the wholesale cost.',
      sources: [{ title: 'CONGALI Bunmeido honey and maple set', publisher: 'Isetan Mitsukoshi', url: 'https://www.mistore.jp/shopping/product/900000000000000002492559.html?fcd=sweets' }],
    },
    rules: {
      title: 'Keep the Japanese label visible', reading: 'Japan requires food labels in Japanese. Display the translated card alongside the original label and verify allergen wording with the supplier.',
      scope: 'Japan, packaged food sold in Tokyo', period: 'Checked December 2026',
      limit: 'Recheck the card if the recipe or packaging changes.',
      sources: [{ title: 'Food labelling and allergy information', publisher: 'Consumer Affairs Agency of Japan', url: 'https://www.caa.go.jp/en/policy/food_labeling/' }],
    },
    test: 'Alternate four one-hour slots with and without the card. Keep the box and price fixed. Compare purchases and ingredient questions per 100 shoppers shown the box.',
  },
  {
    id: 'food-service', title: 'A rice ball and miso soup breakfast',
    scope: 'Asakusa, Taito City · One café on weekday mornings',
    demand: {
      title: 'A morning audience to check', reading: 'Asakusa drew 49.3% of international respondents in Tokyo’s survey. Across Tokyo, 90.3% said they enjoyed Japanese food.',
      scope: 'Asakusa visits and Tokyo-wide activities, foreign traveler survey', period: '2025',
      limit: 'The survey does not measure breakfast traffic or orders at this café.',
      sources: [destinations, activities],
    },
    competition: {
      title: 'A local breakfast at JPY 850', reading: 'MISOJYU in Asakusa lists a morning set with miso soup, one rice ball, half an egg and pickles for JPY 850.',
      scope: 'Asakusa main shop, Taito City', period: 'Menu checked December 2026',
      limit: 'Compare portions and service time before setting a price.',
      sources: [{ title: 'Morning set and Asakusa shop', publisher: 'MISOJYU', url: 'https://misojyu.jp/' }],
    },
    cost: {
      title: 'Price the extra shift', reading: 'Tokyo’s regional minimum wage is JPY 1,280 per hour. Two additional staff hours at that rate cost JPY 2,560 in base wages.',
      scope: 'Tokyo Metropolis, regional hourly wage floor', period: 'Effective October 1, 2026',
      limit: 'Use actual wages, employer costs, ingredients and waste in the margin calculation.',
      sources: [{ title: 'Tokyo minimum wage notice', publisher: 'Tokyo Labour Bureau', url: 'https://jsite.mhlw.go.jp/tokyo-roudoukyoku/news_topics/houdou/20260930chinginka_00001.html' }],
    },
    rules: {
      title: 'Check the kitchen’s permitted activity', reading: 'Taito City asks food operators to discuss their activity with the public health center to determine permits or notifications. Confirm the café can prepare and serve the breakfast on site.',
      scope: 'Taito City, Tokyo, food businesses', period: 'Guidance updated April 1, 2026',
      limit: 'Check separately before preparing food at another site.',
      sources: [{ title: 'Starting a food business in Taito', publisher: 'Taito City', url: 'https://www.city.taito.lg.jp/kenkohukusi/kenkokikikanrieisei/food/shokuhineigyo/eigyo.html' }],
    },
    test: 'Compare two weekday mornings selling the items separately with two offering the set. Track paid breakfasts per 100 guests, leftovers and margin per staff hour.',
  },
] satisfies readonly CityHubPriority[];
