import type { ReleasedCityId } from '../../data/cityReleases.ts';

export type CityHubId = ReleasedCityId;

export type CityHubLink = { title: string; url: string };
export type CityHubSource = CityHubLink & { publisher: string };
export type CityLaunchPilot = { introduction: string; title: string; action: string; measure: string };

export type CityHubEvidence = {
  title: string;
  reading: string;
  scope: string;
  period: string;
  limit: string;
  sources: readonly CityHubSource[];
};

export type CityHubPriority = {
  id: 'finance' | 'digital-services' | 'retail' | 'food-service';
  title: string;
  scope: string;
  demand: CityHubEvidence;
  competition: CityHubEvidence;
  cost: CityHubEvidence;
  rules: CityHubEvidence;
  test: string;
  links?: readonly CityHubLink[];
};

export type CityHubContent = {
  id: CityHubId;
  name: string;
  heading: string;
  description: string;
  boundary: string;
  overview: readonly CityHubEvidence[];
  industries: {
    heading: string;
    classification: string;
    scope: string;
    categories: readonly { code?: string; name: string; url?: string }[];
    source?: CityHubSource;
    directory?: CityHubLink;
  };
  priorities: readonly CityHubPriority[];
  research?: {
    pilot: CityLaunchPilot;
    questions: readonly string[];
    sources: readonly CityHubSource[];
  };
  phases: readonly { day: 30 | 60 | 90; title: string; action: string; outcome: string }[];
  links: readonly CityHubLink[];
};
