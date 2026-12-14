import type { CityLaunchPilot } from './cityHubTypes.ts';

export const cityLaunchPilots = {
  lagos: {
    introduction: "Compare grocery prices in Oniru and test whether shoppers prefer an evening meal kit or separate ingredients.",
    title: "Test an evening meal kit in Oniru",
    action: "Check the same produce at Prince Ebeano and Feebees. At one shop, alternate a meal kit and the same ingredients sold separately across four evening pickup windows.",
    measure: "Compare paid orders per offer, uncollected baskets and margin after packing and handoff."
  },
  nairobi: {
    introduction: "Compare fruit and snack prices in Westlands and test a prepaid basket for weekday pickup.",
    title: "Test a fruit and snack basket in Westlands",
    action: "Check prices at Naivas Westlands and Cilantro Sprouts. With one shop, offer a prepaid basket or the same items separately on comparable weekdays.",
    measure: "Compare paid baskets per person approached, repeat pickups within seven days and margin after spoilage."
  },
  "cape-town": {
    introduction: "Compare guided walks and test a weekday departure with one city-centre hotel.",
    title: "Test a weekday walk from a hotel lobby",
    action: "Partner with one willing hotel and a registered guide. Try the same walk from the lobby or a nearby city meeting point on comparable weekdays.",
    measure: "Record paid bookings per referral, attendance and what remains after paying the guide and the hotel."
  },
  shanghai: {
    introduction: "Check gift prices on Nanjing Road and test whether a bilingual card helps visitors choose a local pastry.",
    title: "Test bilingual cards in one bakery",
    action: "Confirm the price and weight of one bag of butterfly crackers. At the same East Nanjing Road shop, alternate bilingual and standard product cards over four matched sales windows.",
    measure: "Compare paid baskets per visitor approached and the number of checkout questions for each card."
  },
  seoul: {
    introduction: "Compare skincare prices in Myeongdong and test whether shoppers prefer a lower upfront price or a lower cost per mL.",
    title: "Test two bottle sizes in Myeongdong",
    action: "Verify both shelf prices and stock. Alternate a 55 mL bottle and a 100 mL bottle of the same product in four matched windows. Show price and cost per mL.",
    measure: "Compare paid purchases and margin per shopper offered each size."
  },
  tokyo: {
    introduction: "Compare boxed gifts near Shinjuku Station and test whether a translated ingredient card helps visitors choose.",
    title: "Test a translated ingredient card in Shinjuku",
    action: "Use the same box, counter, price and pickup terms for four one-hour slots. Alternate standard information with the same information plus a translated ingredient card.",
    measure: "Compare purchases per shopper approached, checkout questions and margin after translation and printing."
  },
  mumbai: {
    introduction: "Compare snack and coffee prices in Kurla and test a quick lunch pickup at Phoenix Marketcity.",
    title: "Test a snack and coffee bundle in Kurla",
    action: "At one stall, alternate a two-item bundle and the same items à la carte over four comparable lunch periods. Keep the combined price and pickup point fixed.",
    measure: "Compare paid orders per shopper approached, median pickup time and margin after packaging."
  },
  auckland: {
    introduction: "Compare weekday lunch prices and queues in central Auckland and plan a pickup trial.",
    title: "Test a weekday lunch basket in central Auckland",
    action: "Check lunch prices and queues at Woolworths Metro Albert Street and New World Metro Queen Street. Test the same meal and price with shops near 45 and 210 Queen Street on matching weekdays from noon to 2 pm.",
    measure: "Compare paid pickups per 100 offers, wait times and margin after food, packaging and staffing at each location."
  }
} satisfies Record<string, CityLaunchPilot>;
