import type { CityLaunchPilot } from './cityHubTypes.ts';

export const cityLaunchPilots = {
  lagos: {
    title: "Test a grocery pickup on Victoria Island",
    action: "Price the same basket at SPAR and Hubmart. With a participating retailer, offer one pickup window and let shoppers reserve the basket by phone.",
    measure: "Track collected orders, uncollected baskets and margin after packing and handoff."
  },
  nairobi: {
    title: "Test a fresh-food basket in Westlands",
    action: "Compare the same products at Naivas Westlands and Carrefour Sarit. Ask nearby households to reserve a fixed-price basket for pickup with a local retailer.",
    measure: "Compare paid orders, spoilage and repeat purchases for the same pickup day each week."
  },
  "cape-town": {
    title: "Test a weekday visitor service with a city-centre hotel",
    action: "Compare what ONOMO and Holiday Inn Express already offer guests. Ask one willing hotel to trial a bookable local outing at its reception on weekdays.",
    measure: "Record bookings per referral, cancellations and what remains after the hotel and operator are paid."
  },
  shanghai: {
    title: "Test a visitor shopping guide on East Nanjing Road",
    action: "Compare how Daimaru and Shanghai No. 1 explain the checkout and departure-refund process. Offer a short bilingual shopping guide to visitors on the same street.",
    measure: "Record which questions the guide resolves, visits it produces and what participating shops would pay for referrals."
  },
  seoul: {
    title: "Test a shopping itinerary in Myeong-dong",
    action: "Compare the same visitor basket at Lotte and Shinsegae. Trial a two-stop itinerary and record which directions, prices or collection instructions shoppers need.",
    measure: "Track itinerary starts, completed visits and demand for a second route."
  },
  tokyo: {
    title: "Test two shopping routes from Shinjuku Station",
    action: "Compare a route to Isetan with one to Takashimaya. Help visitors find the correct exit and understand the retailer’s tax-free process, then observe where they get stuck.",
    measure: "Compare completed routes, time to the shop and visitors who would pay for assistance."
  },
  mumbai: {
    title: "Test a grocery pickup in western Mumbai",
    action: "Compare a staple basket at Reliance SMART in Mahim and Foodstories on Hill Road. Choose one catchment for the trial and offer a fixed collection window through a participating shop.",
    measure: "Count completed pickups, repeat buyers and margin per basket after staffing and handoff costs."
  },
  auckland: {
    title: "Test a weekday lunch basket in central Auckland",
    action: "Compare the same lunch items and queue times at Woolworths Metro Albert Street and New World Metro on Queen Street. Ask a participating shop to trial a fixed-price lunch pickup.",
    measure: "Count paid pickups, time spent waiting and repeat orders on the same weekdays before adding another location."
  }
} satisfies Record<string, CityLaunchPilot>;
