export const TYPE_COLORS = {
  Normal:   { bg: '#9FA19F', glow: 'rgba(159, 161, 159, 0.45)', text: '#111827' },
  Fire:     { bg: '#FF6B35', glow: 'rgba(255, 107, 53, 0.52)',  text: '#FFFFFF' },
  Water:    { bg: '#38BDF8', glow: 'rgba(56, 189, 248, 0.50)',  text: '#082F49' },
  Electric: { bg: '#FACC15', glow: 'rgba(250, 204, 21, 0.50)',  text: '#1C1917' },
  Grass:    { bg: '#4ADE80', glow: 'rgba(74, 222, 128, 0.48)',  text: '#052E16' },
  Ice:      { bg: '#67E8F9', glow: 'rgba(103, 232, 249, 0.48)', text: '#083344' },
  Fighting: { bg: '#EA580C', glow: 'rgba(234, 88, 12, 0.50)',   text: '#FFFFFF' },
  Poison:   { bg: '#A855F7', glow: 'rgba(168, 85, 247, 0.50)',  text: '#FFFFFF' },
  Ground:   { bg: '#D97706', glow: 'rgba(217, 119, 6, 0.48)',   text: '#FFFFFF' },
  Flying:   { bg: '#818CF8', glow: 'rgba(129, 140, 248, 0.50)', text: '#FFFFFF' },
  Psychic:  { bg: '#F43F5E', glow: 'rgba(244, 63, 94, 0.52)',   text: '#FFFFFF' },
  Bug:      { bg: '#84CC16', glow: 'rgba(132, 204, 22, 0.48)',  text: '#1A2E05' },
  Rock:     { bg: '#B49A67', glow: 'rgba(180, 154, 103, 0.48)', text: '#1C1917' },
  Ghost:    { bg: '#7C3AED', glow: 'rgba(124, 58, 237, 0.55)',  text: '#FFFFFF' },
  Dragon:   { bg: '#6366F1', glow: 'rgba(99, 102, 241, 0.55)',  text: '#FFFFFF' },
  Dark:     { bg: '#52525B', glow: 'rgba(113, 113, 122, 0.50)', text: '#FFFFFF' },
  Steel:    { bg: '#94A3B8', glow: 'rgba(148, 163, 184, 0.48)', text: '#0F172A' },
  Fairy:    { bg: '#F472B6', glow: 'rgba(244, 114, 182, 0.52)', text: '#FFFFFF' },
};

// Offensive effectiveness multipliers (attackType -> { defenseType: multiplier })
export const TYPE_CHART = {
  Normal:   { Rock: 0.5, Ghost: 0, Steel: 0.5 },
  Fire:     { Fire: 0.5, Water: 0.5, Grass: 2, Ice: 2, Bug: 2, Rock: 0.5, Dragon: 0.5, Steel: 2 },
  Water:    { Fire: 2, Water: 0.5, Grass: 0.5, Ground: 2, Rock: 2, Dragon: 0.5 },
  Electric: { Water: 2, Electric: 0.5, Grass: 0.5, Ground: 0, Flying: 2, Dragon: 0.5 },
  Grass:    { Fire: 0.5, Water: 2, Grass: 0.5, Poison: 0.5, Ground: 2, Flying: 0.5, Bug: 0.5, Rock: 2, Dragon: 0.5, Steel: 0.5 },
  Ice:      { Fire: 0.5, Water: 0.5, Grass: 2, Ice: 0.5, Ground: 2, Flying: 2, Dragon: 2, Steel: 0.5 },
  Fighting: { Normal: 2, Ice: 2, Poison: 0.5, Flying: 0.5, Psychic: 0.5, Bug: 0.5, Rock: 2, Ghost: 0, Dark: 2, Steel: 2, Fairy: 0.5 },
  Poison:   { Grass: 2, Poison: 0.5, Ground: 0.5, Rock: 0.5, Ghost: 0.5, Steel: 0, Fairy: 2 },
  Ground:   { Fire: 2, Electric: 2, Grass: 0.5, Poison: 2, Flying: 0, Bug: 0.5, Rock: 2, Steel: 2 },
  Flying:   { Electric: 0.5, Grass: 2, Fighting: 2, Bug: 2, Rock: 0.5, Steel: 0.5 },
  Psychic:  { Fighting: 2, Poison: 2, Psychic: 0.5, Dark: 0, Steel: 0.5 },
  Bug:      { Fire: 0.5, Grass: 2, Fighting: 0.5, Poison: 0.5, Flying: 0.5, Psychic: 2, Ghost: 0.5, Dark: 2, Steel: 0.5, Fairy: 0.5 },
  Rock:     { Fire: 2, Ice: 2, Fighting: 0.5, Ground: 0.5, Flying: 2, Bug: 2, Steel: 0.5 },
  Ghost:    { Normal: 0, Psychic: 2, Ghost: 2, Dark: 0.5 },
  Dragon:   { Dragon: 2, Steel: 0.5, Fairy: 0 },
  Dark:     { Fighting: 0.5, Psychic: 2, Ghost: 2, Dark: 0.5, Fairy: 0.5 },
  Steel:    { Fire: 0.5, Water: 0.5, Electric: 0.5, Ice: 2, Rock: 2, Steel: 0.5, Fairy: 2 },
  Fairy:    { Fire: 0.5, Fighting: 2, Poison: 0.5, Dragon: 2, Dark: 2, Steel: 0.5 },
};

