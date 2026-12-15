import { FRANCHISES, POKEMON_POOL, POTS, ROLES, TYPE_COLORS, getArtworkUrl } from './pokemon.js';
import { ANIME_DATA, BEN10_DATA, BILLIONAIRES_DATA, CARTOON_DATA, DC_DATA, IPL_DATA, MARVEL_DATA, PANINDIA_DATA, TFI_DATA } from './extraCategories.js';
import { CATEGORY_IMAGES } from './categoryImages.js';

export const BADGE_COLORS = {
  ...TYPE_COLORS,
  // Marvel / DC / Ben 10 traits
  Tech:       { bg: '#2563EB', text: '#FFFFFF' },
  Energy:     { bg: '#F59E0B', text: '#1C1917' },
  Cosmic:     { bg: '#6366F1', text: '#FFFFFF' },
  Hero:       { bg: '#DC2626', text: '#FFFFFF' },
  Melee:      { bg: '#EA580C', text: '#FFFFFF' },
  Gamma:      { bg: '#16A34A', text: '#FFFFFF' },
  Stealth:    { bg: '#334155', text: '#FFFFFF' },
  Agility:    { bg: '#0EA5E9', text: '#FFFFFF' },
  Vibranium:  { bg: '#7C3AED', text: '#FFFFFF' },
  Weapon:     { bg: '#B45309', text: '#FFFFFF' },
  Magic:      { bg: '#DB2777', text: '#FFFFFF' },
  Mutant:     { bg: '#CA8A04', text: '#FFFFFF' },
  Villain:    { bg: '#991B1B', text: '#FFFFFF' },
  Asgard:     { bg: '#D97706', text: '#FFFFFF' },
  Kryptonian: { bg: '#1D4ED8', text: '#FFFFFF' },
  Gadget:     { bg: '#475569', text: '#FFFFFF' },
  Warrior:    { bg: '#B91C1C', text: '#FFFFFF' },
  Speed:      { bg: '#EAB308', text: '#1C1917' },
  Alien:      { bg: '#16A34A', text: '#FFFFFF' },
  Elemental:  { bg: '#EA580C', text: '#FFFFFF' },
  Crystal:    { bg: '#06B6D4', text: '#083344' },
  Armor:      { bg: '#64748B', text: '#FFFFFF' },
  Genius:     { bg: '#4F46E5', text: '#FFFFFF' },
  Regen:      { bg: '#15803D', text: '#FFFFFF' },
  Sound:      { bg: '#0284C7', text: '#FFFFFF' },
  Time:       { bg: '#0F172A', text: '#FFFFFF' },
  Anur:       { bg: '#6D28D9', text: '#FFFFFF' },
  Brawler:    { bg: '#C2410C', text: '#FFFFFF' },
  // Telugu TFI & Pan India Movies traits
  'Pan-India': { bg: '#DC2626', text: '#FFFFFF' },
  Mass:       { bg: '#EA580C', text: '#FFFFFF' },
  Stylish:    { bg: '#7C3AED', text: '#FFFFFF' },
  Acting:     { bg: '#0F766E', text: '#FFFFFF' },
  Mega:       { bg: '#E11D48', text: '#FFFFFF' },
  Class:      { bg: '#0284C7', text: '#FFFFFF' },
  Cult:       { bg: '#475569', text: '#FFFFFF' },
  Dance:      { bg: '#DB2777', text: '#FFFFFF' },
  Roar:       { bg: '#D97706', text: '#FFFFFF' },
  Charm:      { bg: '#EC4899', text: '#FFFFFF' },
  Director:   { bg: '#4F46E5', text: '#FFFFFF' },
  Story:      { bg: '#059669', text: '#FFFFFF' },
  Music:      { bg: '#9333EA', text: '#FFFFFF' },
  BGM:        { bg: '#1D4ED8', text: '#FFFFFF' },
  Mythic:     { bg: '#B45309', text: '#FFFFFF' },
  Youth:      { bg: '#10B981', text: '#FFFFFF' },
  Comedy:     { bg: '#F59E0B', text: '#1C1917' },
  Icon:       { bg: '#0F172A', text: '#FFFFFF' },
  Telugu:     { bg: '#DC2626', text: '#FFFFFF' },
  Hindi:      { bg: '#2563EB', text: '#FFFFFF' },
  Tamil:      { bg: '#7C3AED', text: '#FFFFFF' },
  Kannada:    { bg: '#D97706', text: '#FFFFFF' },
  Action:     { bg: '#EA580C', text: '#FFFFFF' },
  'Sci-Fi':   { bg: '#0891B2', text: '#FFFFFF' },
  Drama:      { bg: '#0F766E', text: '#FFFFFF' },
  Thriller:   { bg: '#334155', text: '#FFFFFF' },
};

export const POKEMON_DATA = {
  id: 'pokemon',
  name: 'Pokémon',
  icon: '⚡',
  tagline: '114 Pokémon across 8 Regions',
  capLabel: 'Leg.',
  statLabels: ['HP', 'ATK', 'DEF', 'SPA', 'SPD', 'SPE'],
  metaLabels: ['Ability', 'Signature Move'],
  roles: ROLES,
  franchises: FRANCHISES,
  pots: POTS,
  pool: POKEMON_POOL,
};

export const POKEMON_DUEL_DATA = {
  ...POKEMON_DATA,
  id: 'pokemon_battle',
  name: 'Pokémon 1v1 Battle',
  icon: '⚔️',
  tagline: '2 Players Only · 3 Pokémon + Attack Duel',
  maxPlayersStrict: 2,
};

