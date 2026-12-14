import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import type { MetricSeries } from './types.ts';

type BasketItem = {
  product: string;
  unit: string;
  price: number;
  include: 'both' | 'first' | 'second';
  url: string;
};

type Basket = {
  city: string;
  title: string;
  store: string;
  currency: 'KES' | 'NGN';
  labels: [string, string];
  items: BasketItem[];
  detail: string;
};

export const groceryBaskets: Partial<Record<ReleasedCityId, Basket>> = {
  nairobi: {
    city: 'Nairobi', currency: 'KES', title: 'Fruit and snack basket prices',
    store: 'Cilantro Sprouts · Sarit Centre, Westlands',
    labels: ['Bananas + peanuts', 'Apples + peanuts'],
    items: [
      { product: 'Long bananas', unit: '1 kg', price: 99, include: 'first', url: 'https://cilantrosprouts.ke/banana-long-p-kg.html' },
      { product: 'Cripps Red apples', unit: '1 kg', price: 489, include: 'second', url: 'https://cilantrosprouts.ke/apples-cripps-red-p-kg.html' },
      { product: 'Tabasco roasted peanuts', unit: '30 g', price: 179, include: 'both', url: 'https://cilantrosprouts.ke/tabasco-roasted-peanuts-30gm.html' },
    ],
    detail: 'Each example pairs a kilo of fruit with one peanut pack. Flow added the listed prices, excluding delivery. Check availability and pickup terms with the store.',
  },
  lagos: {
    city: 'Lagos', currency: 'NGN', title: 'What delivery adds to a produce basket',
    store: 'Karis Supermarket · Lekki Phase II, Lagos',
    labels: ['Store pickup', 'Victoria Island delivery'],
    items: [
      { product: 'Unripe plantain', unit: '1 kg', price: 2071, include: 'both', url: 'https://www.karismart.com/products/plantain-unripe' },
      { product: 'Fresh tomatoes', unit: '1 kg', price: 5000, include: 'both', url: 'https://www.karismart.com/products/fresh-tomatoes' },
      { product: 'Estimated delivery fee', unit: 'Victoria Island', price: 1500, include: 'second', url: 'https://www.karismart.com/help/delivery' },
    ],
    detail: 'Both estimates use one kilo each of plantain and tomatoes at Karis in Lekki. The delivery option adds the estimated Victoria Island fee. Confirm the address, stock and Oniru pickup price before testing.',
  },
};

export const basketPeriod = 'Listings checked December 14, 2026';
const money = new Intl.NumberFormat('en-US');

export function basketItemIncluded(item: BasketItem, option: number) {
  return item.include === 'both' || item.include === (option === 0 ? 'first' : 'second');
}

export function basketTotal(basket: Basket, option: number) {
  return basket.items.reduce((total, item) => total + (basketItemIncluded(item, option) ? item.price : 0), 0);
}

export function basketBenchmark(city: 'nairobi' | 'lagos'): MetricSeries {
  const basket = groceryBaskets[city]!;
  return {
    title: basket.title, scope: basket.store, period: basketPeriod,
    unit: basket.currency + ' per example basket',
    points: basket.labels.map((label, i) => ({
      label,
      value: basketTotal(basket, i),
    })),
    note: basket.detail,
    sources: basket.items.map(item => ({
      title: item.product + ' · ' + item.unit + ' · ' + basket.currency + ' ' + money.format(item.price),
      url: item.url,
    })),
  };
}
