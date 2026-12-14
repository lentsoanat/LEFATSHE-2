/**
 * Top goods-export partners, cached locally so the atlas stays keyless.
 * Shares are rounded from public UN Comtrade country profiles (no API key).
 */
export interface TradePartnerShare {
  iso3: string;
  sharePct: number;
}

const TRADE_PARTNERS: Record<string, TradePartnerShare[]> = {
  USA: [
    { iso3: 'CAN', sharePct: 17 },
    { iso3: 'MEX', sharePct: 16 },
    { iso3: 'CHN', sharePct: 7 },
  ],
  CHN: [
    { iso3: 'USA', sharePct: 15 },
    { iso3: 'HKG', sharePct: 8 },
    { iso3: 'JPN', sharePct: 5 },
  ],
  DEU: [
    { iso3: 'USA', sharePct: 10 },
    { iso3: 'FRA', sharePct: 8 },
    { iso3: 'NLD', sharePct: 7 },
  ],
  JPN: [
    { iso3: 'CHN', sharePct: 22 },
    { iso3: 'USA', sharePct: 20 },
    { iso3: 'KOR', sharePct: 7 },
  ],
  IND: [
    { iso3: 'USA', sharePct: 18 },
    { iso3: 'ARE', sharePct: 8 },
    { iso3: 'NLD', sharePct: 5 },
  ],
  BRA: [
    { iso3: 'CHN', sharePct: 30 },
    { iso3: 'USA', sharePct: 11 },
    { iso3: 'ARG', sharePct: 5 },
  ],
  ZAF: [
    { iso3: 'CHN', sharePct: 12 },
    { iso3: 'USA', sharePct: 9 },
    { iso3: 'DEU', sharePct: 7 },
    { iso3: 'MOZ', sharePct: 5 },
    { iso3: 'BWA', sharePct: 4 },
    { iso3: 'NAM', sharePct: 4 },
  ],
  NGA: [
    { iso3: 'IND', sharePct: 16 },
    { iso3: 'ESP', sharePct: 12 },
    { iso3: 'CHN', sharePct: 8 },
    { iso3: 'ZAF', sharePct: 5 },
    { iso3: 'CIV', sharePct: 3 },
  ],
  KEN: [
    { iso3: 'UGA', sharePct: 12 },
    { iso3: 'USA', sharePct: 8 },
    { iso3: 'NLD', sharePct: 7 },
    { iso3: 'TZA', sharePct: 6 },
    { iso3: 'RWA', sharePct: 4 },
  ],
  EGY: [
    { iso3: 'TUR', sharePct: 9 },
    { iso3: 'ITA', sharePct: 7 },
    { iso3: 'USA', sharePct: 6 },
    { iso3: 'MAR', sharePct: 3 },
    { iso3: 'KEN', sharePct: 2 },
  ],
  COD: [
    { iso3: 'CHN', sharePct: 41 },
    { iso3: 'ZAF', sharePct: 11 },
    { iso3: 'ARE', sharePct: 7 },
    { iso3: 'ZMB', sharePct: 5 },
    { iso3: 'TZA', sharePct: 3 },
  ],
  BWA: [
    { iso3: 'ARE', sharePct: 22 },
    { iso3: 'BEL', sharePct: 18 },
    { iso3: 'ZAF', sharePct: 14 },
    { iso3: 'NAM', sharePct: 6 },
  ],
  NAM: [
    { iso3: 'ZAF', sharePct: 24 },
    { iso3: 'CHN', sharePct: 16 },
    { iso3: 'BWA', sharePct: 9 },
    { iso3: 'ZMB', sharePct: 4 },
  ],
  ZMB: [
    { iso3: 'CHE', sharePct: 35 },
    { iso3: 'CHN', sharePct: 21 },
    { iso3: 'COD', sharePct: 11 },
    { iso3: 'ZAF', sharePct: 6 },
  ],
  UGA: [
    { iso3: 'KEN', sharePct: 17 },
    { iso3: 'ARE', sharePct: 15 },
    { iso3: 'COD', sharePct: 8 },
    { iso3: 'RWA', sharePct: 6 },
  ],
  TZA: [
    { iso3: 'IND', sharePct: 14 },
    { iso3: 'ARE', sharePct: 12 },
    { iso3: 'KEN', sharePct: 7 },
    { iso3: 'ZAF', sharePct: 6 },
    { iso3: 'COD', sharePct: 5 },
  ],
  GHA: [
    { iso3: 'CHE', sharePct: 21 },
    { iso3: 'CHN', sharePct: 14 },
    { iso3: 'ZAF', sharePct: 7 },
    { iso3: 'BFA', sharePct: 4 },
    { iso3: 'CIV', sharePct: 3 },
  ],
  CIV: [
    { iso3: 'NLD', sharePct: 13 },
    { iso3: 'USA', sharePct: 9 },
    { iso3: 'MLI', sharePct: 8 },
    { iso3: 'BFA', sharePct: 6 },
    { iso3: 'GHA', sharePct: 4 },
  ],
  MAR: [
    { iso3: 'ESP', sharePct: 22 },
    { iso3: 'FRA', sharePct: 20 },
    { iso3: 'SEN', sharePct: 2 },
    { iso3: 'CIV', sharePct: 2 },
  ],
  SEN: [
    { iso3: 'MLI', sharePct: 21 },
    { iso3: 'CHE', sharePct: 14 },
    { iso3: 'CIV', sharePct: 5 },
    { iso3: 'GMB', sharePct: 4 },
  ],
  ETH: [
    { iso3: 'CHE', sharePct: 12 },
    { iso3: 'USA', sharePct: 10 },
    { iso3: 'SOM', sharePct: 8 },
    { iso3: 'KEN', sharePct: 4 },
    { iso3: 'DJI', sharePct: 4 },
  ],
  GBR: [
    { iso3: 'USA', sharePct: 13 },
    { iso3: 'DEU', sharePct: 9 },
    { iso3: 'NLD', sharePct: 8 },
  ],
  FRA: [
    { iso3: 'DEU', sharePct: 14 },
    { iso3: 'ITA', sharePct: 8 },
    { iso3: 'USA', sharePct: 8 },
  ],
  CAN: [
    { iso3: 'USA', sharePct: 77 },
    { iso3: 'CHN', sharePct: 4 },
    { iso3: 'GBR', sharePct: 3 },
  ],
  MEX: [
    { iso3: 'USA', sharePct: 80 },
    { iso3: 'CAN', sharePct: 3 },
    { iso3: 'CHN', sharePct: 2 },
  ],
  AUS: [
    { iso3: 'CHN', sharePct: 33 },
    { iso3: 'JPN', sharePct: 12 },
    { iso3: 'KOR', sharePct: 7 },
  ],
};

export function tradePartnersFor(iso3: string): TradePartnerShare[] {
  return TRADE_PARTNERS[iso3.toUpperCase()] ?? [];
}

export function getAllTradePartners(): Readonly<Record<string, readonly TradePartnerShare[]>> {
  return TRADE_PARTNERS;
}