export const MARVEL_DUEL_DATA = {
  ...MARVEL_DATA,
  id: 'marvel_battle',
  name: 'Marvel 1v1 Battle',
  icon: '🛡️',
  tagline: '2 Players Only · 3 Heroes + Attack Duel',
  maxPlayersStrict: 2,
};

export const MARVEL_QUIZ_DATA = {
  ...MARVEL_DATA,
  id: 'marvel_quiz',
  name: 'Marvel Quiz',
  icon: '🧠',
  tagline: '112 Random MCU Qs · Fastest Right Click Wins +1',
  isQuiz: true,
};

export const CATEGORIES = [
  POKEMON_DATA,
  POKEMON_DUEL_DATA,
  MARVEL_DATA,
  MARVEL_DUEL_DATA,
  MARVEL_QUIZ_DATA,
  DC_DATA,
  BEN10_DATA,
  TFI_DATA,
  PANINDIA_DATA,
  CARTOON_DATA,
  ANIME_DATA,
  BILLIONAIRES_DATA,
  IPL_DATA,
];

export function isDuelCategory(categoryId = 'pokemon') {
  return categoryId === 'pokemon_battle' || categoryId === 'marvel_battle';
}

export function isQuizCategory(categoryId = 'pokemon') {
  return categoryId === 'marvel_quiz';
}

export function getCategoryConfig(categoryId = 'pokemon') {
  return CATEGORIES.find((c) => c.id === categoryId) || POKEMON_DATA;
}

function getInitials(name) {
  const words = String(name || '')
    .replace(/[:()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function getItemFallbackSvg(item, categoryId = 'pokemon') {
  const primaryType = item.types?.[0] || 'Hero';
  const secondaryType = item.types?.[1] || primaryType;
  const c1 = (BADGE_COLORS[primaryType] || { bg: '#2563EB' }).bg;
  const c2 = (BADGE_COLORS[secondaryType] || { bg: '#0F172A' }).bg;
  const initials = getInitials(item.name);
  const cat = getCategoryConfig(categoryId);
  const label = item.isLegendary ? `★ ${cat.capLabel.toUpperCase()}` : (item.role || '').toUpperCase();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <circle cx="90" cy="90" r="78" fill="url(#g)" opacity="0.14"/>
    <circle cx="90" cy="90" r="68" fill="#FFFFFF" stroke="url(#g)" stroke-width="5"/>
    <circle cx="90" cy="90" r="56" fill="url(#g)"/>
    <text x="90" y="96" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="36" fill="#FFFFFF" letter-spacing="-1">${initials}</text>
    <rect x="38" y="132" width="104" height="22" rx="11" fill="#0F172A"/>
    <text x="90" y="147" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="700" font-size="10" fill="#F8FAFC" letter-spacing="0.8">${label}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function getItemDirectArtwork(item, categoryId = 'pokemon', shiny = false) {
  if (categoryId === 'pokemon' || categoryId === 'pokemon_battle') {
    return getArtworkUrl(item.dex, shiny);
  }
  return CATEGORY_IMAGES[item.dex] || getItemFallbackSvg(item, categoryId);
}

export function getItemArtwork(item, categoryId = 'pokemon', shiny = false) {
  const direct = getItemDirectArtwork(item, categoryId, shiny);
  if (direct.startsWith('https://') && typeof window !== 'undefined' && window.location?.protocol?.startsWith('http')) {
    return `/api/img?url=${encodeURIComponent(direct)}`;
  }
  return direct;
}

export function getUnknownProfileSvg(label = 'Unknown Challenger') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <rect width="120" height="120" rx="16" fill="#18181F"/>
    <circle cx="60" cy="44" r="21" fill="#3F3F46" stroke="#A1A1AA" stroke-width="2.5"/>
    <path d="M22 104 C22 79 40 68 60 68 C80 68 98 79 98 104" fill="#3F3F46" stroke="#A1A1AA" stroke-width="2.5"/>
    <text x="60" y="51" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="22" fill="#F4F4F5">?</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function getPowerfulPoolItems(categoryId = 'pokemon') {
  const cat = getCategoryConfig(categoryId);
  const sorted = [...cat.pool].sort((a, b) => (b.ovr || 0) - (a.ovr || 0));
  const elite = sorted.filter((p) => p.ovr >= 92 || p.isLegendary).slice(0, 24);
  return elite.length >= 8 ? elite : sorted.slice(0, Math.min(20, sorted.length));
}

export function pickRandomPowerfulEmblem(categoryId = 'pokemon', excludeDexSet = null) {
  const cat = getCategoryConfig(categoryId);
  const candidates = getPowerfulPoolItems(categoryId);
  const availElite = excludeDexSet
    ? candidates.filter((p) => !excludeDexSet.has(p.dex))
    : candidates;
  if (availElite.length > 0) {
    const pick = availElite[Math.floor(Math.random() * availElite.length)];
    return pick ? pick.dex : null;
  }
  const availAny = excludeDexSet
    ? (cat.pool || []).filter((p) => !excludeDexSet.has(p.dex))
    : (cat.pool || []);
  if (availAny.length > 0) {
    const pick = availAny[Math.floor(Math.random() * availAny.length)];
    return pick ? pick.dex : null;
  }
  return null;
}

export function deriveFranchiseShort(name, fallbackShort = 'FRM') {
  const words = String(name || '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return fallbackShort;
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  if (words.length === 2) return (words[0].slice(0, 2) + words[1][0]).toUpperCase();
  return (words[0][0] + words[1][0] + words[2][0]).toUpperCase();
}
