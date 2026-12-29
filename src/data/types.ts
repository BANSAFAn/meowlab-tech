export type CategoryId = 'browser' | 'launcher' | 'audio' | 'creative' | 'social' | 'dev' | 'utility';

export type SafetyLevel = 'safe' | 'caution';

export type PlatformId = 'Windows' | 'macOS' | 'Linux' | 'Android' | 'iOS' | 'Web';

export interface LocalizedCopy {
  tagline: string;
  description: string;
  safetyNote: string;
  highlights: string[];
}

export interface TechApp {
  slug: string;
  name: string;
  category: CategoryId;
  developer: string;
  country: string;
  isOpenSource: boolean;
  license: string;
  safety: SafetyLevel;
  pricing: 'Free' | 'Freemium' | 'Paid';
  platforms: PlatformId[];
  website: string;
  downloadUrl: string;
  sourceUrl?: string;
  faviconDomain: string;
  accentColor: string;
  tags: string[];
  uk: LocalizedCopy;
  en: LocalizedCopy;
}

export const CATEGORIES: { id: CategoryId; uk: string; en: string; descUk: string; descEn: string }[] = [
  {
    id: 'browser',
    uk: 'Браузери',
    en: 'Browsers',
    descUk: 'Веббраузери для роботи, приватності та розробки',
    descEn: 'Web browsers for work, privacy, and development',
  },
  {
    id: 'launcher',
    uk: 'Ігрові лаунчери',
    en: 'Game Launchers',
    descUk: 'Лаунчери для ПК-ігор, Steam, GOG, Epic та емуляторів',
    descEn: 'Launchers for PC games, Steam, GOG, Epic, and libraries',
  },
  {
    id: 'audio',
    uk: 'Аудіо та звук',
    en: 'Audio & Sound',
    descUk: 'DAW, аудіоредактори, еквалайзери, мікшери та плеєри',
    descEn: 'DAWs, audio editors, equalizers, mixers, and music players',
  },
  {
    id: 'creative',
    uk: 'Медіа та софт',
    en: 'Creative & Media',
    descUk: 'Монтаж відео, аудіо, графіка, стрімінг і 3D',
    descEn: 'Video editing, audio, graphics, streaming, and 3D',
  },
  {
    id: 'social',
    uk: 'Соцмережі та месенджери',
    en: 'Social & Messengers',
    descUk: 'Спілкування, спільноти, голос і приватні чати',
    descEn: 'Messaging, communities, voice chat, and social platforms',
  },
  {
    id: 'dev',
    uk: 'Розробка',
    en: 'Dev Tools',
    descUk: 'Редактори коду, VCS та інструменти розробника',
    descEn: 'Code editors, version control, and developer tools',
  },
  {
    id: 'utility',
    uk: 'Утиліти та система',
    en: 'System Utilities',
    descUk: 'Деінсталятори, торренти, архіватори та пошук',
    descEn: 'Uninstallers, torrent clients, archivers, and system tools',
  },
];

export const COUNTRIES: Record<string, { uk: string; en: string; flag: string }> = {
  US: { uk: 'США', en: 'United States', flag: '🇺🇸' },
  NO: { uk: 'Норвегія', en: 'Norway', flag: '🇳🇴' },
  AU: { uk: 'Австралія', en: 'Australia', flag: '🇦🇺' },
  AE: { uk: 'ОАЕ', en: 'UAE', flag: '🇦🇪' },
  NL: { uk: 'Нідерланди', en: 'Netherlands', flag: '🇳🇱' },
  FR: { uk: 'Франція', en: 'France', flag: '🇫🇷' },
  DE: { uk: 'Німеччина', en: 'Germany', flag: '🇩🇪' },
  GB: { uk: 'Велика Британія', en: 'United Kingdom', flag: '🇬🇧' },
  PL: { uk: 'Польща', en: 'Poland', flag: '🇵🇱' },
  RU: { uk: 'Росія', en: 'Russia', flag: '🏳️' },
  TW: { uk: 'Тайвань', en: 'Taiwan', flag: '🇹🇼' },
  SE: { uk: 'Швеція', en: 'Sweden', flag: '🇸🇪' },
  CZ: { uk: 'Чехія', en: 'Czechia', flag: '🇨🇿' },
  IE: { uk: 'Ірландія', en: 'Ireland', flag: '🇮🇪' },
  IN: { uk: 'Індія', en: 'India', flag: '🇮🇳' },
  JP: { uk: 'Японія', en: 'Japan', flag: '🇯🇵' },
  CA: { uk: 'Канада', en: 'Canada', flag: '🇨🇦' },
  CH: { uk: 'Швейцарія', en: 'Switzerland', flag: '🇨🇭' },
  SK: { uk: 'Словаччина', en: 'Slovakia', flag: '🇸🇰' },
  BE: { uk: 'Бельгія', en: 'Belgium', flag: '🇧🇪' },
  UA: { uk: 'Україна', en: 'Ukraine', flag: '🇺🇦' },
  INT: { uk: 'Міжнародний', en: 'International', flag: '🌐' },
};
