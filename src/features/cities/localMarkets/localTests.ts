import type { ReleasedCityId } from '../../../data/cityReleases.ts';

// Test ideas are editorial suggestions. Never mix them into reported observations.
export const localTests: Record<ReleasedCityId, [scope: string, test: string]> = {
  'new-york': ['Taxi arrivals and dining in six zones', 'East Village has the most cab arrivals and inspected dining spots here. Try the same food walk there and in SoHo. Track paid bookings per invitation separately from taxi fares.'],
  'san-francisco': ['Parking and dining on six commercial blocks', 'Clement and Chestnut both had over 3,000 paid starts. Test the same pickup offer on both blocks and count orders per hour. Include customers who walk in.'],
  toronto: ['Three shopping centres', 'Eaton Centre leads on visits and Yorkdale on sales per square foot. Compare paid orders per 100 passersby before choosing a kiosk.'],
  'mexico-city': ['Hotels and taco shops in five boroughs', 'Compare Cuauhtémoc with Benito Juárez. Track how often a hotel referral leads to a paid tasting, keeping the route length and price fixed.'],
  'sao-paulo': ['Three Multiplan shopping centres', 'Test a tasting stand at Morumbi and Anália Franco during the same lunch window. Count paid orders and the number of people passing each stand.'],
  london: ['Two Westfield centres', 'Stratford reports more visits, while White City reports higher spend per visit. Test the same lunch bundle at both and compare gross profit per staff hour.'],
  paris: ['Three attractions and their surrounding districts', 'Compare bookings for a short orientation near the Louvre and Musée Picasso. Track paid bookings per referral so free museum visits do not inflate the result.'],
  berlin: ['Three shopping centres', 'Check current basket sizes with a short till study in Spandau and Neukölln. Resolve the operator’s conflicting spend figures before forecasting revenue.'],
  lagos: ['Four cinemas', 'Ikeja sold more tickets, yet Victoria Island took more at the box office. Compare snack purchases per 100 tickets for the same film and showtime.'],
  nairobi: ['Four Qwetu student residences', 'Try a prepaid meal pickup at Wilson View and Parklands. Compare repeat orders per 100 occupied beds after confirming current occupancy.'],
  'cape-town': ['Four shopping centres in the metro area', 'Brackenfell and Somerset West have similar traffic but different sales. Offer the same product and compare receipts per 100 visitors.'],
  mumbai: ['Two Phoenix shopping centres', 'Test Kurla and Lower Parel with equal counter space. Track sales per square foot and subtract rent before choosing a site.'],
  dubai: ['Two hotels in the 2022 portfolio', 'Refresh current room rates and occupancy in both districts before testing a hotel referral. Compare bookings per occupied room.'],
  shanghai: ['Tourism businesses in three districts', 'Jing’an reports higher agency revenue on fewer traveller visits than Huangpu. Test the same gift offer with agents in both districts and measure paid orders per referral.'],
  seoul: ['Three shopping streets', 'Compare multilingual checkout in Myeongdong and Hongdae. Track completed purchases among visitors offered the option.'],
  tokyo: ['Four stations and their wards', 'Shinjuku leads on boardings, while Shibuya leads on historical ward sales. Run separate pedestrian counts near each proposed counter before choosing a station.'],
  singapore: ['Two shopping properties', 'Tenant sales moved in opposite directions. Test the same offer at HarbourFront and Orchard over matching dates, then compare orders per staffed hour.'],
  'kuala-lumpur': ['Two mall campaigns in different years', 'The event lengths differ. Run the same three-day offer in both malls and compare redeemed receipts per day.'],
  bangkok: ['Short stays and hotels in five districts', 'Test a dinner referral with hotels in Pathum Wan and Bang Rak. Compare paid covers per hotel invitation at the same menu price.'],
  manila: ['Two resorts in Metro Manila', 'Vertis North served more covers, while Entertainment City reported a higher average check. Test one add-on and compare incremental revenue per diner.'],
  jakarta: ['Five mainland municipalities', 'Compare meal pickup in Central and North Jakarta. Recount nearby eateries, then track repeat orders on the same weekday menu.'],
  'ho-chi-minh-city': ['Five business districts on 2023 boundaries', 'Test the same meeting package in District 1 and Tân Bình. Measure deposits per company contacted and verify present-day office locations.'],
  sydney: ['Five Westfield centres in Greater Sydney', 'The CBD and Parramatta have similar visit counts. Compare paid redemptions per staffed hour at the same point in the weekly shopping cycle.'],
  auckland: ['Four Westfield centres', 'Manukau records more visits than St Lukes, yet St Lukes reports higher sales. Test identical lunch bundles and compare orders per 100 offers.'],
};
