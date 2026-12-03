import type { NYCSource } from './sources.ts';

export const queensMuseumProgram = {
  id: 'queens-museum-bilalian-night-program',
  title: 'Queens Museum · Bilalian Night program',
  publisher: 'Queens Museum',
  url: 'https://queensmuseum.org/event/bilalian-night-at-the-museum/',
  use: 'Reference',
  scope: 'The museum’s public program lists the date, venue, RSVP and workshop on investing and financial literacy.',
} as const satisfies NYCSource;

export const queensMuseumWorkshop = {
  id: 'queens-museum-bilalian-night',
  boroughFips: '36081',
  title: 'Investing workshop at Bilalian Night',
  date: 'September 23, 2023',
  format: 'In person',
  venue: 'Queens Museum, New York City Building, Flushing Meadows Corona Park, Queens, NY 11368',
  pin: 'queensMuseum',
  evidenceType: 'Organizer recap',
  scope: 'The program on Black Muslim heritage included a financial literacy and investing workshop from an Islamic perspective, led by a representative of Amana Mutual Funds Trust. The event documents education. Subscription demand requires separate evidence.',
  source: {
    id: 'queens-museum-bilalian-night-recap',
    title: 'Bilalian Night at the Museum recap',
    publisher: 'Nsenga Knight',
    url: 'https://nsengaknight.com/2023/09/30/bilalian-night-at-the-museum/',
    use: 'Reference',
    scope: 'The organizer confirms the investing workshop took place in the Queens Museum atrium.',
  } satisfies NYCSource,
  relatedSources: [queensMuseumProgram],
} as const;

export const queensMuseumWorkshopFinding = {
  title: queensMuseumWorkshop.title,
  period: queensMuseumWorkshop.date + ' · Queens Museum · Organizer recap',
  finding: queensMuseumWorkshop.scope,
  question: 'After a workshop, what information would help you check an investment against your own standards?',
  sources: [queensMuseumWorkshop.source, queensMuseumProgram],
};
