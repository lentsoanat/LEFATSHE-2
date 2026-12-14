import { getAllTradePartners, type TradePartnerShare } from '../data/tradePartners.ts';

export type AfricanBlocId = 'all' | 'SADC' | 'EAC' | 'ECOWAS' | 'NORTH_CENTRAL';

export interface AfricanCurrencyMeta {
  code: string;
  name: string;
  symbol: string;
  iso3: string;
  countryLabel: string;
  bloc: Exclude<AfricanBlocId, 'all'>;
  fallbackPerUsd: number;
  note?: string;
}

export interface AfricanFxRow extends AfricanCurrencyMeta {
  perUsd: number;
  perZar: number;
  zarPerUnit: number;
  isLive: boolean;
}

export interface IntraAfricaTradeLink {
  fromIso3: string;
  toIso3: string;
  sharePct: number;
  bloc: Exclude<AfricanBlocId, 'all'>;
}

export const AFRICAN_ISO3_SET = new Set<string>([
  'DZA', 'AGO', 'BEN', 'BWA', 'BFA', 'BDI', 'CPV', 'CMR', 'CAF', 'TCD', 'COM',
  'COG', 'COD', 'CIV', 'DJI', 'EGY', 'GNQ', 'ERI', 'SWZ', 'ETH', 'GAB', 'GMB',
  'GHA', 'GIN', 'GNB', 'KEN', 'LSO', 'LBR', 'LBY', 'MDG', 'MWI', 'MLI', 'MRT',
  'MUS', 'MAR', 'MOZ', 'NAM', 'NER', 'NGA', 'RWA', 'STP', 'SEN', 'SYC', 'SLE',
  'SOM', 'ZAF', 'SSD', 'SDN', 'TZA', 'TGO', 'TUN', 'UGA', 'ZMB', 'ZWE',
]);

const BLOC_BY_ISO3: Record<string, Exclude<AfricanBlocId, 'all'>> = {
  ZAF: 'SADC',
  BWA: 'SADC',
  NAM: 'SADC',
  LSO: 'SADC',
  SWZ: 'SADC',
  MOZ: 'SADC',
  ZMB: 'SADC',
  ZWE: 'SADC',
  AGO: 'SADC',
  MWI: 'SADC',
  MUS: 'SADC',
  COD: 'SADC',
  KEN: 'EAC',
  UGA: 'EAC',
  TZA: 'EAC',
  RWA: 'EAC',
  BDI: 'EAC',
  ETH: 'EAC',
  SOM: 'EAC',
  DJI: 'EAC',
  NGA: 'ECOWAS',
  GHA: 'ECOWAS',
  CIV: 'ECOWAS',
  SEN: 'ECOWAS',
  MLI: 'ECOWAS',
  BFA: 'ECOWAS',
  GMB: 'ECOWAS',
  EGY: 'NORTH_CENTRAL',
  MAR: 'NORTH_CENTRAL',
  DZA: 'NORTH_CENTRAL',
  TUN: 'NORTH_CENTRAL',
  CMR: 'NORTH_CENTRAL',
};

