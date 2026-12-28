// The operators publish dated releases. PUBAT embeds its figures in chart images
// inside 7–27 MB PDFs. Keep the verified readings here rather than downloading
// those files on a phone or treating a fresh HTTP request as a new observation.
const oneBangkok = 'https://www.onebangkok.com/en/press-media/one-bangkok-retail-next-chapter/';
const centralPark = 'https://www.centralpattana.co.th/en/shopping/shopping-update/lifestyle-activities/1646/central-pattana-marks-one-year-of-success-for-central-park-from-bangkoks-new-landmark-to-bangkoks-world-stage-elevating-bangkok-into-a-world-class-metropolis';

// PUBAT, 2569 (2026), General Information, pp. 4–5 in each report.
// The final charts supersede preliminary press estimates. Use on-site sales
// only. The spring fair's publishing-rights deals are separate.
const pubat = {
  source: 'PUBAT · 2026 fair statistics',
  url: 'https://pubat.or.th/statistics2569/',
  period: '23 Oct – 1 Nov 2026',
};
const expo = { area: 'Khlong Toei', name: 'Book Expo Thailand' };

// BallThai's public WordPress feed posts an attendance roundup after each
// round. Select only Port FC's own line at PAT Stadium, never the league sum.
const publisher = 'https://www.ballthai.com/';
const crowdReports = publisher + 'wp-json/wp/v2/posts?per_page=4&_fields=date,link,content&search='
  + encodeURIComponent('แพท สเตเดียม จำนวนผู้เข้าชม');

function homeMatch(post, now) {
  const url = post?.link;
  if (typeof url !== 'string' || !url.startsWith(publisher) || url.length > 700 ||
      !/^[a-z0-9%-]+\/$/i.test(url.slice(publisher.length)) ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(post.date) ||
      typeof post.content?.rendered !== 'string') return;
  const time = Date.parse(post.date + '+07:00');
  if (!Number.isFinite(time) || time > now || now - time > 90 * 86_400_000) return;
  const text = post.content.rendered.replace(/<[^>]*>/g, ' ').replace(/&nbsp;|\s/g, ' ').replace(/ +/g, ' ');
  const season = /ลีกหนึ่ง (?:ฤดูกาล )?(20\d\d)\/(\d\d).{0,40}?สัปดาห์ที่ (\d{1,2})\b/.exec(text);
  if (!season || Number(season[1]) + 1 !== 2000 + Number(season[2]) ||
      ![season[1], '20' + season[2]].includes(post.date.slice(0, 4)) ||
      Number(season[3]) < 1 || Number(season[3]) > 30) return;
  const counts = [...text.matchAll(/การท่าเรือ เอฟซี [^:]{1,70}? (?:ณ )?(?:สนาม)?แพท สเตเดียม จำนวนผู้เข้าชม :? ?([1-9]\d{0,2}|[1-9],\d{3}) คน/g)];
  if (counts.length !== 1) return;
  const value = Number(counts[0][1].replace(',', ''));
  if (value > 6250) return; // stadium capacity for this season
  return { time, value, url, date: post.date.slice(0, 10), round: season[3], season: season[1] + '/' + season[2] };
}

async function stadium(now, signal) {
  const timeout = AbortSignal.timeout(5500);
  const response = await fetch(crowdReports, {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout, redirect: 'error',
    headers: { Accept: 'application/json', 'User-Agent': 'Flow City Guides (https://flowworkshop.vercel.app)' },
  });
  if (!response.ok || !response.body || !response.headers.get('content-type')?.includes('application/json')) {
    await response.body?.cancel();
    return;
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    if ((bytes += chunk.length) > 160_000) return;
    chunks.push(chunk);
  }
  const posts = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!Array.isArray(posts) || posts.length > 4) return;
  const matches = posts.map(post => homeMatch(post, now)).filter(Boolean).sort((a, b) => b.time - a.time);
  const match = matches[0];
  if (!match) return;
  return {
    kind: 'footfall', title: 'Port FC home crowd', period: 'Reported ' + match.date,
    unit: 'spectators', source: 'BallThai · match report', url: match.url,
    rows: [{ area: 'Khlong Toei', name: 'PAT Stadium', value: match.value,
      detail: 'Thai League 1 · ' + match.season + ' · Round ' + match.round }],
    note: 'Attendance at one home match. Updated when BallThai publishes a matching report. The count covers spectators inside the ground and excludes street traffic.',
  };
}

