import { BASE_URL } from '@/app/config';
import { StorageService } from './storage';

export interface MarketQueryParams {
  state?: string;
  district?: string;
  market?: string;
  commodity?: string;
  variety?: string;
  grade?: string;
  limit?: number;
  offset?: number;
}

export interface MarketRecord {
  crop: string;
  variety: string;
  grade: string;
  min_price: string;
  max_price: string;
  price: string;
  unit: string;
  market: string;
  district: string;
  state: string;
  arrival_date: string;
}

export const MarketService = {
  async getMarketPrices(paramsOrState: string | MarketQueryParams = {}): Promise<MarketRecord[]> {
    const query: MarketQueryParams =
      typeof paramsOrState === 'string' ? { state: paramsOrState } : paramsOrState;

    try {
      const search = new URLSearchParams();
      if (query.state) search.set('state', query.state);
      if (query.district) search.set('district', query.district);
      if (query.market) search.set('market', query.market);
      if (query.commodity) search.set('commodity', query.commodity);
      if (query.variety) search.set('variety', query.variety);
      if (query.grade) search.set('grade', query.grade);
      if (query.limit) search.set('limit', String(query.limit));
      if (query.offset) search.set('offset', String(query.offset));

      const response = await fetch(`${BASE_URL}/market-prices?${search.toString()}`);
      if (!response.ok) {
        throw new Error(`Market API error (${response.status})`);
      }

      const data = await response.json();
      const records: MarketRecord[] = data.records || [];
      if (records.length > 0) {
        await StorageService.saveMarketPrices(
          records.map((r) => ({
            crop: r.crop,
            price: Number(r.price) || 0,
            unit: r.unit,
            market: r.market,
            date: r.arrival_date,
          }))
        );
      }
      return records;
    } catch (error) {
      console.error('Failed to fetch market prices', error);
      return [];
    }
  },
};
