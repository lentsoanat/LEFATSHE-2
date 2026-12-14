import { CURATED_TRIVIA_BANK, type TriviaQuestion } from './worldTrivia.ts';

export const DAILY_QUIZ_STORAGE_KEY = 'lefatshe:daily-quiz-streak:v1';

export interface DailyCountryFact {
  id: string;
  iso3: string;
  countryName: string;
  topic: string;
  fact: string;
  sourceLabel: string;
}

export interface DailyQuizProgress {
  currentStreak: number;
  bestStreak: number;
  totalAnswered: number;
  totalCorrect: number;
  lastAnsweredDate: string | null;
  lastChoiceIndex: number | null;
  lastWasCorrect: boolean | null;
}

export const INITIAL_DAILY_QUIZ_PROGRESS: DailyQuizProgress = {
  currentStreak: 0,
  bestStreak: 0,
  totalAnswered: 0,
  totalCorrect: 0,
  lastAnsweredDate: null,
  lastChoiceIndex: null,
  lastWasCorrect: null,
};

export const CURATED_DAILY_FACTS: readonly DailyCountryFact[] = [
  {
    id: 'fact-bwa-okavango',
    iso3: 'BWA',
    countryName: 'Botswana',
    topic: 'Geography',
    fact: 'The Okavango Delta in Botswana is one of the world’s largest inland river deltas—its floodwaters fan out into the Kalahari Desert instead of reaching an ocean.',
    sourceLabel: 'UNESCO World Heritage',
  },
  {
    id: 'fact-ken-geothermal',
    iso3: 'KEN',
    countryName: 'Kenya',
    topic: 'Energy',
    fact: 'Kenya generates over 80% of its electricity from renewable sources, led by Rift Valley geothermal plants such as Olkaria.',
    sourceLabel: 'IEA / EPRA',
  },
  {
    id: 'fact-zaf-capitals',
    iso3: 'ZAF',
    countryName: 'South Africa',
    topic: 'Civics',
    fact: 'South Africa divides its national capital functions across three cities: Pretoria (executive), Cape Town (legislative), and Bloemfontein (judicial).',
    sourceLabel: 'Government of South Africa',
  },
  {
    id: 'fact-eth-calendar',
    iso3: 'ETH',
    countryName: 'Ethiopia',
    topic: 'Culture',
    fact: 'Ethiopia uses a solar calendar with 13 months—twelve 30-day months plus Pagume, a 5- or 6-day thirteenth month—sitting roughly 7 to 8 years behind the Gregorian calendar.',
    sourceLabel: 'UNESCO / Cultural Records',
  },
  {
    id: 'fact-mar-noor',
    iso3: 'MAR',
    countryName: 'Morocco',
    topic: 'Energy',
    fact: 'Morocco’s Noor Ouarzazate complex on the edge of the Sahara is one of the largest concentrated solar power installations on Earth.',
    sourceLabel: 'World Bank / MASEN',
  },
  {
    id: 'fact-jpn-islands',
    iso3: 'JPN',
    countryName: 'Japan',
    topic: 'Geography',
    fact: 'A modern digital mapping survey by Japan’s Geospatial Information Authority counted 14,125 islands across the Japanese archipelago.',
    sourceLabel: 'GSI Japan',
  },
  {
    id: 'fact-bra-amazon',
    iso3: 'BRA',
    countryName: 'Brazil',
    topic: 'Nature',
    fact: 'The Amazon River basin discharges roughly one-fifth of all river freshwater entering Earth’s oceans.',
    sourceLabel: 'USGS / ANA Brazil',
  },
  {
    id: 'fact-isl-geothermal',
    iso3: 'ISL',
    countryName: 'Iceland',
    topic: 'Energy',
    fact: 'Nearly 100% of Iceland’s grid electricity comes from hydropower and geothermal energy, and geothermal water heats roughly 9 out of 10 homes.',
    sourceLabel: 'National Energy Authority of Iceland',
  },
  {
    id: 'fact-egy-suez',
    iso3: 'EGY',
    countryName: 'Egypt',
    topic: 'Trade',
    fact: 'Egypt’s 193-kilometer Suez Canal links the Mediterranean and Red Seas, trimming over 8,000 kilometers off Asia–Europe voyages around Africa.',
    sourceLabel: 'UNCTAD Maritime Review',
  },
  {
    id: 'fact-nam-namib',
    iso3: 'NAM',
    countryName: 'Namibia',
    topic: 'Nature',
    fact: 'Namibia’s Namib Desert is widely considered the oldest desert on Earth, shaped by arid conditions for more than 55 million years.',
    sourceLabel: 'UNESCO World Heritage',
  },
  {
    id: 'fact-ind-rail',
    iso3: 'IND',
    countryName: 'India',
    topic: 'Transport',
    fact: 'Indian Railways operates more than 68,000 route-kilometers of track, carrying over 20 million passengers on an average day.',
    sourceLabel: 'Ministry of Railways / World Bank',
  },
  {
    id: 'fact-nga-languages',
    iso3: 'NGA',
    countryName: 'Nigeria',
    topic: 'People',
    fact: 'Nigeria is home to more than 500 living languages alongside one of the youngest median populations in the world.',
    sourceLabel: 'UN DESA / Ethnologue',
  },
  {
    id: 'fact-chl-atacama',
    iso3: 'CHL',
    countryName: 'Chile',
    topic: 'Science',
    fact: 'Chile’s high, ultra-dry Atacama Desert hosts some of the clearest night skies on Earth, making it home to the ALMA radio telescope array.',
    sourceLabel: 'ESO / ALMA',
  },
  {
    id: 'fact-gha-lake-volta',
    iso3: 'GHA',
    countryName: 'Ghana',
    topic: 'Geography',
    fact: 'Ghana’s Lake Volta covers roughly 8,500 square kilometers, making it one of the largest human-made reservoirs by surface area on Earth.',
    sourceLabel: 'FAO Aquastat',
  },
  {
    id: 'fact-idn-archipelago',
    iso3: 'IDN',
    countryName: 'Indonesia',
    topic: 'Geography',
    fact: 'Stretching more than 5,000 kilometers along the equator, Indonesia spans over 17,000 islands and three time zones.',
    sourceLabel: 'BIG Indonesia',
  },
  {
    id: 'fact-nor-coast',
    iso3: 'NOR',
    countryName: 'Norway',
    topic: 'Geography',
    fact: 'Including fjords and islands, Norway’s deeply indented coastline extends for more than 100,000 kilometers.',
    sourceLabel: 'Kartverket Norway',
  },
  {
    id: 'fact-rwa-clean',
    iso3: 'RWA',
    countryName: 'Rwanda',
    topic: 'Civics',
    fact: 'Rwanda holds the highest share of women in a national parliament worldwide, consistently above 60% in the Chamber of Deputies.',
    sourceLabel: 'Inter-Parliamentary Union',
  },
  {
    id: 'fact-can-lakes',
    iso3: 'CAN',
    countryName: 'Canada',
    topic: 'Geography',
    fact: 'Canada contains more than half of all the natural lakes in the world, holding roughly 20% of Earth’s surface freshwater.',
    sourceLabel: 'Natural Resources Canada',
  },
  {
    id: 'fact-tza-serengeti',
    iso3: 'TZA',
    countryName: 'Tanzania',
    topic: 'Nature',
    fact: 'Tanzania’s Serengeti–Mara ecosystem supports the largest terrestrial mammal migration on Earth, with over 1.5 million wildebeest moving annually.',
    sourceLabel: 'UNESCO World Heritage',
  },
  {
    id: 'fact-sgp-port',
    iso3: 'SGP',
    countryName: 'Singapore',
    topic: 'Trade',
    fact: 'Singapore is the world’s busiest container transshipment hub, connecting more than 600 ports across over 120 countries.',
    sourceLabel: 'UNCTAD / MPA Singapore',
  },
  {
    id: 'fact-nzl-south',
    iso3: 'NZL',
    countryName: 'New Zealand',
    topic: 'Geography',
    fact: 'Wellington, New Zealand is the southernmost capital of a sovereign state on Earth at 41.3° South latitude.',
    sourceLabel: 'LINZ New Zealand',
  },
  {
    id: 'fact-sen-dakar',
    iso3: 'SEN',
    countryName: 'Senegal',
    topic: 'Geography',
    fact: 'Senegal’s Cap-Vert peninsula marks the westernmost point of mainland Africa, looking directly across the Atlantic toward South America.',
    sourceLabel: 'UN Cartographic Section',
  },
  {
    id: 'fact-per-titicaca',
    iso3: 'PER',
    countryName: 'Peru',
    topic: 'Geography',
    fact: 'Shared by Peru and Bolivia at 3,812 meters above sea level, Lake Titicaca is the highest navigable lake in the world.',
    sourceLabel: 'UNESCO',
  },
  {
    id: 'fact-mus-ocean',
    iso3: 'MUS',
    countryName: 'Mauritius',
    topic: 'Ocean',
    fact: 'Although Mauritius’s land area is just 2,040 km², its Exclusive Economic Zone spans more than 2.3 million km² of the Indian Ocean.',
    sourceLabel: 'UN Oceans / World Bank',
  },
];

