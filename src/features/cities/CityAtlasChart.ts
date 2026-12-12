import { createElement as el, type ReactNode } from 'react';
import { compactText, numericText } from './cityAtlasModel.ts';

type Label = { position: number; text: string };
type ChartSeries = {
  values: readonly number[];
  labels: Label[];
  unit: string;
  description: string;
  positions?: number[];
  projectionFrom?: number;
  bars?: boolean;
  allowBelowZero?: boolean;
};

function scale(values: readonly number[], allowBelowZero: boolean) {
  const lowest = allowBelowZero ? Math.min(0, ...values) : 0;
  const highest = Math.max(0, ...values);
  const roughStep = (highest - lowest || 1) / 3;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const step = ([1, 2, 2.5, 5, 10].find(n => n * magnitude >= roughStep) ?? 10) * magnitude;
  const bottom = Math.floor(lowest / step) * step;
  const top = Math.max(bottom + step, Math.ceil(highest / step) * step);
  const ticks = Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => bottom + step * i);
  return { ticks, percent: (value: number) => (value - bottom) * 100 / (top - bottom) };
}

export function AtlasChart({ values, labels, description, unit, positions, projectionFrom, bars, allowBelowZero = false }: ChartSeries) {
  const { ticks, percent } = scale(values, allowBelowZero);
  const x = (i: number) => positions ? positions[i] : (i + 0.5) / values.length;
  const y = (i: number) => 100 - percent(values[i]);
  const point = (i: number) => (x(i) * 100).toFixed(3) + ',' + y(i).toFixed(3);
  const split = projectionFrom ?? values.length - 1;
  const solid = values.slice(0, split + 1).map((_, i) => point(i)).join(' ');
  const projected = values.slice(split).map((_, i) => point(i + split)).join(' ');
  const mark = (i: number, className: string) => el('i', {
    key: i, className, style: { left: x(i) * 100 + '%', bottom: percent(values[i]) + '%' },
  });
  let drawing: ReactNode;
  if (bars) {
    drawing = values.map((num, i) => el('span', { key: i,
      className: 'ca-bar' + (projectionFrom !== undefined && i > projectionFrom ? ' ca-projected' : ''),
      style: { left: x(i) * 100 + '%', height: percent(num) + '%', width: 56 / values.length + '%' },
    }));
  } else {
    drawing = [
      el('svg', { key: 'line', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': true, focusable: false },
        el('polygon', { className: 'ca-line-area', points: point(0).split(',')[0]+',100 '+solid+' '+point(split).split(',')[0]+',100' }),
        el('polyline', { points: solid, className: 'ca-line', vectorEffect: 'non-scaling-stroke' }),
        projectionFrom !== undefined && el('polyline', { points: projected, className: 'ca-line ca-dashed', vectorEffect: 'non-scaling-stroke' }),
      ),
      ...values.map((_, i) => mark(i, 'ca-point' + (i > split ? ' ca-projected' : ''))),
    ];
  }
  return el('figure', { className: 'ca-figure', 'aria-label': description, role: 'img' },
    el('figcaption', null, unit),
    el('div', { className: 'ca-plot', 'aria-hidden': true },
      ticks.map(tick => el('div', { className: 'ca-rule', key: tick, style: { bottom: percent(tick) + '%' } },
        el('span', null, Math.abs(tick) >= 1000 ? compactText.format(tick) : numericText.format(tick)))),
      drawing,
      labels.map(label => el('span', { key: label.text, className: 'ca-xlabel', style: { left: label.position * 100 + '%' } }, label.text)),
    ),
  );
}