// BMA final FY 2569 report. Rows 7, 35, 6, 30 and 18, Oct 2025 through Sep 2026.
// Use this edition for all twelve months. Some values have changed since the
// earlier six-month report. Dashes before the Bang Rak opening stay null.
const centres = [
  ['Pathum Wan', 'Lumphini', [18_764, 19_665, 18_996, 22_066, 22_389, 33_392, 33_253, 41_931, 36_628, 38_516, 46_978, 43_824]],
  ['Bang Rak', 'Bang Rak', [null, null, null, 6_953, 5_965, 6_230, 6_495, 6_467, 6_934, 7_210, 7_536, 7_615]],
  ['Khlong Toei', 'Khlong Toei', [26_008, 21_633, 18_506, 20_143, 21_352, 21_796, 21_802, 22_722, 23_148, 23_678, 43_678, 37_763]],
  ['Watthana', 'Wat That Thong', [2_778, 2_918, 3_221, 3_498, 3_279, 3_376, 3_331, 3_564, 3_766, 3_826, 3_830, 3_741]],
  ['Bang Na', 'Bang Na', [2_124, 2_522, 2_640, 2_360, 2_748, 2_748, 2_461, 2_488, 2_291, 2_492, 2_994, 2_412]],
];

// Library report rows 2, 13 and 25. The 2017 BMA directory lists the facilities
// by district (rows 31, 32 and 34). Do not treat historical coordinates as current.
const libraries = [
  ['Pathum Wan', 'Lumphini Park', [4_093, 4_679, 10_046, 8_078, 9_096, 14_619, 9_475, 10_076, 11_239, 10_894, 10_837, 8_618]],
  ['Huai Khwang', 'Huai Khwang', [1_237, 1_473, 1_313, 1_691, 1_413, 1_525, 1_196, 1_653, 1_581, 1_709, 1_586, 1_507]],
  ['Khlong San', 'Anongkharam', [869, 903, 856, 996, 896, 916, 743, 917, 848, 946, 931, 864]],
];

function monthlyRows(sites) {
  return sites.map(([area, name, history]) => ({
    area, name, value: history.at(-1), detail: 'August · ' + history.at(-2).toLocaleString('en-US'),
    history: [...history],
  }));
}

function libraryReport() {
  return {
    kind: 'footfall', title: 'Public library attendance', period: 'Sep 2026', unit: 'recorded visits',
    source: 'Bangkok Metropolitan Administration · pp. 1–2',
    url: 'https://webportal.bangkok.go.th/public/user_files_editor/299/2%20Download/b5.pdf',
    mirrorUrl: 'https://webportal.bangkok.go.th/upload/user/00000354/plan/report/09.pdf#page=38',
    mirrorLabel: '2017 library directory', firstMonth: '2025-10', rows: monthlyRows(libraries),
    note: 'The city counts service users at these three libraries. Visits can repeat. The historical directory identifies the districts. Check current addresses before visiting. Counts exclude passers-by and cannot measure purchases.',
  };
}

function centreReport() {
  return {
    kind: 'footfall', title: 'Recreation centre attendance', period: 'Sep 2026',
    unit: 'recorded visits', source: 'Bangkok Metropolitan Administration · pp. 1–2',
    url: 'https://webportal.bangkok.go.th/public/user_files_editor/299/2%20Download/b1.pdf',
    firstMonth: '2025-10',
    rows: monthlyRows(centres),
    note: 'One public centre per district. Visitors can return and opening days vary. Bang Rak opened in January. The city revised some earlier months in this full-year report. Counts exclude people passing outside and do not measure sales.',
  };
}

