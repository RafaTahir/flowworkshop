// City-centre counters from Heart of the City (CC BY 4.0), checked 28 Dec 2026.
// Dashboard code + title pairs identify channels. Multiple channels can share
// coordinates and should never be added together as independent pedestrians.
// https://www.hotcity.co.nz/city-centre/results-and-statistics/pedestrian-counts
// https://www.hotcity.co.nz/documents/pedestrian-geodata-update-dec-2023
// https://creativecommons.org/licenses/by/4.0/
// Excludes dashboard L3S and L7. Their channel totals did not match the
// November workbook on 16, 19 or 24 Nov. Verify with scripts/verify-auckland-counters.mjs.
export const counters = [
  ['CL19', '150 K Road', -36.857973, 174.760382],
  ['CL5', '210 Queen Street', -36.848899, 174.76541],
  ['CL14', '107 Quay Street', -36.843015, 174.766494],
  ['CL24', '188 Quay St Lower Albert (EW)', -36.84306, 174.76573],
  ['CL25', '188 Quay St Lower Albert (NS)', -36.84306, 174.76573],
  ['CL9', 'Te Ara Tahuhu Walkway', -36.84465, 174.769645],
  ['CL13', 'Commerce Street West', -36.844912, 174.768065],
  ['CL17', '7 Custom Street East', -36.844722, 174.767057],
  ['CL3', '45 Queen Street', -36.845001, 174.766266],
  ['CL18', '30 Queen Street', -36.84495, 174.766575],
  ['CL20', '19 Shortland Street', -36.846576, 174.766946],
  ['CL21', '2 High Street', -36.846846, 174.766855],
  ['CL15', '1 Courthouse Lane', -36.84817, 174.76705],
  ['CL23', '61 Federal Street', -36.847964, 174.762729],
  ['CL2', '59 High Street', -36.848924, 174.766186],
  ['CL10', '205 Queen Street', -36.848986, 174.764784],
  ['CL8', '8 Darby Street (EW)', -36.849422, 174.764172],
  ['CL7', '8 Darby Street (NS)', -36.849422, 174.764172],
  ['CL4', '261 Queen Street', -36.850792, 174.764556],
  ['CL22', '297 Queen Street', -36.852232, 174.763915],
  ['L8', 'Commercial Bay Hugo Boss', -36.84362, 174.76692],
  ['L9', 'Commercial Bay Quay St', -36.84328, 174.76684],
  ['CL6', '183 K Road', -36.857774, 174.760123],
  // These publisher labels lack coordinates in the April location workbook.
  ['L1NS', '171 Queen St (NS)'],
  ['L3EW', '61 Albert St (EW)'],
  ['L2EW', '91 Albert St (EW)'],
  ['L2NS', '91 Albert St (NS)'],
  ['L11EW', '78 Victoria St (EW)'],
  ['L12EW', '77 Victoria St (EW)'],
  ['L12NS', '77 Victoria St (NS)'],
].map(([code, name, lat, lon]) => ({ code, name, lat, lon }));