export const ROLES = ['Sweeper', 'Wallbreaker', 'Tank', 'Pivot', 'Support'];

export const FRANCHISES = [
  {
    id: 'kanto',
    name: 'Kanto Knights',
    short: 'KNT',
    color: '#EF4444',
    accent: '#FCA5A5',
    motto: 'Forged in Crimson Fire',
    aiStyle: 'aggressive',
    aiManager: 'Champion Red',
    homeRegions: ['Kanto'],
    preferredTypes: ['Fire', 'Dragon', 'Electric'],
  },
  {
    id: 'johto',
    name: 'Johto Guardians',
    short: 'JHT',
    color: '#F59E0B',
    accent: '#FDE68A',
    motto: 'Golden Bell Discipline',
    aiStyle: 'balanced',
    aiManager: 'Master Lance',
    homeRegions: ['Johto'],
    preferredTypes: ['Dragon', 'Steel', 'Flying'],
  },
  {
    id: 'hoenn',
    name: 'Hoenn Titans',
    short: 'HNN',
    color: '#10B981',
    accent: '#6EE7B7',
    motto: 'Emerald Storm Rising',
    aiStyle: 'moneyball',
    aiManager: 'Strategist Steven',
    homeRegions: ['Hoenn'],
    preferredTypes: ['Steel', 'Water', 'Ground'],
  },
  {
    id: 'sinnoh',
    name: 'Sinnoh Legends',
    short: 'SNH',
    color: '#6366F1',
    accent: '#A5B4FC',
    motto: 'Masters of Space & Time',
    aiStyle: 'starHunter',
    aiManager: 'Empress Cynthia',
    homeRegions: ['Sinnoh'],
    preferredTypes: ['Dragon', 'Ghost', 'Ground'],
  },
  {
    id: 'unova',
    name: 'Unova Strikers',
    short: 'UNV',
    color: '#0EA5E9',
    accent: '#7DD3FC',
    motto: 'Velocity Over Everything',
    aiStyle: 'speedster',
    aiManager: 'Ace N',
    homeRegions: ['Unova'],
    preferredTypes: ['Electric', 'Dark', 'Bug'],
  },
  {
    id: 'kalos',
    name: 'Kalos Royals',
    short: 'KLS',
    color: '#EC4899',
    accent: '#F9A8D4',
    motto: 'Elegance in Combat',
    aiStyle: 'synergy',
    aiManager: 'Grand Duchess Diantha',
    homeRegions: ['Kalos'],
    preferredTypes: ['Fairy', 'Water', 'Psychic'],
  },
  {
    id: 'alola',
    name: 'Alola Blazers',
    short: 'ALL',
    color: '#F97316',
    accent: '#FDBA74',
    motto: 'Island Guardian Fury',
    aiStyle: 'bulky',
    aiManager: 'Kahuna Kukui',
    homeRegions: ['Alola'],
    preferredTypes: ['Fire', 'Ghost', 'Grass'],
  },
  {
    id: 'galar',
    name: 'Galar Monarchs',
    short: 'GLR',
    color: '#A855F7',
    accent: '#D8B4FE',
    motto: 'Crown the Champion',
    aiStyle: 'aggressive',
    aiManager: 'Monarch Leon',
    homeRegions: ['Galar', 'Paldea'],
    preferredTypes: ['Dragon', 'Steel', 'Ghost'],
  },
];

export const POTS = [
  { id: 'marquee', name: 'Pot 1 · Marquee Icons', subtitle: 'Franchise faces & generational icons' },
  { id: 'pseudo', name: 'Pot 2 · Pseudo-Legendaries', subtitle: '600 BST apex powerhouses' },
  { id: 'sweepers', name: 'Pot 3 · Elemental Sweepers', subtitle: 'High-octane offensive finishers' },
  { id: 'tanks', name: 'Pot 4 · Defensive Bastions', subtitle: 'Unbreakable walls & anchors' },
  { id: 'pivots', name: 'Pot 5 · Tactical Pivots', subtitle: 'Utility, momentum & dual-type control' },
  { id: 'legends', name: 'Pot 6 · Mythicals & Apex Legends', subtitle: 'Counts toward Legendary Cap' },
  { id: 'starters', name: 'Pot 7 · Starter Icons', subtitle: 'Championship-proven partners' },
  { id: 'gems', name: 'Pot 8 · Value Gems & Speedsters', subtitle: 'Clutch steals & sleeper picks' },
];

