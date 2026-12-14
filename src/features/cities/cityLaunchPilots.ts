import type { CityLaunchPilot } from './cityHubTypes.ts';

export const cityLaunchPilots = {
  lagos: {
    introduction: "Compare grocery options on Victoria Island and plan a pickup trial around one retailer and one collection window.",
    title: "Test a grocery pickup on Victoria Island",
    action: "Price the same basket at SPAR and Hubmart. With a participating retailer, offer one pickup window and let shoppers reserve the basket by phone.",
    measure: "Track collected orders, uncollected baskets and margin after packing and handoff."
  },
  nairobi: {
    introduction: "Compare fresh-food prices in Westlands and plan a pickup trial with a local retailer.",
    title: "Test a fresh-food basket in Westlands",
    action: "Compare the same products at Naivas Westlands and Carrefour Sarit. Ask nearby households to reserve a fixed-price basket for pickup with a local retailer.",
    measure: "Compare paid orders, spoilage and repeat purchases for the same pickup day each week."
  },
  "cape-town": {
    introduction: "Compare city-centre hotels and plan a trial of a weekday outing that guests can book at reception.",
    title: "Test a weekday visitor service with a city-centre hotel",
    action: "Compare what ONOMO and Holiday Inn Express already offer guests. Ask one willing hotel to trial a bookable local outing at its reception on weekdays.",
    measure: "Record bookings per referral, cancellations and what remains after the hotel and operator are paid."
  },
  shanghai: {
    introduction: "Compare the visitor services on East Nanjing Road and plan a trial of a bilingual shopping guide.",
    title: "Test a visitor shopping guide on East Nanjing Road",
    action: "Compare how Daimaru and Shanghai No. 1 explain the checkout and departure-refund process. Offer a short bilingual shopping guide to visitors on the same street.",
    measure: "Record which questions the guide resolves, visits it produces and what participating shops would pay for referrals."
  },
  seoul: {
    introduction: "Compare duty-free shopping in Myeong-dong and plan a two-stop itinerary for visitors.",
    title: "Test a shopping itinerary in Myeong-dong",
    action: "Compare the same visitor basket at Lotte and Shinsegae. Trial a two-stop itinerary and record which directions, prices or collection instructions shoppers need.",
    measure: "Track itinerary starts, completed visits and demand for a second route."
  },
  tokyo: {
    introduction: "Compare shopping routes from Shinjuku Station and test where visitors need help with directions or tax-free purchases.",
    title: "Test two shopping routes from Shinjuku Station",
    action: "Compare a route to Isetan with one to Takashimaya. Help visitors find the correct exit and understand the retailer’s tax-free process, then observe where they get stuck.",
    measure: "Compare completed routes, time to the shop and visitors who would pay for assistance."
  },
  mumbai: {
    introduction: "Compare grocery baskets in western Mumbai and plan a pickup trial in one neighborhood.",
    title: "Test a grocery pickup in western Mumbai",
    action: "Compare a staple basket at Reliance SMART in Mahim and Foodstories on Hill Road. Choose one catchment for the trial and offer a fixed collection window through a participating shop.",
    measure: "Count completed pickups, repeat buyers and margin per basket after staffing and handoff costs."
  },
  auckland: {
    introduction: "Compare weekday lunch prices and queues in central Auckland and plan a pickup trial.",
    title: "Test a weekday lunch basket in central Auckland",
    action: "Check lunch prices and queues at Woolworths Metro Albert Street and New World Metro Queen Street. Test the same meal and price with shops near 45 and 210 Queen Street on matching weekdays from noon to 2 pm.",
    measure: "Compare paid pickups per 100 offers, wait times and margin after food, packaging and staffing at each location."
  }
} satisfies Record<string, CityLaunchPilot>;
