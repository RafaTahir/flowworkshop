export type SignalSource = { title: string; url: string };

export type MarketInsight = {
  kind: 'change' | 'ratio' | 'share' | 'points' | 'difference';
  value: number;
  display: string;
  printDisplay?: string;
  label: string;
  numerator: string;
  denominator?: string;
};

export type MetricSeries = {
  title: string;
  unit: string;
  scaleMax?: number;
  insight?: MarketInsight;
  period: string;
  scope: string;
  note: string;
  points: readonly { label: string; value: number }[];
  sources: readonly SignalSource[];
};

export type Rival = {
  name: string;
  offer: string;
  channel: string;
  scope: string;
  source: SignalSource;
};

export type MarketSignals = {
  focus: string;
  demand: MetricSeries;
  spending: MetricSeries;
  competition: MetricSeries;
  rivals: readonly Rival[];
  opportunity: { hypothesis: string; test: string };
};