export async function bangkok({ now, signal }) {
  signal?.throwIfAborted();
  const series = [];
  if (now >= Date.parse('2026-09-15')) {
    series.push({
      kind: 'footfall', title: 'Annual shopping centre visits', period: 'Reported Sep 2026',
      unit: 'million visits · lower bounds', source: 'One Bangkok', url: oneBangkok,
      mirrorLabel: 'Central Pattana', mirrorUrl: centralPark,
      rows: [
        { area: 'Pathum Wan', name: 'One Bangkok', value: 40, detail: 'Over 40 million a year · 15 Sep' },
        { area: 'Bang Rak', name: 'Central Park', value: 25, detail: 'Over 25 million in its first year · 4 Sep' },
      ],
      note: 'Each operator reports its own annual period. Visits can repeat and cover the centre only. Neither figure measures current street traffic.',
    }, {
      kind: 'spending', title: 'Retail sales growth', period: 'Reported 15 Sep 2026',
      unit: '% year on year · lower bound', source: 'One Bangkok', url: oneBangkok,
      rows: [{ area: 'Pathum Wan', name: 'One Bangkok', value: 50, detail: 'Sales rose by more than 50%' }],
      note: 'The operator includes newly opened shops. The increase covers this retail complex only. No transaction total or average purchase was disclosed.',
    });
  }

  // The organizer updated its 2026 statistics page on 18 December.
  if (now >= Date.parse('2026-12-18')) {
    series.push({
      ...pubat, kind: 'footfall', title: 'Book fair attendance', unit: 'visits · rounded',
      rows: [{ ...expo, value: 1_360_000, detail: '10 days · 1.51 million over 11 days in 2025' }],
      note: 'Queen Sirikit National Convention Center only. The separate 12-day spring fair here drew 1.37 million visits from 26 March to 6 April. Repeat visits may count.',
    }, {
      ...pubat, kind: 'spending', title: 'On-site book sales', unit: 'THB',
      rows: [{ ...expo, value: 499_810_000, detail: '10 days · ฿474.73 million over 11 days in 2025' }],
      note: 'Sales at Queen Sirikit National Convention Center only. The separate spring fair here recorded ฿444 million in book sales, excluding rights deals. These totals cannot tell us how much each buyer spent.',
    });
  }
  // Verified on 28 Dec 2026. Keep earlier requests on the prior report.
  if (now >= Date.parse('2026-12-28')) {
    series.push(centreReport(), libraryReport());
  } else if (now >= Date.parse('2026-04-01')) {
    series.push({
      kind: 'footfall', title: 'Recreation centre attendance', period: 'Mar 2026',
      unit: 'recorded visits', source: 'Bangkok Metropolitan Administration · pp. 1–2',
      url: 'https://webportal.bangkok.go.th/public/user_files_editor/299/1%20Pagrad/a5.pdf',
      rows: [
        { area: 'Pathum Wan', name: 'Lumphini', value: 33_432, detail: 'February · 19,141' },
        { area: 'Bang Rak', name: 'Bang Rak', value: 6_230, detail: 'February · 5,965' },
        { area: 'Khlong Toei', name: 'Khlong Toei', value: 21_796, detail: 'February · 21,352' },
        { area: 'Watthana', name: 'Wat That Thong', value: 3_184, detail: 'February · 3,129' },
        { area: 'Bang Na', name: 'Bang Na', value: 2_708, detail: 'February · 2,698' },
      ],
      note: 'One public centre per district. The city counts service users who may return. Opening days and month lengths vary. These figures exclude people passing outside.',
    });
  }
  if (now >= Date.parse('2026-09-01')) {
    // A missing roundup must not suppress the separately published venue data.
    const latest = await stadium(now, signal).catch(() => undefined);
    signal?.throwIfAborted();
    if (latest) series.unshift(latest);
  }
  return series;
}