export const AFRICAN_CURRENCY_CATALOG: readonly AfricanCurrencyMeta[] = [
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', iso3: 'ZAF', countryLabel: 'South Africa', bloc: 'SADC', fallbackPerUsd: 18.4, note: 'CMA anchor' },
  { code: 'BWP', name: 'Botswana Pula', symbol: 'P', iso3: 'BWA', countryLabel: 'Botswana', bloc: 'SADC', fallbackPerUsd: 13.7, note: 'Basket peg (ZAR/SDR)' },
  { code: 'NAD', name: 'Namibian Dollar', symbol: 'N$', iso3: 'NAM', countryLabel: 'Namibia', bloc: 'SADC', fallbackPerUsd: 18.4, note: '1:1 with ZAR' },
  { code: 'LSL', name: 'Lesotho Loti', symbol: 'L', iso3: 'LSO', countryLabel: 'Lesotho', bloc: 'SADC', fallbackPerUsd: 18.4, note: '1:1 with ZAR' },
  { code: 'ZMW', name: 'Zambian Kwacha', symbol: 'ZK', iso3: 'ZMB', countryLabel: 'Zambia', bloc: 'SADC', fallbackPerUsd: 26.8 },
  { code: 'MUR', name: 'Mauritian Rupee', symbol: 'Rs', iso3: 'MUS', countryLabel: 'Mauritius', bloc: 'SADC', fallbackPerUsd: 46.2 },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', iso3: 'NGA', countryLabel: 'Nigeria', bloc: 'ECOWAS', fallbackPerUsd: 1580 },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: '₵', iso3: 'GHA', countryLabel: 'Ghana', bloc: 'ECOWAS', fallbackPerUsd: 15.2 },
  { code: 'XOF', name: 'West African CFA Franc', symbol: 'CFA', iso3: 'SEN', countryLabel: 'WAEMU (8 states)', bloc: 'ECOWAS', fallbackPerUsd: 605, note: 'EUR-pegged' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', iso3: 'KEN', countryLabel: 'Kenya', bloc: 'EAC', fallbackPerUsd: 129.5 },
  { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TSh', iso3: 'TZA', countryLabel: 'Tanzania', bloc: 'EAC', fallbackPerUsd: 2680 },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'USh', iso3: 'UGA', countryLabel: 'Uganda', bloc: 'EAC', fallbackPerUsd: 3720 },
  { code: 'RWF', name: 'Rwandan Franc', symbol: 'FRw', iso3: 'RWA', countryLabel: 'Rwanda', bloc: 'EAC', fallbackPerUsd: 1340 },
  { code: 'ETB', name: 'Ethiopian Birr', symbol: 'Br', iso3: 'ETH', countryLabel: 'Ethiopia', bloc: 'EAC', fallbackPerUsd: 124 },
  { code: 'EGP', name: 'Egyptian Pound', symbol: 'E£', iso3: 'EGY', countryLabel: 'Egypt', bloc: 'NORTH_CENTRAL', fallbackPerUsd: 49.2 },
  { code: 'MAD', name: 'Moroccan Dirham', symbol: 'DH', iso3: 'MAR', countryLabel: 'Morocco', bloc: 'NORTH_CENTRAL', fallbackPerUsd: 9.95 },
  { code: 'DZD', name: 'Algerian Dinar', symbol: 'DA', iso3: 'DZA', countryLabel: 'Algeria', bloc: 'NORTH_CENTRAL', fallbackPerUsd: 134.5 },
  { code: 'XAF', name: 'Central African CFA Franc', symbol: 'FCFA', iso3: 'CMR', countryLabel: 'CEMAC (6 states)', bloc: 'NORTH_CENTRAL', fallbackPerUsd: 605, note: 'EUR-pegged' },
];

export const AFCFTA_OVERVIEW = {
  title: 'African Continental Free Trade Area (AfCFTA)',
  secretariatCity: 'Accra, Ghana',
  enteredIntoForce: 'May 30, 2019 (trading launched January 1, 2021)',
  headlineStats: [
    { label: 'Signatories', value: '54 / 55', detail: 'AU member states signed' },
    { label: 'Ratifications', value: '47+', detail: 'Instruments deposited with AU' },
    { label: 'Single Market', value: '1.4B+', detail: 'People across Africa' },
    { label: 'Intra-Africa Share', value: '~15%', detail: 'Formal goods trade (headroom vs 60% EU)' },
  ],
  pillars: [
    {
      name: 'Guided Trade Initiative (GTI)',
      summary:
        'Connects customs authorities and businesses across participating countries to ship commercially under AfCFTA tariff preferences (ceramics, tea, batteries, processed foods, textiles).',
    },
    {
      name: 'PAPSS (Pan-African Payment & Settlement System)',
      summary:
        'Enables instant cross-border payments in local African currencies through Afreximbank and participating central banks, lowering USD/EUR correspondent settlement costs.',
    },
    {
      name: 'Tariff Liberalization & Rules of Origin',
      summary:
        'Phases out tariffs on 90% of goods lines over 5–10 years (7% sensitive, 3% excluded), with ~92% of Rules of Origin already agreed.',
    },
    {
      name: 'Digital Trade & Non-Tariff Barriers',
      summary:
        'Protocol on Digital Trade plus an open online Non-Tariff Barrier (NTB) reporting mechanism at tradebarriers.africa to resolve border delays.',
    },
  ],
  corridors: [
    { name: 'North–South Corridor', route: 'Durban → Gaborone → Lusaka → Lubumbashi', focus: 'Minerals, industrial inputs & retail' },
    { name: 'Northern Corridor', route: 'Mombasa → Nairobi → Kampala → Kigali → Goma', focus: 'East & Great Lakes container freight' },
    { name: 'Abidjan–Lagos Corridor', route: 'Abidjan → Accra → Lomé → Cotonou → Lagos', focus: 'West African coastal manufacturing & agro-trade' },
    { name: 'Trans-Maghreb & Atlantic', route: 'Tangier Med → Casablanca → Dakar', focus: 'Automotive, fertilizer & port transshipment' },
  ],
  sources: [
    { label: 'AfCFTA Secretariat (AU)', url: 'https://au-afcfta.org/' },
    { label: 'PAPSS Local Currency Settlement', url: 'https://papss.com/' },
    { label: 'UN Comtrade Open Data', url: 'https://comtradeplus.un.org/' },
  ],
} as const;

export function buildIntraAfricaTradeLinks(
  tradeMap: Readonly<Record<string, readonly TradePartnerShare[]>> = getAllTradePartners()
): IntraAfricaTradeLink[] {
  const links: IntraAfricaTradeLink[] = [];
  for (const [exporter, partners] of Object.entries(tradeMap)) {
    const fromIso3 = exporter.toUpperCase();
    if (!AFRICAN_ISO3_SET.has(fromIso3)) continue;
    for (const p of partners) {
      const toIso3 = p.iso3.toUpperCase();
      if (!AFRICAN_ISO3_SET.has(toIso3)) continue;
      links.push({
        fromIso3,
        toIso3,
        sharePct: p.sharePct,
        bloc: BLOC_BY_ISO3[fromIso3] ?? 'SADC',
      });
    }
  }
  links.sort((a, b) => b.sharePct - a.sharePct);
  return links;
}

/**
 * Computes African currency rates against both USD (1 USD = X currency)
 * and ZAR (1 ZAR = Y currency, plus 1 unit = Z ZAR).
 */
export function computeAfricanFxTable(
  ratesPerUsd: Record<string, number>
): AfricanFxRow[] {
  const liveZarPerUsd =
    Number.isFinite(ratesPerUsd.ZAR) && ratesPerUsd.ZAR > 0 ? ratesPerUsd.ZAR : 18.4;

  return AFRICAN_CURRENCY_CATALOG.map((meta) => {
    const liveVal = ratesPerUsd[meta.code];
    const isLive = Number.isFinite(liveVal) && liveVal > 0;
    const perUsd = isLive ? liveVal : meta.fallbackPerUsd;
    const perZar = meta.code === 'ZAR' ? 1 : perUsd / liveZarPerUsd;
    const zarPerUnit = meta.code === 'ZAR' ? 1 : liveZarPerUsd / perUsd;
    return {
      ...meta,
      perUsd,
      perZar,
      zarPerUnit,
      isLive,
    };
  });
}

export function formatAfricaRate(val: number): string {
  if (!Number.isFinite(val)) return '—';
  if (val >= 1000) return val.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (val >= 100) return val.toFixed(1);
  if (val >= 10) return val.toFixed(2);
  if (val >= 1) return val.toFixed(3);
  return val.toFixed(4);
}
