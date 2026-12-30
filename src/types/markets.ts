export interface MarketTickerItem {
  symbol: string;
  name: string;
  nameHi: string;
  value: number;
  change: number;
  changePercent: number;
  isPositive: boolean;
  category: 'indices' | 'commodities' | 'forex' | 'crypto' | 'stocks';
  unit?: string;
  high24h?: number;
  low24h?: number;
}

export interface FinancialMarketSummary {
  lastUpdated: string;
  marketStatus: 'open' | 'closed';
  indices: MarketTickerItem[];
  commodities: MarketTickerItem[];
  forex: MarketTickerItem[];
  crypto: MarketTickerItem[];
}