function toInrBaseCrores(tierVal) {
  if (tierVal >= 15) return 3.0;
  if (tierVal >= 12) return 2.5;
  if (tierVal >= 10) return 2.0;
  if (tierVal >= 8) return 1.5;
  if (tierVal >= 6) return 1.0;
  if (tierVal >= 4) return 0.75;
  return 0.5;
}

function makeMon(dex, name, types, role, region, pot, tierVal, stats, ability, signatureMove, isLegendary = false) {
  const [hp, atk, def, spa, spd, spe] = stats;
  const bst = hp + atk + def + spa + spd + spe;
  const ovr = Math.min(99, Math.max(72, Math.round(62 + (bst - 420) * 0.125 + (isLegendary ? 3 : 0))));
  const basePrice = toInrBaseCrores(tierVal);
  return {
    dex,
    name,
    types,
    role,
    region,
    pot,
    basePrice,
    stats: { hp, atk, def, spa, spd, spe },
    bst,
    ovr,
    ability,
    signatureMove,
    isLegendary,
  };
}

export const POKEMON_POOL = [
  // POT 1: MARQUEE ICONS
  makeMon(6, 'Charizard', ['Fire', 'Flying'], 'Wallbreaker', 'Kanto', 'marquee', 10.0, [78, 84, 78, 109, 85, 100], 'Solar Power', 'Blast Burn'),
  makeMon(150, 'Mewtwo', ['Psychic'], 'Sweeper', 'Kanto', 'marquee', 15.0, [106, 110, 90, 154, 90, 130], 'Pressure', 'Psystrike', true),
  makeMon(384, 'Rayquaza', ['Dragon', 'Flying'], 'Sweeper', 'Hoenn', 'marquee', 15.0, [105, 150, 90, 150, 90, 95], 'Air Lock', 'Dragon Ascent', true),
  makeMon(448, 'Lucario', ['Fighting', 'Steel'], 'Sweeper', 'Sinnoh', 'marquee', 8.0, [70, 110, 70, 115, 70, 90], 'Adaptability', 'Aura Sphere'),
  makeMon(94, 'Gengar', ['Ghost', 'Poison'], 'Sweeper', 'Kanto', 'marquee', 8.0, [60, 65, 60, 130, 75, 110], 'Cursed Body', 'Shadow Ball'),
  makeMon(658, 'Greninja', ['Water', 'Dark'], 'Sweeper', 'Kalos', 'marquee', 10.0, [72, 95, 67, 103, 71, 122], 'Protean', 'Water Shuriken'),
  makeMon(25, 'Pikachu', ['Electric'], 'Pivot', 'Kanto', 'marquee', 5.0, [55, 85, 50, 80, 60, 115], 'Lightning Rod', 'Volt Tackle'),
  makeMon(149, 'Dragonite', ['Dragon', 'Flying'], 'Wallbreaker', 'Kanto', 'marquee', 10.0, [91, 134, 95, 100, 100, 80], 'Multiscale', 'Extreme Speed'),

  // POT 2: PSEUDO-LEGENDARIES
  makeMon(248, 'Tyranitar', ['Rock', 'Dark'], 'Wallbreaker', 'Johto', 'pseudo', 10.0, [100, 134, 110, 95, 100, 61], 'Sand Stream', 'Stone Edge'),
  makeMon(376, 'Metagross', ['Steel', 'Psychic'], 'Wallbreaker', 'Hoenn', 'pseudo', 10.0, [80, 135, 130, 95, 90, 70], 'Clear Body', 'Meteor Mash'),
  makeMon(373, 'Salamence', ['Dragon', 'Flying'], 'Sweeper', 'Hoenn', 'pseudo', 8.0, [95, 135, 80, 110, 80, 100], 'Moxie', 'Outrage'),
  makeMon(445, 'Garchomp', ['Dragon', 'Ground'], 'Sweeper', 'Sinnoh', 'pseudo', 12.0, [108, 130, 95, 80, 85, 102], 'Rough Skin', 'Earthquake'),
  makeMon(635, 'Hydreigon', ['Dark', 'Dragon'], 'Wallbreaker', 'Unova', 'pseudo', 8.0, [92, 105, 90, 125, 90, 98], 'Levitate', 'Draco Meteor'),
  makeMon(887, 'Dragapult', ['Dragon', 'Ghost'], 'Sweeper', 'Galar', 'pseudo', 12.0, [88, 120, 75, 100, 75, 142], 'Infiltrator', 'Dragon Darts'),
  makeMon(998, 'Baxcalibur', ['Dragon', 'Ice'], 'Wallbreaker', 'Paldea', 'pseudo', 10.0, [115, 145, 92, 75, 86, 87], 'Thermal Exchange', 'Glaive Rush'),
  makeMon(706, 'Goodra', ['Dragon'], 'Tank', 'Kalos', 'pseudo', 6.0, [90, 100, 70, 110, 150, 80], 'Sap Sipper', 'Dragon Pulse'),

  // POT 3: ELEMENTAL SWEEPERS
  makeMon(257, 'Blaziken', ['Fire', 'Fighting'], 'Sweeper', 'Hoenn', 'sweepers', 8.0, [80, 120, 70, 110, 70, 80], 'Speed Boost', 'Flare Blitz'),
  makeMon(392, 'Infernape', ['Fire', 'Fighting'], 'Sweeper', 'Sinnoh', 'sweepers', 6.0, [76, 104, 71, 104, 71, 108], 'Iron Fist', 'Close Combat'),
  makeMon(815, 'Cinderace', ['Fire'], 'Sweeper', 'Galar', 'sweepers', 8.0, [80, 116, 75, 65, 75, 119], 'Libero', 'Pyro Ball'),
  makeMon(282, 'Gardevoir', ['Psychic', 'Fairy'], 'Wallbreaker', 'Hoenn', 'sweepers', 6.0, [68, 65, 65, 125, 115, 80], 'Trace', 'Moonblast'),
  makeMon(65, 'Alakazam', ['Psychic'], 'Sweeper', 'Kanto', 'sweepers', 5.0, [55, 50, 45, 135, 95, 120], 'Magic Guard', 'Psychic'),
  makeMon(135, 'Jolteon', ['Electric'], 'Sweeper', 'Kanto', 'sweepers', 4.0, [65, 65, 60, 110, 95, 130], 'Volt Absorb', 'Thunderbolt'),
  makeMon(637, 'Volcarona', ['Bug', 'Fire'], 'Sweeper', 'Unova', 'sweepers', 10.0, [85, 60, 65, 135, 105, 100], 'Flame Body', 'Quiver Dance'),
  makeMon(461, 'Weavile', ['Dark', 'Ice'], 'Sweeper', 'Sinnoh', 'sweepers', 6.0, [70, 120, 65, 45, 85, 125], 'Pressure', 'Triple Axel'),
  makeMon(398, 'Staraptor', ['Normal', 'Flying'], 'Wallbreaker', 'Sinnoh', 'sweepers', 4.0, [85, 120, 70, 50, 60, 100], 'Reckless', 'Brave Bird'),
  makeMon(130, 'Gyarados', ['Water', 'Flying'], 'Sweeper', 'Kanto', 'sweepers', 6.0, [95, 125, 79, 60, 100, 81], 'Intimidate', 'Waterfall'),
  makeMon(230, 'Kingdra', ['Water', 'Dragon'], 'Wallbreaker', 'Johto', 'sweepers', 4.0, [75, 95, 95, 95, 95, 85], 'Swift Swim', 'Hydro Pump'),
  makeMon(571, 'Zoroark', ['Dark'], 'Sweeper', 'Unova', 'sweepers', 4.0, [60, 105, 60, 120, 60, 105], 'Illusion', 'Night Daze'),

  // POT 4: DEFENSIVE BASTIONS
  makeMon(143, 'Snorlax', ['Normal'], 'Tank', 'Kanto', 'tanks', 6.0, [160, 110, 65, 65, 110, 30], 'Thick Fat', 'Body Slam'),
  makeMon(242, 'Blissey', ['Normal'], 'Tank', 'Johto', 'tanks', 5.0, [255, 10, 10, 75, 135, 55], 'Natural Cure', 'Soft-Boiled'),
  makeMon(598, 'Ferrothorn', ['Grass', 'Steel'], 'Tank', 'Unova', 'tanks', 8.0, [74, 94, 131, 54, 116, 20], 'Iron Barbs', 'Power Whip'),
  makeMon(748, 'Toxapex', ['Poison', 'Water'], 'Tank', 'Alola', 'tanks', 8.0, [50, 63, 152, 53, 142, 35], 'Regenerator', 'Baneful Bunker'),
  makeMon(823, 'Corviknight', ['Flying', 'Steel'], 'Tank', 'Galar', 'tanks', 8.0, [98, 87, 105, 53, 85, 67], 'Mirror Armor', 'Iron Defense'),
  makeMon(227, 'Skarmory', ['Steel', 'Flying'], 'Tank', 'Johto', 'tanks', 5.0, [65, 80, 140, 40, 70, 70], 'Sturdy', 'Spikes'),
  makeMon(197, 'Umbreon', ['Dark'], 'Tank', 'Johto', 'tanks', 5.0, [95, 65, 110, 60, 130, 65], 'Synchronize', 'Foul Play'),
  makeMon(208, 'Steelix', ['Steel', 'Ground'], 'Tank', 'Johto', 'tanks', 4.0, [75, 85, 200, 55, 65, 30], 'Sturdy', 'Heavy Slam'),
  makeMon(306, 'Aggron', ['Steel', 'Rock'], 'Tank', 'Hoenn', 'tanks', 4.0, [70, 110, 180, 60, 60, 50], 'Rock Head', 'Head Smash'),
  makeMon(80, 'Slowbro', ['Water', 'Psychic'], 'Tank', 'Kanto', 'tanks', 5.0, [95, 75, 110, 100, 80, 30], 'Regenerator', 'Scald'),
  makeMon(450, 'Hippowdon', ['Ground'], 'Tank', 'Sinnoh', 'tanks', 5.0, [108, 112, 118, 68, 72, 47], 'Sand Stream', 'Slack Off'),
  makeMon(934, 'Garganacl', ['Rock'], 'Tank', 'Paldea', 'tanks', 7.0, [100, 100, 130, 45, 90, 35], 'Purifying Salt', 'Salt Cure'),

  // POT 5: TACTICAL PIVOTS
  makeMon(212, 'Scizor', ['Bug', 'Steel'], 'Pivot', 'Johto', 'pivots', 8.0, [70, 130, 100, 55, 80, 65], 'Technician', 'Bullet Punch'),
  makeMon(479, 'Rotom-Wash', ['Electric', 'Water'], 'Pivot', 'Sinnoh', 'pivots', 7.0, [50, 65, 107, 105, 107, 86], 'Levitate', 'Volt Switch'),
  makeMon(472, 'Gliscor', ['Ground', 'Flying'], 'Pivot', 'Sinnoh', 'pivots', 8.0, [75, 95, 125, 45, 75, 95], 'Poison Heal', 'U-turn'),
  makeMon(530, 'Excadrill', ['Ground', 'Steel'], 'Wallbreaker', 'Unova', 'pivots', 7.0, [110, 135, 60, 50, 65, 88], 'Mold Breaker', 'Rapid Spin'),
  makeMon(468, 'Togekiss', ['Fairy', 'Flying'], 'Support', 'Sinnoh', 'pivots', 6.0, [85, 50, 95, 120, 115, 80], 'Serene Grace', 'Air Slash'),
  makeMon(778, 'Mimikyu', ['Ghost', 'Fairy'], 'Sweeper', 'Alola', 'pivots', 6.0, [55, 90, 80, 50, 105, 96], 'Disguise', 'Play Rough'),
  makeMon(681, 'Aegislash', ['Steel', 'Ghost'], 'Pivot', 'Kalos', 'pivots', 8.0, [60, 140, 140, 140, 140, 60], 'Stance Change', 'King\'s Shield'),
  makeMon(858, 'Hatterene', ['Psychic', 'Fairy'], 'Support', 'Galar', 'pivots', 6.0, [57, 90, 95, 136, 103, 29], 'Magic Bounce', 'Trick Room'),
  makeMon(861, 'Grimmsnarl', ['Dark', 'Fairy'], 'Support', 'Galar', 'pivots', 5.0, [95, 120, 65, 95, 75, 60], 'Prankster', 'Spirit Break'),
  makeMon(591, 'Amoonguss', ['Grass', 'Poison'], 'Support', 'Unova', 'pivots', 5.0, [114, 85, 70, 85, 80, 30], 'Regenerator', 'Spore'),
  makeMon(663, 'Talonflame', ['Fire', 'Flying'], 'Pivot', 'Kalos', 'pivots', 4.0, [78, 81, 71, 74, 69, 126], 'Gale Wings', 'Tailwind'),
  makeMon(279, 'Pelipper', ['Water', 'Flying'], 'Support', 'Hoenn', 'pivots', 4.0, [60, 50, 100, 95, 70, 65], 'Drizzle', 'Hurricane'),

  // POT 6: MYTHICALS & APEX LEGENDS
  makeMon(145, 'Zapdos', ['Electric', 'Flying'], 'Pivot', 'Kanto', 'legends', 10.0, [90, 90, 85, 125, 90, 100], 'Static', 'Thunder', true),
  makeMon(144, 'Articuno', ['Ice', 'Flying'], 'Tank', 'Kanto', 'legends', 7.0, [90, 85, 100, 95, 125, 85], 'Pressure', 'Blizzard', true),
  makeMon(146, 'Moltres', ['Fire', 'Flying'], 'Wallbreaker', 'Kanto', 'legends', 8.0, [90, 100, 90, 125, 85, 90], 'Flame Body', 'Sky Attack', true),
  makeMon(249, 'Lugia', ['Psychic', 'Flying'], 'Tank', 'Johto', 'legends', 13.0, [106, 90, 130, 90, 154, 110], 'Multiscale', 'Aeroblast', true),
  makeMon(250, 'Ho-Oh', ['Fire', 'Flying'], 'Wallbreaker', 'Johto', 'legends', 13.0, [106, 130, 90, 110, 154, 90], 'Regenerator', 'Sacred Fire', true),
  makeMon(382, 'Kyogre', ['Water'], 'Wallbreaker', 'Hoenn', 'legends', 15.0, [100, 100, 90, 150, 140, 90], 'Drizzle', 'Origin Pulse', true),
  makeMon(383, 'Groudon', ['Ground'], 'Wallbreaker', 'Hoenn', 'legends', 15.0, [100, 150, 140, 100, 90, 90], 'Drought', 'Precipice Blades', true),
  makeMon(483, 'Dialga', ['Steel', 'Dragon'], 'Wallbreaker', 'Sinnoh', 'legends', 14.0, [100, 120, 120, 150, 100, 90], 'Pressure', 'Roar of Time', true),
  makeMon(484, 'Palkia', ['Water', 'Dragon'], 'Sweeper', 'Sinnoh', 'legends', 14.0, [90, 120, 100, 150, 120, 100], 'Pressure', 'Spacial Rend', true),
  makeMon(487, 'Giratina', ['Ghost', 'Dragon'], 'Tank', 'Sinnoh', 'legends', 14.0, [150, 100, 120, 100, 120, 90], 'Pressure', 'Shadow Force', true),
  makeMon(491, 'Darkrai', ['Dark'], 'Sweeper', 'Sinnoh', 'legends', 12.0, [70, 90, 90, 135, 90, 125], 'Bad Dreams', 'Dark Void', true),
  makeMon(888, 'Zacian', ['Fairy', 'Steel'], 'Sweeper', 'Galar', 'legends', 15.0, [92, 150, 115, 80, 115, 148], 'Intrepid Sword', 'Behemoth Blade', true),

  // POT 7: STARTER ICONS
  makeMon(3, 'Venusaur', ['Grass', 'Poison'], 'Tank', 'Kanto', 'starters', 5.0, [80, 82, 83, 100, 100, 80], 'Chlorophyll', 'Sludge Bomb'),
  makeMon(9, 'Blastoise', ['Water'], 'Tank', 'Kanto', 'starters', 5.0, [79, 83, 100, 85, 105, 78], 'Torrent', 'Hydro Cannon'),
  makeMon(254, 'Sceptile', ['Grass'], 'Sweeper', 'Hoenn', 'starters', 4.0, [70, 85, 65, 105, 85, 120], 'Unburden', 'Leaf Blade'),
  makeMon(260, 'Swampert', ['Water', 'Ground'], 'Tank', 'Hoenn', 'starters', 6.0, [100, 110, 90, 85, 90, 60], 'Torrent', 'Flip Turn'),
  makeMon(389, 'Torterra', ['Grass', 'Ground'], 'Wallbreaker', 'Sinnoh', 'starters', 4.0, [95, 109, 105, 75, 85, 56], 'Overgrow', 'Wood Hammer'),
  makeMon(395, 'Empoleon', ['Water', 'Steel'], 'Pivot', 'Sinnoh', 'starters', 5.0, [84, 86, 88, 111, 101, 60], 'Competitive', 'Flash Cannon'),
  makeMon(497, 'Serperior', ['Grass'], 'Sweeper', 'Unova', 'starters', 6.0, [75, 75, 95, 75, 95, 113], 'Contrary', 'Leaf Storm'),
  makeMon(724, 'Decidueye', ['Grass', 'Ghost'], 'Pivot', 'Alola', 'starters', 4.0, [78, 107, 75, 100, 100, 70], 'Long Reach', 'Spirit Shackle'),
  makeMon(727, 'Incineroar', ['Fire', 'Dark'], 'Support', 'Alola', 'starters', 8.0, [95, 115, 90, 80, 90, 60], 'Intimidate', 'Parting Shot'),
  makeMon(908, 'Meowscarada', ['Grass', 'Dark'], 'Sweeper', 'Paldea', 'starters', 7.0, [76, 110, 70, 81, 70, 123], 'Protean', 'Flower Trick'),
  makeMon(911, 'Skeledirge', ['Fire', 'Ghost'], 'Tank', 'Paldea', 'starters', 7.0, [104, 75, 100, 110, 75, 66], 'Unaware', 'Torch Song'),
  makeMon(937, 'Ceruledge', ['Fire', 'Ghost'], 'Sweeper', 'Paldea', 'starters', 6.0, [75, 125, 80, 60, 100, 85], 'Flash Fire', 'Bitter Blade'),

  // POT 8: VALUE GEMS & SPEEDSTERS
  makeMon(169, 'Crobat', ['Poison', 'Flying'], 'Pivot', 'Johto', 'gems', 3.0, [85, 90, 80, 70, 80, 130], 'Inner Focus', 'Cross Poison'),
  makeMon(596, 'Galvantula', ['Bug', 'Electric'], 'Support', 'Unova', 'gems', 2.0, [70, 77, 60, 97, 60, 108], 'Compound Eyes', 'Sticky Web'),
  makeMon(286, 'Breloom', ['Grass', 'Fighting'], 'Wallbreaker', 'Hoenn', 'gems', 4.0, [60, 130, 80, 60, 60, 70], 'Technician', 'Mach Punch'),
  makeMon(701, 'Hawlucha', ['Fighting', 'Flying'], 'Sweeper', 'Kalos', 'gems', 4.0, [78, 92, 75, 74, 63, 118], 'Unburden', 'Flying Press'),
  makeMon(707, 'Klefki', ['Steel', 'Fairy'], 'Support', 'Kalos', 'gems', 3.0, [57, 80, 91, 80, 87, 75], 'Prankster', 'Reflect'),
  makeMon(980, 'Clodsire', ['Poison', 'Ground'], 'Tank', 'Paldea', 'gems', 4.0, [130, 75, 60, 45, 100, 20], 'Unaware', 'Toxic Spikes'),
  makeMon(979, 'Annihilape', ['Fighting', 'Ghost'], 'Wallbreaker', 'Paldea', 'gems', 9.0, [110, 115, 80, 50, 90, 90], 'Defiant', 'Rage Fist'),
  makeMon(959, 'Tinkaton', ['Fairy', 'Steel'], 'Support', 'Paldea', 'gems', 4.0, [85, 75, 77, 70, 105, 94], 'Mold Breaker', 'Gigaton Hammer'),
  makeMon(983, 'Kingambit', ['Dark', 'Steel'], 'Wallbreaker', 'Paldea', 'gems', 10.0, [100, 135, 120, 60, 85, 50], 'Supreme Overlord', 'Kowtow Cleave'),
  makeMon(1018, 'Archaludon', ['Steel', 'Dragon'], 'Tank', 'Paldea', 'gems', 9.0, [90, 105, 130, 125, 65, 85], 'Stamina', 'Electro Shot'),
  makeMon(214, 'Heracross', ['Bug', 'Fighting'], 'Wallbreaker', 'Johto', 'gems', 4.0, [80, 125, 75, 40, 95, 85], 'Guts', 'Megahorn'),
  makeMon(68, 'Machamp', ['Fighting'], 'Wallbreaker', 'Kanto', 'gems', 3.0, [90, 130, 80, 65, 85, 55], 'No Guard', 'Dynamic Punch'),
  makeMon(131, 'Lapras', ['Water', 'Ice'], 'Tank', 'Kanto', 'gems', 3.0, [130, 85, 80, 85, 95, 60], 'Water Absorb', 'Freeze-Dry'),
  makeMon(59, 'Arcanine', ['Fire'], 'Pivot', 'Kanto', 'gems', 4.0, [90, 110, 80, 100, 80, 95], 'Intimidate', 'Extreme Speed'),
  makeMon(38, 'Ninetales', ['Fire'], 'Support', 'Kanto', 'gems', 3.0, [73, 76, 75, 81, 100, 100], 'Drought', 'Heat Wave'),
  makeMon(196, 'Espeon', ['Psychic'], 'Sweeper', 'Johto', 'gems', 4.0, [65, 65, 60, 130, 95, 110], 'Magic Bounce', 'Morning Sun'),
  makeMon(289, 'Slaking', ['Normal'], 'Wallbreaker', 'Hoenn', 'gems', 6.0, [150, 160, 100, 95, 65, 100], 'Truant', 'Giga Impact'),
  makeMon(330, 'Flygon', ['Ground', 'Dragon'], 'Pivot', 'Hoenn', 'sweepers', 5.0, [80, 100, 80, 80, 80, 100], 'Levitate', 'Dragon Claw'),
  makeMon(350, 'Milotic', ['Water'], 'Tank', 'Hoenn', 'tanks', 6.0, [95, 60, 79, 100, 125, 81], 'Marvel Scale', 'Scald'),
  makeMon(359, 'Absol', ['Dark'], 'Sweeper', 'Hoenn', 'gems', 4.0, [65, 130, 60, 75, 60, 75], 'Super Luck', 'Night Slash'),
  makeMon(380, 'Latias', ['Dragon', 'Psychic'], 'Pivot', 'Hoenn', 'legends', 11.0, [80, 80, 90, 110, 130, 110], 'Levitate', 'Mist Ball', true),
  makeMon(381, 'Latios', ['Dragon', 'Psychic'], 'Wallbreaker', 'Hoenn', 'legends', 12.0, [80, 90, 80, 130, 110, 110], 'Levitate', 'Luster Purge', true),
  makeMon(385, 'Jirachi', ['Steel', 'Psychic'], 'Pivot', 'Hoenn', 'legends', 12.0, [100, 100, 100, 100, 100, 100], 'Serene Grace', 'Doom Desire', true),
  makeMon(386, 'Deoxys', ['Psychic'], 'Sweeper', 'Hoenn', 'legends', 13.0, [50, 150, 50, 150, 50, 150], 'Pressure', 'Psycho Boost', true),
  makeMon(405, 'Luxray', ['Electric'], 'Wallbreaker', 'Sinnoh', 'sweepers', 4.0, [80, 120, 79, 95, 79, 70], 'Intimidate', 'Wild Charge'),
  makeMon(407, 'Roserade', ['Grass', 'Poison'], 'Sweeper', 'Sinnoh', 'sweepers', 4.0, [60, 70, 65, 125, 105, 90], 'Technician', 'Sludge Bomb'),
  makeMon(430, 'Honchkrow', ['Dark', 'Flying'], 'Wallbreaker', 'Sinnoh', 'gems', 4.0, [100, 125, 52, 105, 52, 71], 'Moxie', 'Brave Bird'),
  makeMon(452, 'Drapion', ['Poison', 'Dark'], 'Pivot', 'Sinnoh', 'tanks', 5.0, [70, 90, 110, 60, 75, 95], 'Battle Armor', 'Cross Poison'),
  makeMon(454, 'Toxicroak', ['Poison', 'Fighting'], 'Sweeper', 'Sinnoh', 'gems', 4.0, [83, 106, 65, 86, 65, 85], 'Dry Skin', 'Drain Punch'),
  makeMon(460, 'Abomasnow', ['Grass', 'Ice'], 'Support', 'Sinnoh', 'tanks', 4.0, [90, 92, 75, 92, 85, 60], 'Snow Warning', 'Blizzard'),
  makeMon(462, 'Magnezone', ['Electric', 'Steel'], 'Wallbreaker', 'Sinnoh', 'sweepers', 7.0, [70, 70, 115, 130, 90, 60], 'Magnet Pull', 'Thunderbolt'),
  makeMon(464, 'Rhyperior', ['Ground', 'Rock'], 'Tank', 'Sinnoh', 'tanks', 7.0, [115, 140, 130, 55, 55, 40], 'Solid Rock', 'Rock Wrecker'),
  makeMon(466, 'Electivire', ['Electric'], 'Wallbreaker', 'Sinnoh', 'sweepers', 5.0, [75, 123, 67, 95, 85, 95], 'Motor Drive', 'Thunder Punch'),
  makeMon(467, 'Magmortar', ['Fire'], 'Wallbreaker', 'Sinnoh', 'sweepers', 5.0, [75, 95, 67, 125, 95, 83], 'Flame Body', 'Fire Blast'),
  makeMon(473, 'Mamoswine', ['Ice', 'Ground'], 'Wallbreaker', 'Sinnoh', 'pseudo', 7.0, [110, 130, 80, 70, 60, 80], 'Thick Fat', 'Icicle Crash'),
  makeMon(474, 'Porygon-Z', ['Normal'], 'Sweeper', 'Sinnoh', 'sweepers', 6.0, [85, 80, 70, 135, 75, 90], 'Adaptability', 'Tri Attack'),
  makeMon(475, 'Gallade', ['Psychic', 'Fighting'], 'Sweeper', 'Sinnoh', 'sweepers', 6.0, [68, 125, 65, 65, 115, 80], 'Sharpness', 'Sacred Sword'),
  makeMon(478, 'Froslass', ['Ice', 'Ghost'], 'Pivot', 'Sinnoh', 'gems', 4.0, [70, 80, 70, 80, 70, 110], 'Cursed Body', 'Destiny Bond'),
];

export function getArtworkUrl(dex, shiny = false) {
  if (shiny) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${dex}.png`;
  }
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${dex}.png`;
}
