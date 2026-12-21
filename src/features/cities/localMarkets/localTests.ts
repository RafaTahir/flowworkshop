import type { ReleasedCityId } from '../../../data/cityReleases.ts';

// Test ideas are editorial suggestions. Never mix them into reported observations.
export const localTests: Record<ReleasedCityId, [scope: string, test: string]> = {
  'new-york': ['Nine taxi zones and selected street counters', 'East Village has the most cab arrivals and inspected dining spots here. Try the same food walk there and in SoHo. Track paid bookings per invitation separately from taxi fares.'],
  'san-francisco': ['Nine commercial blocks and their districts', 'Clement and Chestnut both had over 3,000 paid starts. Test the same pickup offer on both blocks and count orders per hour. Include customers who walk in.'],
  toronto: ['Six shopping centres', 'Eaton Centre has the highest published visit count. Yorkdale leads on sales per square foot. Compare paid orders per 100 passersby before choosing a kiosk.'],
  'mexico-city': ['Hotels and taco shops in eight boroughs', 'Compare Cuauhtémoc with Benito Juárez. Track how often a hotel referral leads to a paid tasting, keeping the route length and price fixed.'],
  'sao-paulo': ['Five metro shopping centres', 'Test a tasting stand at Morumbi and Anália Franco during the same lunch window. Count paid orders and the number of people passing each stand.'],
  london: ['Six shopping centres', 'Stratford reports more visits, while White City reports higher spend per visit. Test the same lunch bundle at both and compare gross profit per staff hour.'],
  paris: ['Six attractions and their districts', 'Compare bookings for a short orientation near the Louvre and Musée Picasso. Track paid bookings per referral so free museum visits do not inflate the result.'],
  berlin: ['Four shopping centres', 'Check current basket sizes with a short till study in Spandau and Neukölln. Resolve the operator’s conflicting spend figures before forecasting revenue.'],
  lagos: ['Eight cinemas', 'Ikeja sold far more tickets than Victoria Island but their box office totals were close. Compare snack purchases per 100 tickets for the same film and showtime.'],
  nairobi: ['Six Qwetu student residences', 'Try a prepaid meal pickup at Wilson View and Parklands. Compare repeat orders per 100 occupied beds after confirming current occupancy.'],
  'cape-town': ['Six metro shopping centres', 'Brackenfell and Somerset West have similar traffic but different sales. Offer the same product and compare receipts per 100 visitors.'],
  mumbai: ['Six malls across Greater Mumbai', 'Test Kurla and Lower Parel with equal counter space. Track sales per square foot and subtract rent before choosing a site.'],
  dubai: ['Four hotels in 2022', 'Refresh current room rates and occupancy in the target districts before testing a hotel referral. Compare bookings per occupied room.'],
  shanghai: ['Tourism businesses in five districts', 'Jing’an reports higher agency revenue on fewer traveller visits than Huangpu. Test the same gift offer with agents in both districts and measure paid orders per referral.'],
  seoul: ['Seven shopping districts', 'Compare multilingual checkout in Myeongdong and Hongdae. Track completed purchases among visitors offered the option.'],
  tokyo: ['Eight stations and their wards', 'Shinjuku leads on boardings, while Shibuya leads on historical ward sales. Run separate pedestrian counts near each proposed counter before choosing a station.'],
  singapore: ['Four shopping properties', 'HarbourFront and Orchard show opposite sales trends over different periods. Test the same offer at HarbourFront and Orchard over matching dates, then compare orders per staffed hour.'],
  'kuala-lumpur': ['Four mall campaigns across three years', 'The event lengths differ. Run the same three-day offer at each mall and compare redeemed receipts per day.'],
  bangkok: ['Eight short-stay markets and five hotel districts', 'Test a dinner referral with hotels in Pathum Wan and Bang Rak. Compare paid covers per hotel invitation at the same menu price.'],
  manila: ['Four Metro Manila resorts and two dining checks', 'Vertis North served more covers, while Entertainment City reported a higher average check. Test one add-on and compare incremental revenue per diner.'],
  jakarta: ['Five mainland municipalities and the Thousand Islands', 'Compare meal pickup in Central and North Jakarta. Recount nearby eateries, then track repeat orders on the same weekday menu.'],
  'ho-chi-minh-city': ['Eight business districts on 2023 boundaries', 'Test the same meeting package in District 1 and Tân Bình. Measure deposits per company contacted and verify present-day office locations.'],
  sydney: ['Eight Westfield centres in Greater Sydney', 'The CBD and Parramatta have similar visit counts. Compare paid redemptions per staffed hour at the same point in the weekly shopping cycle.'],
  auckland: ['Seven shopping centres', 'Manukau records more visits than St Lukes, yet St Lukes reports higher sales. Test identical lunch bundles and compare orders per 100 offers.'],
};