export function todayUtcDateKey(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function previousUtcDateKey(dateKey: string): string {
  const parsed = Date.parse(`${dateKey}T00:00:00Z`);
  if (!Number.isFinite(parsed)) return '';
  return todayUtcDateKey(new Date(parsed - 24 * 60 * 60 * 1000));
}

function fnv1aHash(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function getDailyQuizAndFact(dateKey: string = todayUtcDateKey()): {
  dateKey: string;
  question: TriviaQuestion;
  fact: DailyCountryFact;
} {
  const qIndex = fnv1aHash(`quiz:${dateKey}`) % CURATED_TRIVIA_BANK.length;
  const fIndex = fnv1aHash(`fact:${dateKey}:v2`) % CURATED_DAILY_FACTS.length;
  return {
    dateKey,
    question: CURATED_TRIVIA_BANK[qIndex] ?? CURATED_TRIVIA_BANK[0],
    fact: CURATED_DAILY_FACTS[fIndex] ?? CURATED_DAILY_FACTS[0],
  };
}

export function loadDailyQuizProgress(): DailyQuizProgress {
  if (typeof window === 'undefined') return { ...INITIAL_DAILY_QUIZ_PROGRESS };
  try {
    const raw = window.localStorage.getItem(DAILY_QUIZ_STORAGE_KEY);
    if (!raw) return { ...INITIAL_DAILY_QUIZ_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<DailyQuizProgress>;
    return {
      currentStreak:
        typeof parsed.currentStreak === 'number' && parsed.currentStreak >= 0
          ? Math.floor(parsed.currentStreak)
          : 0,
      bestStreak:
        typeof parsed.bestStreak === 'number' && parsed.bestStreak >= 0
          ? Math.floor(parsed.bestStreak)
          : 0,
      totalAnswered:
        typeof parsed.totalAnswered === 'number' && parsed.totalAnswered >= 0
          ? Math.floor(parsed.totalAnswered)
          : 0,
      totalCorrect:
        typeof parsed.totalCorrect === 'number' && parsed.totalCorrect >= 0
          ? Math.floor(parsed.totalCorrect)
          : 0,
      lastAnsweredDate: typeof parsed.lastAnsweredDate === 'string' ? parsed.lastAnsweredDate : null,
      lastChoiceIndex: typeof parsed.lastChoiceIndex === 'number' ? parsed.lastChoiceIndex : null,
      lastWasCorrect: typeof parsed.lastWasCorrect === 'boolean' ? parsed.lastWasCorrect : null,
    };
  } catch {
    return { ...INITIAL_DAILY_QUIZ_PROGRESS };
  }
}

export function saveDailyQuizProgress(progress: DailyQuizProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DAILY_QUIZ_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordDailyQuizAnswer(
  progress: DailyQuizProgress,
  dateKey: string,
  choiceIndex: number,
  correctIndex: number
): DailyQuizProgress {
  // Already answered today — keep state idempotent
  if (progress.lastAnsweredDate === dateKey) {
    return progress;
  }

  const isCorrect = choiceIndex === correctIndex;
  const yesterday = previousUtcDateKey(dateKey);
  const consecutive = progress.lastAnsweredDate === yesterday;
  const nextStreak = isCorrect ? (consecutive ? progress.currentStreak + 1 : 1) : 0;

  return {
    currentStreak: nextStreak,
    bestStreak: Math.max(progress.bestStreak, nextStreak),
    totalAnswered: progress.totalAnswered + 1,
    totalCorrect: progress.totalCorrect + (isCorrect ? 1 : 0),
    lastAnsweredDate: dateKey,
    lastChoiceIndex: choiceIndex,
    lastWasCorrect: isCorrect,
  };
}
