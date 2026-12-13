function item(dex, name, types, role, region, pot, basePrice, stats, ability, signatureMove, isLegendary = false) {
  const [hp, atk, def, spa, spd, spe] = stats;
  const bst = hp + atk + def + spa + spd + spe;
  const ovr = Math.min(99, Math.max(73, Math.round(62 + (bst - 420) * 0.125 + (isLegendary ? 3 : 0))));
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

// ==========================================
// 1. MARVEL UNIVERSE (Characters & Weapons)
// ==========================================
export const MARVEL_DATA = {
  id: 'marvel',
  name: 'Marvel Movies',
  icon: '🛡️',
  tagline: 'MCU Heroes, Villains & Weapons',
  capLabel: 'Cosmic',
  statLabels: ['DUR', 'STR', 'DEF', 'INT', 'NRG', 'SPD'],
  metaLabels: ['MCU Origin', 'Signature Move'],
  roles: ['Vanguard', 'Blaster', 'Bruiser', 'Tactician', 'Weapon'],
  franchises: [
    { id: 'avengers', name: 'Avengers Prime', short: 'AVG', color: '#DC2626', motto: 'Earth\'s Mightiest', aiStyle: 'aggressive', aiManager: 'Nick Fury', homeRegions: ['Avengers'], preferredTypes: ['Tech', 'Hero'] },
    { id: 'wakanda', name: 'Wakanda Royals', short: 'WKD', color: '#7C3AED', motto: 'Wakanda Forever', aiStyle: 'balanced', aiManager: 'Shuri', homeRegions: ['Wakanda'], preferredTypes: ['Vibranium', 'Tech'] },
    { id: 'asgard', name: 'Asgard Warriors', short: 'ASG', color: '#D97706', motto: 'Sons of Odin', aiStyle: 'starHunter', aiManager: 'Heimdall', homeRegions: ['Asgard'], preferredTypes: ['Cosmic', 'Weapon'] },
    { id: 'guardians', name: 'Cosmic Guardians', short: 'COS', color: '#0284C7', motto: 'Defenders of the Galaxy', aiStyle: 'speedster', aiManager: 'Star-Lord', homeRegions: ['Cosmic'], preferredTypes: ['Cosmic', 'Energy'] },
    { id: 'multiverse', name: 'Multiverse Heroes', short: 'MLT', color: '#CA8A04', motto: 'Deadpool & Allies', aiStyle: 'synergy', aiManager: 'Wong', homeRegions: ['Mutants'], preferredTypes: ['Mutant', 'Melee'] },
    { id: 'mystic', name: 'Mystic Sanctum', short: 'MYS', color: '#DB2777', motto: 'Masters of Mystic Arts', aiStyle: 'synergy', aiManager: 'Doctor Strange', homeRegions: ['Mystic'], preferredTypes: ['Magic', 'Cosmic'] },
    { id: 'street', name: 'New York Heroes', short: 'NYH', color: '#059669', motto: 'Street & Defenders', aiStyle: 'moneyball', aiManager: 'Matt Murdock', homeRegions: ['Street'], preferredTypes: ['Agility', 'Stealth'] },
    { id: 'villains', name: 'Titan Syndicate', short: 'TTN', color: '#4F46E5', motto: 'Inevitable Dominance', aiStyle: 'bulky', aiManager: 'Baron Zemo', homeRegions: ['Villains'], preferredTypes: ['Villain', 'Cosmic'] },
  ],
  pots: [
    { id: 'm1', name: 'Pot 1 · Original Avengers', subtitle: 'MCU Founding Heroes' },
    { id: 'm2', name: 'Pot 2 · MCU Weapons & Relics', subtitle: 'Iconic Movie Gear' },
    { id: 'm3', name: 'Pot 3 · Cosmic & Mystic Powerhouses', subtitle: 'God-Tier MCU Icons' },
    { id: 'm4', name: 'Pot 4 · Guardians & Multiverse', subtitle: 'GotG & Deadpool/Wolverine' },
    { id: 'm5', name: 'Pot 5 · New Avengers & Street', subtitle: 'Tactical MCU Fighters' },
    { id: 'm6', name: 'Pot 6 · MCU Big-Screen Villains', subtitle: 'Counts toward Cosmic Cap' },
  ],
  pool: [
    // Pot 1: Original & Founding Avengers (Realistic MCU hierarchy)
    item(1001, 'Iron Man', ['Tech', 'Energy'], 'Tactician', 'Avengers', 'm1', 2.5, [105, 110, 115, 145, 130, 110], 'Endgame Mark 85', 'Nano Unibeam'),
    item(1002, 'Thor Odinson', ['Cosmic', 'Energy'], 'Vanguard', 'Asgard', 'm1', 3.0, [145, 148, 135, 105, 145, 102], 'God of Thunder', 'Bifrost Lightning', true),
    item(1003, 'Captain America', ['Hero', 'Melee'], 'Vanguard', 'Avengers', 'm1', 2.0, [105, 105, 115, 115, 65, 98], 'Super Soldier', 'Shield Ricochet'),
    item(1004, 'Hulk', ['Gamma', 'Melee'], 'Bruiser', 'Avengers', 'm1', 2.5, [145, 150, 125, 65, 70, 82], 'Gamma Titan', 'Thunderclap'),
    item(1005, 'Black Widow', ['Stealth', 'Agility'], 'Tactician', 'Avengers', 'm1', 0.75, [72, 82, 70, 105, 60, 105], 'Red Room Assassin', 'Widow\'s Bite'),
    item(1006, 'Hawkeye', ['Stealth', 'Tech'], 'Blaster', 'Avengers', 'm1', 0.75, [70, 80, 68, 100, 68, 95], 'Ronin / Marksman', 'Trick Arrow Volley'),
    item(1007, 'Spider-Man', ['Agility', 'Hero'], 'Vanguard', 'Street', 'm1', 2.5, [95, 112, 92, 125, 82, 135], 'Iron Spider MCU', 'Web Blitz'),
    item(1008, 'Black Panther', ['Vibranium', 'Stealth'], 'Vanguard', 'Wakanda', 'm1', 2.0, [102, 110, 122, 118, 80, 115], 'King T\'Challa', 'Kinetic Panther Slash'),

    // Pot 2: Iconic MCU Movie Weapons
    item(1009, 'Infinity Gauntlet', ['Weapon', 'Cosmic'], 'Weapon', 'Villains', 'm2', 3.0, [115, 140, 120, 130, 160, 90], 'Six Infinity Stones', 'The Snap', true),
    item(1010, 'Mjolnir', ['Weapon', 'Energy'], 'Weapon', 'Asgard', 'm2', 2.0, [105, 135, 125, 85, 135, 100], 'Odin Enchantment', 'Lightning Call'),
    item(1011, 'Stormbreaker', ['Weapon', 'Cosmic'], 'Weapon', 'Asgard', 'm2', 2.5, [112, 150, 120, 85, 140, 105], 'Nidavellir King Axe', 'Bifrost Cleave', true),
    item(1012, 'Captain\'s Shield', ['Weapon', 'Vibranium'], 'Weapon', 'Avengers', 'm2', 1.5, [110, 92, 150, 90, 75, 95], 'Howard Stark Vibranium', 'Aegis Deflect'),
    item(1013, 'Eye of Agamotto', ['Weapon', 'Magic'], 'Weapon', 'Mystic', 'm2', 2.0, [95, 78, 108, 138, 145, 95], 'Time Stone Relic', 'Time Loop'),
    item(1014, 'The Ten Rings', ['Weapon', 'Magic'], 'Weapon', 'Mystic', 'm2', 1.5, [100, 118, 110, 100, 125, 105], 'Ta Lo Mystical Rings', 'Ring Barrage'),
    item(1015, 'Necrosword', ['Weapon', 'Villain'], 'Weapon', 'Villains', 'm2', 2.0, [92, 142, 95, 90, 132, 105], 'All-Black Blade', 'Shadow Tendrils'),
    item(1016, 'Web-Shooters', ['Weapon', 'Tech'], 'Weapon', 'Street', 'm2', 0.50, [65, 72, 68, 105, 65, 115], 'Stark Web Tech', 'Taser Web'),

    // Pot 3: Cosmic & Mystic Movie Powerhouses
    item(1017, 'Doctor Strange', ['Magic', 'Hero'], 'Tactician', 'Mystic', 'm3', 2.5, [95, 85, 108, 145, 152, 102], 'Master of Mystic Arts', 'Mirror Dimension'),
    item(1018, 'Scarlet Witch', ['Magic', 'Cosmic'], 'Blaster', 'Mystic', 'm3', 3.0, [100, 88, 102, 130, 160, 105], 'Darkhold Chaos Magic', 'Reality Warp', true),
    item(1019, 'Captain Marvel', ['Cosmic', 'Energy'], 'Blaster', 'Cosmic', 'm3', 3.0, [132, 138, 125, 105, 150, 138], 'Tesseract Binary', 'Photon Strike', true),
    item(1020, 'War Machine', ['Tech', 'Energy'], 'Blaster', 'Avengers', 'm3', 1.25, [98, 95, 112, 100, 105, 95], 'Stark Heavy Armor', 'Hammer Missiles'),
    item(1021, 'Vision', ['Tech', 'Energy'], 'Tactician', 'Avengers', 'm3', 2.0, [108, 105, 122, 130, 128, 105], 'Mind Stone Synthezoid', 'Solar Mind Beam'),
    item(1022, 'Adam Warlock', ['Cosmic', 'Energy'], 'Blaster', 'Cosmic', 'm3', 1.75, [112, 120, 110, 95, 132, 118], 'Sovereign Creation', 'Quantum Blast'),
    item(1023, 'Star-Lord', ['Cosmic', 'Tech'], 'Tactician', 'Cosmic', 'm3', 1.0, [80, 84, 76, 105, 88, 100], 'Guardians Leader', 'Quad Blasters'),
    item(1024, 'Rocket Raccoon', ['Tech', 'Cosmic'], 'Blaster', 'Cosmic', 'm3', 0.75, [64, 72, 65, 128, 92, 98], '89P13 Engineer', 'Hadron Enforcer'),

    // Pot 4: Guardians & Multiverse Movie Icons
    item(1025, 'Wolverine (MCU)', ['Mutant', 'Melee'], 'Bruiser', 'Mutants', 'm4', 2.0, [138, 128, 118, 85, 55, 108], 'Adamantium Skeleton', 'Berserker Barrage'),
    item(1026, 'Deadpool (MCU)', ['Mutant', 'Melee'], 'Bruiser', 'Mutants', 'm4', 2.0, [140, 110, 100, 90, 65, 112], 'TVA Anchor Partner', 'Dual Katana Combo'),
    item(1027, 'Groot', ['Cosmic', 'Melee'], 'Bruiser', 'Cosmic', 'm4', 1.25, [118, 112, 115, 70, 75, 72], 'Flora Colossus', 'Branch Rampage'),
    item(1028, 'Gamora', ['Cosmic', 'Melee'], 'Vanguard', 'Cosmic', 'm4', 1.25, [92, 108, 92, 95, 65, 112], 'Deadliest Woman', 'Godslayer Slash'),
    item(1029, 'Drax', ['Cosmic', 'Melee'], 'Bruiser', 'Cosmic', 'm4', 1.0, [115, 108, 105, 62, 55, 85], 'The Destroyer', 'Dual Blade Fury'),
    item(1030, 'Nebula', ['Tech', 'Cosmic'], 'Tactician', 'Cosmic', 'm4', 1.0, [98, 95, 95, 105, 78, 100], 'Cybernetic Assassin', 'Electro Baton'),
    item(1031, 'Valkyrie', ['Asgard', 'Weapon'], 'Vanguard', 'Asgard', 'm4', 1.5, [108, 118, 105, 92, 95, 112], 'King of New Asgard', 'Dragonfang Strike'),
    item(1032, 'Mantis', ['Cosmic', 'Magic'], 'Tactician', 'Cosmic', 'm4', 0.50, [64, 60, 62, 98, 105, 88], 'Empath Guardian', 'Empathic Sleep'),

    // Pot 5: New Avengers & Street MCU
    item(1033, 'Daredevil', ['Stealth', 'Melee'], 'Tactician', 'Street', 'm5', 1.0, [84, 100, 88, 108, 60, 115], 'Hell\'s Kitchen', 'Billy Club Strike'),
    item(1034, 'Moon Knight', ['Stealth', 'Magic'], 'Bruiser', 'Street', 'm5', 1.5, [110, 115, 108, 92, 92, 105], 'Fist of Khonshu', 'Crescent Darts'),
    item(1035, 'Shang-Chi', ['Melee', 'Hero'], 'Bruiser', 'Street', 'm5', 1.75, [102, 125, 108, 105, 110, 120], 'Master of Ten Rings', 'Dragon Ring Kick'),
    item(1036, 'Ant-Man', ['Tech', 'Hero'], 'Tactician', 'Avengers', 'm5', 1.25, [95, 112, 102, 105, 80, 102], 'Quantum Pym Suit', 'Giant-Man Stomp'),
    item(1037, 'Captain Falcon', ['Tech', 'Hero'], 'Vanguard', 'Avengers', 'm5', 1.25, [86, 94, 98, 105, 82, 120], 'New Captain America', 'Vibranium Wing Dive'),
    item(1038, 'Shuri (Panther)', ['Vibranium', 'Tech'], 'Tactician', 'Wakanda', 'm5', 1.5, [92, 102, 112, 145, 98, 112], 'Wakanda Black Panther', 'Vibranium Gauntlets'),
    item(1039, 'Winter Soldier', ['Stealth', 'Tech'], 'Bruiser', 'Avengers', 'm5', 1.25, [96, 110, 102, 102, 72, 102], 'Bucky Barnes', 'Vibranium Arm Punch'),
    item(1040, 'Wong', ['Magic', 'Hero'], 'Tactician', 'Mystic', 'm5', 1.25, [88, 82, 95, 125, 130, 90], 'Sorcerer Supreme', 'Tao Mandalas'),

    // Pot 6: Apex MCU Villains
    item(1041, 'Thanos', ['Villain', 'Cosmic'], 'Vanguard', 'Villains', 'm6', 3.0, [155, 155, 148, 135, 130, 88], 'Endgame Mad Titan', 'Titan Crush', true),
    item(1042, 'Gorr God Butcher', ['Villain', 'Cosmic'], 'Bruiser', 'Villains', 'm6', 2.5, [120, 140, 115, 105, 140, 112], 'Necrosword Wielder', 'Shadow Execution', true),
    item(1043, 'Loki', ['Villain', 'Magic'], 'Tactician', 'Asgard', 'm6', 2.0, [95, 90, 92, 135, 132, 102], 'God of Stories (TVA)', 'Timeline Weaving'),
    item(1044, 'Ultron', ['Villain', 'Tech'], 'Blaster', 'Villains', 'm6', 2.0, [120, 115, 132, 138, 132, 105], 'Age of Ultron AI', 'Vibranium Beam'),
    item(1045, 'Hela', ['Villain', 'Asgard'], 'Bruiser', 'Asgard', 'm6', 2.5, [135, 142, 128, 105, 142, 108], 'Ragnarok Goddess', 'Nastrond Necroblades', true),
    item(1046, 'Killmonger', ['Villain', 'Vibranium'], 'Bruiser', 'Wakanda', 'm6', 1.5, [100, 118, 112, 110, 75, 110], 'Golden Jaguar Suit', 'Royal Challenge'),
    item(1047, 'Green Goblin', ['Villain', 'Tech'], 'Blaster', 'Street', 'm6', 1.5, [96, 112, 98, 124, 96, 116], 'No Way Home Glider', 'Pumpkin Bombs'),
    item(1048, 'Kang Conqueror', ['Villain', 'Tech'], 'Tactician', 'Villains', 'm6', 2.25, [105, 108, 122, 145, 138, 105], 'Quantumania Core', 'Chrono Blast', true),
  ],
};

// ==========================================
// 2. DC UNIVERSE
// ==========================================
export const DC_DATA = {
  id: 'dc',
  name: 'DC',
  icon: '🦇',
  tagline: 'Justice League, Speedsters & Gotham',
  capLabel: 'God-Tier',
  statLabels: ['DUR', 'STR', 'DEF', 'INT', 'NRG', 'SPD'],
  metaLabels: ['Origin / Power', 'Signature Move'],
  roles: ['Powerhouse', 'Speedster', 'Strategist', 'Mystic', 'Villain'],
  franchises: [
    { id: 'metropolis', name: 'Metropolis Hope', short: 'MTR', color: '#2563EB', motto: 'Truth & Justice', aiStyle: 'starHunter', aiManager: 'Lois Lane', homeRegions: ['Metropolis'], preferredTypes: ['Kryptonian', 'Hero'] },
    { id: 'gotham', name: 'Gotham Knights', short: 'GTM', color: '#334155', motto: 'Vengeance in the Night', aiStyle: 'moneyball', aiManager: 'Alfred Pennyworth', homeRegions: ['Gotham'], preferredTypes: ['Stealth', 'Gadget'] },
    { id: 'themyscira', name: 'Amazon Warriors', short: 'AMZ', color: '#DC2626', motto: 'Glory of Themyscira', aiStyle: 'aggressive', aiManager: 'Hippolyta', homeRegions: ['Themyscira'], preferredTypes: ['Warrior', 'Magic'] },
    { id: 'speedforce', name: 'Central Speedsters', short: 'SPD', color: '#EAB308', motto: 'Faster Than Light', aiStyle: 'speedster', aiManager: 'Jay Garrick', homeRegions: ['SpeedForce'], preferredTypes: ['Speed', 'Energy'] },
    { id: 'lanterns', name: 'Oa Lanterns', short: 'OAL', color: '#16A34A', motto: 'In Brightest Day', aiStyle: 'balanced', aiManager: 'Kilowog', homeRegions: ['Cosmic'], preferredTypes: ['Cosmic', 'Energy'] },
    { id: 'atlantis', name: 'Atlantis Kings', short: 'ATL', color: '#0891B2', motto: 'Rulers of Seven Seas', aiStyle: 'bulky', aiManager: 'Mera', homeRegions: ['Atlantis'], preferredTypes: ['Water', 'Warrior'] },
    { id: 'titans', name: 'Titans Tower', short: 'TTN', color: '#EC4899', motto: 'Next Generation', aiStyle: 'synergy', aiManager: 'Starfire', homeRegions: ['Titans'], preferredTypes: ['Magic', 'Agility'] },
    { id: 'injustice', name: 'Injustice Legion', short: 'INJ', color: '#7C3AED', motto: 'Chaos Reigns', aiStyle: 'aggressive', aiManager: 'Amanda Waller', homeRegions: ['Villains'], preferredTypes: ['Villain', 'Tech'] },
  ],
  pots: [
    { id: 'd1', name: 'Pot 1 · Justice League Trinity & Core', subtitle: 'Franchise cornerstones' },
    { id: 'd2', name: 'Pot 2 · Speedsters & Lantern Corps', subtitle: 'Cosmic velocity & willpower' },
    { id: 'd3', name: 'Pot 3 · Gotham Family & Vigilantes', subtitle: 'Master detectives & fighters' },
    { id: 'd4', name: 'Pot 4 · Mystic & Titans Icons', subtitle: 'Arcane & young prodigies' },
    { id: 'd5', name: 'Pot 5 · God-Tier & New Gods', subtitle: 'Counts toward God-Tier Cap' },
    { id: 'd6', name: 'Pot 6 · Iconic Supervillains', subtitle: 'Arch-nemeses & masterminds' },
  ],
  pool: [
    // Pot 1
    item(2001, 'Superman', ['Kryptonian', 'Hero'], 'Powerhouse', 'Metropolis', 'd1', 3.0, [150, 155, 145, 115, 135, 145], 'Yellow Sun Battery', 'Infinite Mass Punch', true),
    item(2002, 'Batman', ['Stealth', 'Gadget'], 'Strategist', 'Gotham', 'd1', 2.5, [90, 100, 110, 160, 95, 110], 'Contingency Protocol', 'Hellbat Armor'),
    item(2003, 'Wonder Woman', ['Warrior', 'Magic'], 'Powerhouse', 'Themyscira', 'd1', 2.5, [130, 140, 130, 110, 115, 125], 'Godkiller Heritage', 'Bracelet Shockwave', true),
    item(2004, 'Aquaman', ['Water', 'Warrior'], 'Powerhouse', 'Atlantis', 'd1', 1.5, [120, 125, 115, 100, 105, 100], 'King of Atlantis', 'Trident of Poseidon'),
    item(2005, 'Cyborg', ['Tech', 'Hero'], 'Strategist', 'Titans', 'd1', 1.5, [105, 105, 120, 140, 125, 100], 'Mother Box Core', 'Boom Tube Cannon'),
    item(2006, 'Martian Manhunter', ['Cosmic', 'Magic'], 'Powerhouse', 'Metropolis', 'd1', 2.0, [130, 125, 120, 130, 130, 120], 'Density & Telepathy', 'Martian Vision', true),
    item(2007, 'Shazam', ['Magic', 'Energy'], 'Powerhouse', 'Themyscira', 'd1', 2.0, [125, 135, 120, 100, 130, 125], 'Power of Six Gods', 'Living Lightning'),
    item(2008, 'Supergirl', ['Kryptonian', 'Hero'], 'Powerhouse', 'Metropolis', 'd1', 2.0, [130, 140, 125, 105, 130, 140], 'Solar Flare', 'Heat Vision Sweep'),

    // Pot 2
    item(2009, 'The Flash (Barry)', ['Speed', 'Energy'], 'Speedster', 'SpeedForce', 'd2', 2.5, [90, 100, 85, 130, 130, 160], 'Speed Force Conduit', 'Flashpoint Dash', true),
    item(2010, 'Wally West', ['Speed', 'Hero'], 'Speedster', 'SpeedForce', 'd2', 2.5, [92, 105, 85, 115, 135, 160], 'Fastest Alive', 'Speed Steal', true),
    item(2011, 'Green Lantern (Hal)', ['Cosmic', 'Energy'], 'Powerhouse', 'Cosmic', 'd2', 2.0, [105, 110, 125, 115, 145, 120], 'Unbreakable Will', 'Emerald Construct'),
    item(2012, 'John Stewart', ['Cosmic', 'Gadget'], 'Strategist', 'Cosmic', 'd2', 1.5, [105, 105, 130, 130, 140, 110], 'Architect Ring', 'Precision Fortress'),
    item(2013, 'Blue Beetle', ['Tech', 'Cosmic'], 'Strategist', 'Titans', 'd2', 1.0, [95, 105, 115, 115, 120, 105], 'Reach Scarab', 'Plasma Cannon'),
    item(2014, 'Booster Gold', ['Tech', 'Hero'], 'Strategist', 'Metropolis', 'd2', 0.75, [85, 85, 105, 105, 105, 95], '25th Century Tech', 'Force Field'),
    item(2015, 'Hawkgirl', ['Warrior', 'Weapon'], 'Powerhouse', 'Themyscira', 'd2', 1.0, [100, 120, 105, 95, 105, 115], 'Nth Metal Mace', 'Sky Dive Smash'),
    item(2016, 'Green Arrow', ['Gadget', 'Stealth'], 'Strategist', 'Gotham', 'd2', 0.75, [80, 95, 80, 115, 85, 105], 'Master Archer', 'Boxing Glove Arrow'),

    // Pot 3: Gotham
    item(2017, 'Nightwing', ['Agility', 'Stealth'], 'Strategist', 'Gotham', 'd3', 1.5, [90, 110, 95, 125, 80, 125], 'Acrobatic Leader', 'Escrima Shock'),
    item(2018, 'Red Hood', ['Gadget', 'Stealth'], 'Strategist', 'Gotham', 'd3', 1.0, [95, 115, 100, 115, 85, 105], 'All-Blades', 'Dual Precision'),
    item(2019, 'Batgirl', ['Gadget', 'Stealth'], 'Strategist', 'Gotham', 'd3', 1.0, [82, 95, 90, 140, 85, 115], 'Oracle Intel', 'Sonic Batarang'),
    item(2020, 'Catwoman', ['Stealth', 'Agility'], 'Speedster', 'Gotham', 'd3', 0.75, [80, 95, 80, 115, 70, 125], 'Master Thief', 'Whip Snare'),
    item(2021, 'Damian Wayne', ['Stealth', 'Warrior'], 'Speedster', 'Gotham', 'd3', 0.75, [78, 105, 85, 115, 70, 115], 'League Trained', 'Katana Counter'),
    item(2022, 'Robin (Tim)', ['Gadget', 'Stealth'], 'Strategist', 'Titans', 'd3', 0.75, [78, 90, 85, 145, 75, 105], 'World\'s Detective', 'Bo Staff Combo'),
    item(2023, 'Huntress', ['Stealth', 'Gadget'], 'Strategist', 'Gotham', 'd3', 0.5, [78, 95, 80, 100, 80, 105], 'Crossbow Expert', 'Bolt Ambush'),
    item(2024, 'Azrael', ['Warrior', 'Stealth'], 'Powerhouse', 'Gotham', 'd3', 0.75, [95, 115, 115, 90, 85, 100], 'Suit of Sorrows', 'Flaming Blade'),

    // Pot 4: Mystic & Titans
    item(2025, 'Raven', ['Magic', 'Cosmic'], 'Mystic', 'Titans', 'd4', 2.0, [95, 85, 100, 125, 155, 105], 'Daughter of Trigon', 'Soul Self'),
    item(2026, 'John Constantine', ['Magic', 'Stealth'], 'Mystic', 'Themyscira', 'd4', 1.5, [80, 75, 85, 155, 140, 85], 'Hellblazer', 'Demon Bargain'),
    item(2027, 'Zatanna', ['Magic', 'Hero'], 'Mystic', 'Titans', 'd4', 1.5, [82, 75, 85, 130, 150, 95], 'Homo Magi', 'Backward Spell'),
    item(2028, 'Starfire', ['Cosmic', 'Energy'], 'Mystic', 'Titans', 'd4', 1.5, [110, 115, 100, 95, 135, 120], 'Tamaranean Starbolts', 'Solar Nova'),
    item(2029, 'Beast Boy', ['Agility', 'Hero'], 'Speedster', 'Titans', 'd4', 1.0, [100, 110, 95, 95, 85, 115], 'Animal Morph', 'T-Rex Rampage'),
    item(2030, 'Swamp Thing', ['Magic', 'Water'], 'Mystic', 'Atlantis', 'd4', 1.5, [145, 120, 135, 110, 135, 70], 'Avatar of the Green', 'Nature\'s Wrath'),
    item(2031, 'Etrigan', ['Magic', 'Warrior'], 'Mystic', 'Themyscira', 'd4', 1.0, [120, 130, 115, 95, 125, 90], 'Demon Rhymer', 'Hellfire Breath'),
    item(2032, 'Mera', ['Water', 'Magic'], 'Mystic', 'Atlantis', 'd4', 1.5, [100, 105, 110, 115, 140, 105], 'Hydrokinesis', 'Tidal Crush'),

    // Pot 5: God-Tier Legends
    item(2033, 'Doctor Fate', ['Magic', 'Cosmic'], 'Mystic', 'Themyscira', 'd5', 2.5, [110, 95, 125, 145, 160, 105], 'Helmet of Nabu', 'Ankh Judgment', true),
    item(2034, 'Darkseid', ['Villain', 'Cosmic'], 'Villain', 'Villains', 'd5', 3.0, [150, 155, 145, 135, 150, 90], 'Anti-Life Seeker', 'Omega Beams', true),
    item(2035, 'Black Adam', ['Magic', 'Villain'], 'Powerhouse', 'Themyscira', 'd5', 2.5, [130, 145, 130, 110, 135, 125], 'Egyptian Pantheon', 'Shazam Thunder', true),
    item(2036, 'Orion', ['Cosmic', 'Warrior'], 'Powerhouse', 'Cosmic', 'd5', 2.0, [125, 135, 125, 100, 130, 115], 'Astro-Force', 'New God Fury', true),
    item(2037, 'Spectre', ['Magic', 'Cosmic'], 'Mystic', 'Cosmic', 'd5', 3.0, [140, 130, 135, 135, 160, 110], 'Spirit of Vengeance', 'Divine Judgment', true),
    item(2038, 'General Zod', ['Kryptonian', 'Villain'], 'Villain', 'Metropolis', 'd5', 2.0, [135, 145, 130, 115, 125, 135], 'Military Tactician', 'Kneel Before Zod', true),

    // Pot 6: Supervillains
    item(2039, 'The Joker', ['Villain', 'Gadget'], 'Villain', 'Gotham', 'd6', 2.0, [85, 90, 80, 150, 100, 100], 'Agent of Chaos', 'Joker Venom'),
    item(2040, 'Lex Luthor', ['Villain', 'Tech'], 'Villain', 'Metropolis', 'd6', 2.0, [95, 95, 125, 160, 130, 90], 'Warsuit MK-IX', 'Kryptonite Beam'),
    item(2041, 'Deathstroke', ['Villain', 'Stealth'], 'Villain', 'Titans', 'd6', 1.5, [110, 125, 120, 135, 90, 120], '90% Brain Capacity', 'Promethium Blade'),
    item(2042, 'Reverse-Flash', ['Villain', 'Speed'], 'Villain', 'SpeedForce', 'd6', 2.5, [95, 110, 90, 140, 130, 160], 'Negative Speed Force', 'Living Paradox', true),
    item(2043, 'Brainiac', ['Villain', 'Cosmic'], 'Villain', 'Metropolis', 'd6', 2.5, [120, 115, 135, 160, 140, 95], '12th-Level Intellect', 'Skull Ship Beam', true),
    item(2044, 'Sinestro', ['Villain', 'Cosmic'], 'Villain', 'Cosmic', 'd6', 1.5, [105, 110, 120, 130, 140, 115], 'Yellow Ring of Fear', 'Fear Construct'),
    item(2045, 'Harley Quinn', ['Villain', 'Agility'], 'Villain', 'Gotham', 'd6', 1.0, [85, 105, 85, 105, 75, 115], 'Unpredictable Wildcard', 'Giant Mallet'),
    item(2046, 'Bane', ['Villain', 'Warrior'], 'Villain', 'Gotham', 'd6', 1.0, [125, 135, 120, 120, 65, 80], 'Venom Super-Serum', 'Backbreaker'),
    item(2047, 'Black Manta', ['Villain', 'Tech'], 'Villain', 'Atlantis', 'd6', 1.0, [100, 110, 115, 120, 120, 95], 'Atlantean Hunter', 'Optic Laser'),
    item(2048, 'Doomsday', ['Villain', 'Kryptonian'], 'Villain', 'Villains', 'd6', 2.5, [155, 155, 150, 50, 100, 100], 'Adaptive Evolution', 'Extinction Smash', true),
  ],
};

// ==========================================
// 3. BEN 10 UNIVERSE
// ==========================================
export const BEN10_DATA = {
  id: 'ben10',
  name: 'Ben 10',
  icon: '⌚',
  tagline: 'Omnitrix Aliens, Villains & Plumber Tech',
  capLabel: 'Cosmic',
  statLabels: ['DUR', 'STR', 'DEF', 'INT', 'NRG', 'SPD'],
  metaLabels: ['Planet / Tech', 'Signature Power'],
  roles: ['Brawler', 'Elemental', 'Speedster', 'Tech', 'Cosmic'],
  franchises: [
    { id: 'classic', name: 'Original 10 Heroes', short: 'ORG', color: '#16A34A', motto: 'It Started When an Alien Device', aiStyle: 'balanced', aiManager: 'Grandpa Max', homeRegions: ['Classic'], preferredTypes: ['Alien', 'Elemental'] },
    { id: 'alienforce', name: 'Alien Force Squad', short: 'AFS', color: '#0284C7', motto: 'Recalibrated Power', aiStyle: 'synergy', aiManager: 'Gwen Tennyson', homeRegions: ['AlienForce'], preferredTypes: ['Elemental', 'Energy'] },
    { id: 'ultimate', name: 'Ultimate Matrix', short: 'ULT', color: '#DC2626', motto: 'Evolution Unleashed', aiStyle: 'aggressive', aiManager: 'Albedo', homeRegions: ['Ultimate'], preferredTypes: ['Brawler', 'Cosmic'] },
    { id: 'omniverse', name: 'Omniverse Stars', short: 'OMN', color: '#65A30D', motto: 'Multiverse Guardians', aiStyle: 'speedster', aiManager: 'Rook Blonko', homeRegions: ['Omniverse'], preferredTypes: ['Tech', 'Speed'] },
    { id: 'galvan', name: 'Galvan Tech Core', short: 'GLV', color: '#6366F1', motto: 'Genius Beyond Measure', aiStyle: 'moneyball', aiManager: 'Azmuth', homeRegions: ['Tech'], preferredTypes: ['Tech', 'Gadget'] },
    { id: 'anur', name: 'Anur Phantoms', short: 'ANR', color: '#7C3AED', motto: 'Terrors of the Dark', aiStyle: 'bulky', aiManager: 'Zs\'Skayr', homeRegions: ['Anur'], preferredTypes: ['Stealth', 'Energy'] },
    { id: 'celestial', name: 'Forge of Creation', short: 'FRG', color: '#0F172A', motto: 'Beyond Space & Time', aiStyle: 'starHunter', aiManager: 'Professor Paradox', homeRegions: ['Cosmic'], preferredTypes: ['Cosmic', 'Time'] },
    { id: 'nullvoid', name: 'Null Void Syndicate', short: 'NVS', color: '#EA580C', motto: 'Conquerors of Galaxies', aiStyle: 'aggressive', aiManager: 'Vilgax', homeRegions: ['Villains'], preferredTypes: ['Villain', 'Brawler'] },
  ],
  pots: [
    { id: 'b1', name: 'Pot 1 · Classic Omnitrix Icons', subtitle: 'Original 10 fan favorites' },
    { id: 'b2', name: 'Pot 2 · Alien Force & Ultimate Stars', subtitle: 'Next-gen transformations' },
    { id: 'b3', name: 'Pot 3 · Cosmic & Celestial Legends', subtitle: 'Counts toward Cosmic Cap' },
    { id: 'b4', name: 'Pot 4 · Tech, Speed & Elemental', subtitle: 'Utility & fast finishers' },
    { id: 'b5', name: 'Pot 5 · Omniverse & Anur Specials', subtitle: 'Unique powerhouses' },
    { id: 'b6', name: 'Pot 6 · Villains, Heroes & Gear', subtitle: 'Omnitrix wielders & foes' },
  ],
  pool: [
    // Pot 1
    item(3001, 'Heatblast', ['Elemental', 'Alien'], 'Elemental', 'Classic', 'b1', 1.5, [95, 105, 95, 95, 135, 105], 'Pyronite', 'Supernova Flame'),
    item(3002, 'Four Arms', ['Brawler', 'Alien'], 'Brawler', 'Classic', 'b1', 1.5, [120, 145, 120, 70, 60, 80], 'Tetramand', 'Four-Hand Shockwave'),
    item(3003, 'XLR8', ['Speed', 'Alien'], 'Speedster', 'Classic', 'b1', 1.5, [80, 95, 75, 100, 85, 155], 'Kineceleran', 'Friction Tornado'),
    item(3004, 'Diamondhead', ['Brawler', 'Crystal'], 'Brawler', 'Classic', 'b1', 2.0, [125, 120, 145, 95, 115, 85], 'Petrosapien', 'Crystal Shard Storm'),
    item(3005, 'Upgrade', ['Tech', 'Alien'], 'Tech', 'Classic', 'b1', 1.5, [90, 90, 105, 135, 125, 100], 'Galvanic Mechamorph', 'Tech Assimilation'),
    item(3006, 'Cannonbolt', ['Brawler', 'Armor'], 'Brawler', 'Classic', 'b1', 1.0, [115, 115, 140, 75, 65, 115], 'Arburian Pelarota', 'Ricochet Roll'),
    item(3007, 'Wildmutt', ['Stealth', 'Brawler'], 'Speedster', 'Classic', 'b1', 0.75, [95, 115, 90, 85, 50, 115], 'Vulpimancer', 'Sensory Hunt'),
    item(3008, 'Grey Matter', ['Tech', 'Genius'], 'Tech', 'Tech', 'b1', 0.75, [45, 45, 55, 160, 70, 105], 'Galvan', 'Instant Hack'),

    // Pot 2
    item(3009, 'Swampfire', ['Elemental', 'Regen'], 'Elemental', 'AlienForce', 'b2', 2.0, [130, 115, 110, 95, 130, 90], 'Methanosian', 'Methane Flare'),
    item(3010, 'Big Chill', ['Elemental', 'Stealth'], 'Elemental', 'AlienForce', 'b2', 2.0, [100, 95, 105, 105, 135, 115], 'Necrofriggian', 'Absolute Zero Breath'),
    item(3011, 'Humungousaur', ['Brawler', 'Armor'], 'Brawler', 'AlienForce', 'b2', 2.0, [140, 150, 130, 70, 65, 75], 'Vaxasaurian', '60-Foot Slam'),
    item(3012, 'Echo Echo', ['Sound', 'Alien'], 'Tech', 'AlienForce', 'b2', 1.5, [75, 80, 80, 110, 135, 105], 'Sonorosian', 'Wall of Sound'),
    item(3013, 'Chromastone', ['Energy', 'Crystal'], 'Elemental', 'AlienForce', 'b2', 2.0, [120, 110, 130, 100, 145, 95], 'Crystalsapien', 'Ultraviolet Beam'),
    item(3014, 'Jetray', ['Speed', 'Energy'], 'Speedster', 'AlienForce', 'b2', 1.5, [90, 90, 85, 95, 125, 155], 'Aerophibian', 'Hyperspace Neuroshock'),
    item(3015, 'Rath', ['Brawler', 'Alien'], 'Brawler', 'AlienForce', 'b2', 1.0, [115, 135, 110, 60, 60, 105], 'Appoplexian', 'Let Me Tell Ya Something'),
    item(3016, 'Ultimate Humungousaur', ['Brawler', 'Tech'], 'Brawler', 'Ultimate', 'b2', 2.5, [145, 155, 145, 75, 125, 75], 'Evolved Vaxasaurian', 'Bio-Missile Barrage', true),

    // Pot 3: Cosmic Legends
    item(3017, 'Alien X', ['Cosmic', 'Time'], 'Cosmic', 'Cosmic', 'b3', 3.0, [160, 155, 155, 155, 160, 145], 'Celestialsapien', 'Universe Recreation', true),
    item(3018, 'Way Big', ['Cosmic', 'Brawler'], 'Cosmic', 'Cosmic', 'b3', 2.5, [150, 155, 140, 90, 145, 95], 'To\'kustar', 'Cosmic Ray', true),
    item(3019, 'Atomix', ['Cosmic', 'Energy'], 'Cosmic', 'Omniverse', 'b3', 2.5, [135, 140, 130, 105, 155, 110], 'Nuclear Fusion', 'Nuclear Winner', true),
    item(3020, 'Clockwork', ['Time', 'Tech'], 'Cosmic', 'Cosmic', 'b3', 2.5, [100, 85, 115, 135, 155, 95], 'Chronosapien', 'Time Ray Reverse', true),
    item(3021, 'Feedback', ['Energy', 'Speed'], 'Elemental', 'Omniverse', 'b3', 2.0, [105, 110, 105, 105, 155, 120], 'Conductoid', 'Big Bang Absorb', true),
    item(3022, 'Gravattack', ['Cosmic', 'Armor'], 'Cosmic', 'Omniverse', 'b3', 2.0, [130, 125, 135, 95, 145, 75], 'Galilean', 'Black Hole Orbit'),

    // Pot 4: Tech & Elemental
    item(3023, 'Brainstorm', ['Tech', 'Energy'], 'Tech', 'AlienForce', 'b4', 1.5, [85, 80, 110, 155, 130, 85], 'Cerebrocrustacean', 'Electromagnetic Storm'),
    item(3024, 'NRG', ['Energy', 'Armor'], 'Elemental', 'Ultimate', 'b4', 1.5, [120, 110, 145, 95, 145, 80], 'Prypiatosian-B', 'Radiation Meltdown'),
    item(3025, 'Water Hazard', ['Elemental', 'Armor'], 'Elemental', 'Ultimate', 'b4', 1.0, [105, 100, 125, 95, 115, 90], 'Orishan', 'Hydro Whip'),
    item(3026, 'Armodrillo', ['Brawler', 'Tech'], 'Brawler', 'Ultimate', 'b4', 1.0, [115, 135, 130, 75, 75, 70], 'Talpaedan', 'Quake Jackhammer'),
    item(3027, 'Fasttrack', ['Speed', 'Alien'], 'Speedster', 'Ultimate', 'b4', 0.75, [85, 100, 80, 90, 75, 145], 'Citrakayah', 'Sonic Dash'),
    item(3028, 'Juryrigg', ['Tech', 'Speed'], 'Tech', 'Omniverse', 'b4', 0.5, [65, 75, 70, 145, 80, 120], 'Planchaküle', 'Instant Overhaul'),
    item(3029, 'Ampfibian', ['Energy', 'Stealth'], 'Elemental', 'Ultimate', 'b4', 1.0, [85, 85, 90, 110, 135, 115], 'Amperi', 'Bio-Electric Phase'),
    item(3030, 'Lodestar', ['Energy', 'Armor'], 'Tech', 'AlienForce', 'b4', 1.0, [95, 95, 120, 105, 130, 85], 'Biosovortian', 'Magnetic Pulse'),

    // Pot 5: Omniverse & Anur
    item(3031, 'Ghostfreak', ['Stealth', 'Anur'], 'Elemental', 'Anur', 'b5', 1.5, [95, 100, 95, 110, 130, 115], 'Ectonurite', 'Possession Shadow'),
    item(3032, 'Whampire', ['Stealth', 'Anur'], 'Speedster', 'Anur', 'b5', 1.0, [95, 110, 95, 100, 115, 120], 'Vladat', 'Corruptura Hypnosis'),
    item(3033, 'Frankenstrike', ['Energy', 'Anur'], 'Brawler', 'Anur', 'b5', 1.0, [115, 125, 115, 105, 120, 80], 'Transylian', 'Tesla Coil Slam'),
    item(3034, 'Astrodactyl', ['Speed', 'Energy'], 'Speedster', 'Omniverse', 'b5', 1.0, [85, 100, 85, 90, 120, 135], 'Star-Jet', 'Plasma Whip'),
    item(3035, 'Shocksquatch', ['Brawler', 'Energy'], 'Brawler', 'Omniverse', 'b5', 1.0, [115, 130, 110, 80, 120, 95], 'Gimlinopithecus', 'Thunder Knuckle'),
    item(3036, 'Kickin Hawk', ['Brawler', 'Speed'], 'Brawler', 'Omniverse', 'b5', 0.75, [90, 125, 90, 90, 60, 125], 'Martial Master', 'Talon Fury'),
    item(3037, 'Gutrot', ['Tech', 'Elemental'], 'Tech', 'Omniverse', 'b5', 0.75, [95, 85, 105, 135, 120, 75], 'Walking Lab', 'Custom Gas Cloud'),
    item(3038, 'Bloxx', ['Armor', 'Brawler'], 'Brawler', 'Omniverse', 'b5', 0.75, [115, 110, 130, 85, 70, 80], 'Segmentasapien', 'Fortress Morph'),

    // Pot 6: Wielders, Villains & Gear
    item(3039, 'Ben 10,000', ['Hero', 'Tech'], 'Cosmic', 'Classic', 'b6', 2.5, [120, 125, 125, 145, 140, 125], 'Biomnitrix Fusion', 'Atomic-X Strike', true),
    item(3040, 'Gwen Tennyson', ['Magic', 'Energy'], 'Elemental', 'AlienForce', 'b6', 2.0, [95, 85, 105, 140, 150, 105], 'Anodite Mana', 'Mana Shield & Blast'),
    item(3041, 'Kevin Levin', ['Brawler', 'Armor'], 'Brawler', 'AlienForce', 'b6', 1.5, [120, 130, 130, 105, 100, 95], 'Matter Absorption', 'Osmosian Smash'),
    item(3042, 'Vilgax', ['Villain', 'Brawler'], 'Brawler', 'Villains', 'b6', 2.5, [145, 150, 140, 125, 120, 90], 'Chimera Sui Generis', 'Malgax Strike', true),
    item(3043, 'Malware', ['Villain', 'Tech'], 'Tech', 'Villains', 'b6', 2.0, [125, 125, 125, 135, 140, 95], 'Corrupted Mechamorph', 'Tachyon Cannon'),
    item(3044, 'Ascalon Sword', ['Tech', 'Cosmic'], 'Cosmic', 'Tech', 'b6', 2.5, [110, 145, 135, 110, 150, 105], 'Azmuth\'s Weapon', 'Reality Cut', true),
    item(3045, 'Rook Blonko', ['Tech', 'Hero'], 'Tech', 'Omniverse', 'b6', 1.0, [95, 105, 100, 125, 105, 110], 'Proto-Tool Master', 'Magister Tactics'),
    item(3046, 'Charmcaster', ['Villain', 'Magic'], 'Elemental', 'Villains', 'b6', 1.0, [85, 80, 90, 125, 140, 95], 'Ledgerdomain Magic', 'Alpha Rune'),
    item(3047, 'Eon', ['Villain', 'Time'], 'Cosmic', 'Villains', 'b6', 1.5, [95, 100, 100, 135, 140, 100], 'Chronian Warlord', 'Age Dust'),
    item(3048, 'Aggregor', ['Villain', 'Cosmic'], 'Brawler', 'Villains', 'b6', 2.0, [130, 135, 130, 115, 135, 95], 'Ultimate Osmosian', 'Andromeda Merge'),
  ],
};

// ==========================================
// 4. TELUGU TFI (Heroes, Heroines, Directors, Music)
// ==========================================
export const TFI_DATA = {
  id: 'tfi',
  name: 'Telugu TFI',
  icon: '🎬',
  tagline: 'Heroes, Heroines, Directors & Music Maestros',
  capLabel: 'Pan-Ind',
  statLabels: ['BOX', 'ACT', 'FAN', 'CRFT', 'MUS', 'HYP'],
  metaLabels: ['Signature Craft', 'Iconic Blockbuster'],
  roles: ['Hero', 'Heroine', 'Director', 'Music Dir', 'Icon'],
  franchises: [
    { id: 'rebel', name: 'Rebelwood Kings', short: 'RBL', color: '#DC2626', motto: 'Pan-India Box Office', aiStyle: 'starHunter', aiManager: 'UV Creations', homeRegions: ['Mass'], preferredTypes: ['Pan-India', 'Mass'] },
    { id: 'mega', name: 'Mega Powerhouse', short: 'MGA', color: '#EA580C', motto: 'Unmatched Mass Grace', aiStyle: 'aggressive', aiManager: 'Geetha Arts', homeRegions: ['Mega'], preferredTypes: ['Mass', 'Dance'] },
    { id: 'super', name: 'Superstar Studio', short: 'SPR', color: '#0284C7', motto: 'Class Meets Mass', aiStyle: 'balanced', aiManager: 'GMB Banner', homeRegions: ['Class'], preferredTypes: ['Class', 'Hero'] },
    { id: 'iconstar', name: 'Icon Star Army', short: 'ICN', color: '#7C3AED', motto: 'Thaggede Le', aiStyle: 'speedster', aiManager: 'Mythri Makers', homeRegions: ['Stylish'], preferredTypes: ['Stylish', 'Dance'] },
    { id: 'nandamuri', name: 'Tarak & Roar XI', short: 'TRK', color: '#D97706', motto: 'Acting Powerhouse', aiStyle: 'bulky', aiManager: 'NTR Arts', homeRegions: ['Roar'], preferredTypes: ['Acting', 'Mass'] },
    { id: 'natural', name: 'Natural Cinema', short: 'NAT', color: '#16A34A', motto: 'Content is King', aiStyle: 'moneyball', aiManager: 'Swapna Cinema', homeRegions: ['Craft'], preferredTypes: ['Class', 'Acting'] },
    { id: 'guild', name: 'Blockbuster Guild', short: 'DIR', color: '#4F46E5', motto: 'Visionaries of Screen', aiStyle: 'synergy', aiManager: 'Haarika Guild', homeRegions: ['Directors'], preferredTypes: ['Director', 'Story'] },
    { id: 'melody', name: 'Melody Maestros', short: 'MUS', color: '#DB2777', motto: 'Chartbusters Forever', aiStyle: 'synergy', aiManager: 'Aditya Music', homeRegions: ['Music'], preferredTypes: ['Music', 'BGM'] },
  ],
  pots: [
    { id: 't1', name: 'Pot 1 · Tier-1 Superstars', subtitle: 'Counts toward Pan-India Star Cap' },
    { id: 't2', name: 'Pot 2 · Leading Heroines', subtitle: 'Star power & screen grace' },
    { id: 't3', name: 'Pot 3 · Visionary Directors', subtitle: 'Architects of ₹500 Cr+ hits' },
    { id: 't4', name: 'Pot 4 · Music Directors', subtitle: 'Chartbusters & thunderous BGM' },
    { id: 't5', name: 'Pot 5 · Next-Gen & Versatile Heroes', subtitle: 'High ROI & cult hits' },
    { id: 't6', name: 'Pot 6 · Antagonists, Icons & Performers', subtitle: 'Scene-stealers & legends' },
  ],
  pool: [
    // Pot 1: Superstars
    item(4001, 'Prabhas', ['Pan-India', 'Mass'], 'Hero', 'Mass', 't1', 3.0, [155, 130, 155, 120, 110, 155], 'Box-Office Emperor', 'Baahubali & Kalki', true),
    item(4002, 'Allu Arjun', ['Pan-India', 'Stylish'], 'Hero', 'Stylish', 't1', 3.0, [150, 140, 155, 125, 130, 155], 'Icon Star Swag', 'Pushpa Rule', true),
    item(4003, 'Jr NTR', ['Pan-India', 'Acting'], 'Hero', 'Roar', 't1', 2.5, [145, 155, 150, 125, 120, 145], 'Single-Take Dynamo', 'RRR & Devara', true),
    item(4004, 'Ram Charan', ['Pan-India', 'Mega'], 'Hero', 'Mega', 't1', 2.5, [145, 145, 145, 125, 120, 145], 'Global Star', 'Rangasthalam & RRR', true),
    item(4005, 'Mahesh Babu', ['Class', 'Mass'], 'Hero', 'Class', 't1', 2.5, [140, 135, 155, 125, 115, 150], 'Superstar Screen Presence', 'Pokiri & SSMB29', true),
    item(4006, 'Pawan Kalyan', ['Mass', 'Cult'], 'Hero', 'Mega', 't1', 2.5, [135, 125, 160, 115, 110, 150], 'Power Star Craze', 'Gabbar Singh & OG', true),
    item(4007, 'Chiranjeevi', ['Mega', 'Dance'], 'Hero', 'Mega', 't1', 2.0, [135, 145, 150, 125, 120, 135], 'Megastar Legacy', 'Indra & Khaidi'),
    item(4008, 'Balakrishna', ['Mass', 'Roar'], 'Hero', 'Roar', 't1', 1.5, [125, 125, 140, 110, 105, 135], 'Nata Simham', 'Akhanda & Legend'),

    // Pot 2: Heroines
    item(4009, 'Anushka Shetty', ['Pan-India', 'Acting'], 'Heroine', 'Mass', 't2', 2.0, [130, 145, 140, 125, 110, 130], 'Royal Command', 'Arundhati & Devasena'),
    item(4010, 'Samantha', ['Class', 'Acting'], 'Heroine', 'Class', 't2', 2.0, [125, 145, 145, 125, 115, 135], 'Pan-India Queen', 'Eega & Majili'),
    item(4011, 'Rashmika Mandanna', ['Pan-India', 'Charm'], 'Heroine', 'Stylish', 't2', 2.0, [140, 125, 140, 115, 120, 140], 'National Crush', 'Geetha Govindam & Pushpa'),
    item(4012, 'Sai Pallavi', ['Acting', 'Dance'], 'Heroine', 'Craft', 't2', 2.0, [120, 155, 145, 130, 125, 130], 'Natural Performer', 'Fidaa & Shyam Singha Roy'),
    item(4013, 'Keerthy Suresh', ['Acting', 'Class'], 'Heroine', 'Craft', 't2', 1.5, [115, 155, 130, 130, 110, 120], 'National Award Winner', 'Mahanati'),
    item(4014, 'Pooja Hegde', ['Class', 'Dance'], 'Heroine', 'Class', 't2', 1.5, [125, 115, 130, 115, 120, 125], 'Glamour & Grace', 'Ala Vaikunthapurramuloo'),
    item(4015, 'Sreeleela', ['Dance', 'Mass'], 'Heroine', 'Mega', 't2', 1.0, [110, 110, 125, 105, 125, 130], 'Lightning Dancer', 'Dhamaka & Guntur Kaaram'),
    item(4016, 'Mrunal Thakur', ['Class', 'Acting'], 'Heroine', 'Craft', 't2', 1.5, [120, 145, 135, 125, 115, 130], 'Emotive Powerhouse', 'Sita Ramam & Hi Nanna'),

    // Pot 3: Directors
    item(4017, 'SS Rajamouli', ['Director', 'Pan-India'], 'Director', 'Directors', 't3', 3.0, [160, 130, 160, 160, 130, 160], 'Architect of Epics', 'Baahubali & RRR', true),
    item(4018, 'Sukumar', ['Director', 'Story'], 'Director', 'Directors', 't3', 2.5, [145, 135, 145, 155, 125, 150], 'Master of Detail', 'Rangasthalam & Pushpa', true),
    item(4019, 'Trivikram Srinivas', ['Director', 'Class'], 'Director', 'Directors', 't3', 2.0, [130, 125, 140, 150, 120, 135], 'Wizard of Words', 'Athadu & AVPL'),
    item(4020, 'Nag Ashwin', ['Director', 'Pan-India'], 'Director', 'Directors', 't3', 2.0, [145, 130, 135, 155, 120, 145], 'Sci-Fi Visionary', 'Mahanati & Kalki 2898 AD'),
    item(4021, 'Sandeep Reddy Vanga', ['Director', 'Mass'], 'Director', 'Directors', 't3', 2.5, [150, 135, 150, 145, 135, 155], 'Unfiltered Intensity', 'Arjun Reddy & Animal', true),
    item(4022, 'Prashanth Neel', ['Director', 'Mass'], 'Director', 'Directors', 't3', 2.5, [155, 125, 145, 145, 130, 150], 'Dark Elevation King', 'KGF & Salaar', true),
    item(4023, 'Koratala Siva', ['Director', 'Mass'], 'Director', 'Directors', 't3', 1.5, [130, 115, 125, 135, 115, 125], 'Social Mass Drama', 'Mirchi & Devara'),
    item(4024, 'Sekhar Kammula', ['Director', 'Class'], 'Director', 'Craft', 't3', 1.0, [110, 130, 125, 145, 130, 115], 'Soulful Storytelling', 'Anand & Fidaa'),

    // Pot 4: Music Directors
    item(4025, 'MM Keeravani', ['Music', 'BGM'], 'Music Dir', 'Music', 't4', 2.5, [135, 120, 140, 155, 160, 145], 'Oscar Winner', 'Naatu Naatu & Baahubali', true),
    item(4026, 'Devi Sri Prasad', ['Music', 'Dance'], 'Music Dir', 'Music', 't4', 2.0, [135, 115, 145, 140, 155, 140], 'Rockstar DSP', 'Pushpa & Rangasthalam'),
    item(4027, 'Thaman S', ['Music', 'BGM'], 'Music Dir', 'Music', 't4', 2.0, [130, 115, 140, 135, 155, 140], 'Thunderous BGM', 'AVPL & Akhanda'),
    item(4028, 'Anirudh Ravichander', ['Music', 'BGM'], 'Music Dir', 'Music', 't4', 2.5, [145, 120, 155, 145, 160, 155], 'Hook-Step Machine', 'Jersey & Devara', true),
    item(4029, 'Mani Sharma', ['Music', 'BGM'], 'Music Dir', 'Music', 't4', 1.5, [115, 110, 130, 145, 155, 120], 'Melody Brahma', 'Indra & Pokiri'),
    item(4030, 'Mickey J Meyer', ['Music', 'Class'], 'Music Dir', 'Music', 't4', 0.75, [100, 105, 115, 130, 140, 105], 'Soothing Melodies', 'Happy Days & Mahanati'),
    item(4031, 'Hesham Abdul Wahab', ['Music', 'Class'], 'Music Dir', 'Music', 't4', 1.0, [105, 105, 120, 125, 145, 115], 'Fresh Soulful Score', 'Kushi & Hi Nanna'),
    item(4032, 'Bheems Ceciroleo', ['Music', 'Mass'], 'Music Dir', 'Music', 't4', 0.75, [110, 100, 120, 115, 135, 120], 'Mass Folk Beats', 'Dhamaka & Tillu Square'),

    // Pot 5: Versatile & Rising Heroes
    item(4033, 'Nani', ['Class', 'Acting'], 'Hero', 'Craft', 't5', 2.0, [125, 150, 140, 135, 115, 135], 'Natural Star', 'Jersey & Hi Nanna'),
    item(4034, 'Vijay Deverakonda', ['Stylish', 'Mass'], 'Hero', 'Stylish', 't5', 1.5, [115, 130, 135, 115, 110, 130], 'Rowdy Energy', 'Arjun Reddy & Geetha'),
    item(4035, 'Ravi Teja', ['Mass', 'Energy'], 'Hero', 'Mass', 't5', 1.5, [120, 125, 130, 115, 110, 120], 'Mass Maharaja', 'Vikramarkudu & Kick'),
    item(4036, 'Venkatesh', ['Class', 'Acting'], 'Hero', 'Class', 't5', 1.5, [120, 140, 135, 125, 110, 120], 'Victory Family Star', 'Nuvvu Naaku Nachav'),
    item(4037, 'Nagarjuna', ['Class', 'Stylish'], 'Hero', 'Class', 't5', 1.5, [115, 130, 135, 125, 115, 120], 'King of Romance', 'Shiva & Manmadhudu'),
    item(4038, 'Siddhu Jonnalagadda', ['Stylish', 'Comedy'], 'Hero', 'Craft', 't5', 1.0, [110, 125, 125, 120, 105, 120], 'DJ Tillu Swag', 'Tillu Square'),
    item(4039, 'Teja Sajja', ['Pan-India', 'Youth'], 'Hero', 'Craft', 't5', 1.0, [125, 115, 120, 115, 110, 125], 'Superhero Breakout', 'HanuMan'),
    item(4040, 'Adivi Sesh', ['Class', 'Story'], 'Hero', 'Craft', 't5', 1.0, [115, 125, 120, 135, 110, 120], 'Thriller Specialist', 'Goodachari & Major'),

    // Pot 6: Icons, Villains & Performers
    item(4041, 'Rana Daggubati', ['Pan-India', 'Villain'], 'Icon', 'Mass', 't6', 1.5, [125, 135, 130, 125, 105, 125], 'Bhallaladeva', 'Baahubali & Leader'),
    item(4042, 'Fahadh Faasil', ['Acting', 'Villain'], 'Icon', 'Stylish', 't6', 2.0, [120, 155, 135, 135, 110, 130], 'Eyes of Intensity', 'Pushpa (Shekhawat)'),
    item(4043, 'Brahmanandam', ['Comedy', 'Icon'], 'Icon', 'Class', 't6', 1.5, [115, 145, 155, 135, 100, 130], 'King of Comedy', '1000+ Iconic Roles'),
    item(4044, 'Prakash Raj', ['Acting', 'Villain'], 'Icon', 'Roar', 't6', 1.5, [115, 155, 130, 135, 105, 115], 'Versatile Legend', 'Okkadu & Bommarillu'),
    item(4045, 'Jagapathi Babu', ['Villain', 'Class'], 'Icon', 'Roar', 't6', 1.0, [110, 135, 120, 125, 100, 110], 'Menacing Antagonist', 'Legend & Rangasthalam'),
    item(4046, 'Kajal Aggarwal', ['Class', 'Charm'], 'Heroine', 'Mega', 't6', 1.0, [115, 120, 125, 115, 110, 115], 'Evergreen Star', 'Magadheera & Khaidi'),
    item(4047, 'Prashanth Varma', ['Director', 'Mythic'], 'Director', 'Directors', 't6', 1.5, [130, 120, 125, 140, 115, 135], 'PVCU Creator', 'HanuMan'),
    item(4048, 'Kamal Haasan', ['Pan-India', 'Acting'], 'Icon', 'Craft', 't6', 2.5, [135, 160, 145, 150, 120, 140], 'Ulaganayagan', 'Vikram & Kalki', true),
  ],
};

// ==========================================
// 5. PAN INDIA MOVIES
// ==========================================
export const PANINDIA_DATA = {
  id: 'panindia',
  name: 'Pan India Movies',
  icon: '🎟️',
  tagline: 'Blockbuster Indian Cinema Franchises',
  capLabel: '1000Cr',
  statLabels: ['BOX', 'ACT', 'DIR', 'MUS', 'REW', 'HYP'],
  metaLabels: ['Director / Lead', 'Worldwide Gross'],
  roles: ['Action', 'Mythology', 'Sci-Fi', 'Thriller', 'Mass Drama'],
  franchises: [
    { id: 'tolly', name: 'Tollywood Titans', short: 'TLY', color: '#DC2626', motto: 'Home of Indian Epics', aiStyle: 'starHunter', aiManager: 'Arka Media', homeRegions: ['Telugu'], preferredTypes: ['Telugu', 'Mythic'] },
    { id: 'sandal', name: 'Sandalwood Gold', short: 'SND', color: '#D97706', motto: 'Monster Blockbusters', aiStyle: 'aggressive', aiManager: 'Hombale Films', homeRegions: ['Kannada'], preferredTypes: ['Kannada', 'Mass'] },
    { id: 'bolly', name: 'Bollywood Crown', short: 'BLY', color: '#2563EB', motto: 'Global Box Office', aiStyle: 'balanced', aiManager: 'YRF Spy', homeRegions: ['Hindi'], preferredTypes: ['Hindi', 'Action'] },
    { id: 'kolly', name: 'Kollywood Kings', short: 'KLY', color: '#7C3AED', motto: 'Lokesh & Classic Magic', aiStyle: 'synergy', aiManager: 'Sun Pictures', homeRegions: ['Tamil'], preferredTypes: ['Tamil', 'Thriller'] },
    { id: 'mythic', name: 'Mythic Epics', short: 'MYT', color: '#EA580C', motto: 'Legends Reborn', aiStyle: 'bulky', aiManager: 'Mythic Studios', homeRegions: ['Mythic'], preferredTypes: ['Mythic', 'Drama'] },
    { id: 'spyverse', name: 'Action Universe', short: 'ACT', color: '#059669', motto: 'High-Octane Thrills', aiStyle: 'speedster', aiManager: 'Action Guild', homeRegions: ['Action'], preferredTypes: ['Action', 'Sci-Fi'] },
    { id: 'classics', name: 'Evergreen Classics', short: 'CLS', color: '#0891B2', motto: 'Timeless Rewatch Value', aiStyle: 'moneyball', aiManager: 'Cinema Archive', homeRegions: ['Classic'], preferredTypes: ['Drama', 'Classic'] },
    { id: 'sequels', name: 'Sequel Legends', short: 'SEQ', color: '#DB2777', motto: 'Bigger Part Twos', aiStyle: 'aggressive', aiManager: 'Franchise Desk', homeRegions: ['Sequel'], preferredTypes: ['Sequel', 'Mass'] },
  ],
  pots: [
    { id: 'p1', name: 'Pot 1 · ₹1,000 Cr Club & Global Icons', subtitle: 'Counts toward 1000Cr Cap' },
    { id: 'p2', name: 'Pot 2 · Modern Pan-India Juggernauts', subtitle: 'Mass euphoria & records' },
    { id: 'p3', name: 'Pot 3 · Spy & Action Blockbusters', subtitle: 'Adrenaline & elevation' },
    { id: 'p4', name: 'Pot 4 · Mythic, Sci-Fi & Folklore', subtitle: 'Culture-defining cinema' },
    { id: 'p5', name: 'Pot 5 · Thriller & LCU Masterpieces', subtitle: 'Gripping screenplay & BGM' },
    { id: 'p6', name: 'Pot 6 · Cult Hits & Evergreen Pioneers', subtitle: 'High rewatch & ROI picks' },
  ],
  pool: [
    // Pot 1: 1000 Cr Club
    item(5001, 'Baahubali 2', ['Telugu', 'Mythic'], 'Mythology', 'Telugu', 'p1', 3.0, [160, 140, 160, 155, 160, 160], 'SS Rajamouli · Prabhas', '₹1,810 Cr+', true),
    item(5002, 'Dangal', ['Hindi', 'Drama'], 'Mass Drama', 'Hindi', 'p1', 3.0, [160, 155, 150, 130, 155, 150], 'Nitesh Tiwari · Aamir Khan', '₹2,024 Cr+', true),
    item(5003, 'Pushpa 2: The Rule', ['Telugu', 'Mass'], 'Mass Drama', 'Sequel', 'p1', 3.0, [160, 145, 150, 145, 140, 160], 'Sukumar · Allu Arjun', '₹1,800 Cr+', true),
    item(5004, 'RRR', ['Telugu', 'Action'], 'Action', 'Telugu', 'p1', 3.0, [155, 145, 160, 160, 155, 160], 'SS Rajamouli · NTR & RC', '₹1,300 Cr+ (Oscar)', true),
    item(5005, 'KGF: Chapter 2', ['Kannada', 'Mass'], 'Action', 'Kannada', 'p1', 2.5, [155, 135, 150, 150, 145, 155], 'Prashanth Neel · Yash', '₹1,215 Cr+', true),
    item(5006, 'Jawan', ['Hindi', 'Mass'], 'Action', 'Hindi', 'p1', 2.5, [150, 130, 140, 145, 135, 150], 'Atlee · Shah Rukh Khan', '₹1,148 Cr+', true),
    item(5007, 'Kalki 2898 AD', ['Telugu', 'Sci-Fi'], 'Sci-Fi', 'Mythic', 'p1', 2.5, [150, 135, 150, 140, 140, 155], 'Nag Ashwin · Prabhas', '₹1,050 Cr+', true),
    item(5008, 'Pathaan', ['Hindi', 'Action'], 'Action', 'Action', 'p1', 2.5, [145, 125, 135, 135, 130, 145], 'Siddharth Anand · SRK', '₹1,050 Cr+', true),

    // Pot 2: Modern Juggernauts
    item(5009, 'Animal', ['Hindi', 'Mass'], 'Mass Drama', 'Hindi', 'p2', 2.0, [140, 145, 145, 145, 135, 150], 'Sandeep Vanga · Ranbir', '₹915 Cr+'),
    item(5010, 'Stree 2', ['Hindi', 'Comedy'], 'Thriller', 'Sequel', 'p2', 2.0, [140, 135, 135, 125, 145, 140], 'Amar Kaushik · Shraddha', '₹874 Cr+'),
    item(5011, 'Salaar: Cease Fire', ['Telugu', 'Mass'], 'Action', 'Telugu', 'p2', 2.0, [135, 130, 145, 145, 140, 145], 'Prashanth Neel · Prabhas', '₹700 Cr+'),
    item(5012, 'Baahubali: Beginning', ['Telugu', 'Mythic'], 'Mythology', 'Classic', 'p2', 2.0, [135, 135, 155, 150, 150, 145], 'SS Rajamouli · Prabhas', '₹650 Cr+'),
    item(5013, 'Jailer', ['Tamil', 'Mass'], 'Action', 'Tamil', 'p2', 2.0, [135, 130, 135, 150, 135, 140], 'Nelson · Rajinikanth', '₹605 Cr+'),
    item(5014, 'Leo', ['Tamil', 'Action'], 'Thriller', 'Tamil', 'p2', 2.0, [135, 130, 135, 145, 130, 140], 'Lokesh · Vijay', '₹605 Cr+'),
    item(5015, 'Chhaava', ['Hindi', 'Mythic'], 'Mythology', 'Hindi', 'p2', 2.0, [140, 145, 135, 135, 135, 140], 'Laxman Utekar · Vicky', '₹780 Cr+'),
    item(5016, 'Devara: Part 1', ['Telugu', 'Mass'], 'Action', 'Telugu', 'p2', 1.5, [125, 130, 130, 145, 120, 135], 'Koratala Siva · Jr NTR', '₹450 Cr+'),

    // Pot 3: Spy & Action
    item(5017, '2.0', ['Tamil', 'Sci-Fi'], 'Sci-Fi', 'Tamil', 'p3', 2.0, [135, 120, 135, 135, 125, 130], 'Shankar · Rajinikanth', '₹720 Cr+'),
    item(5018, 'War', ['Hindi', 'Action'], 'Action', 'Action', 'p3', 1.5, [125, 125, 130, 130, 130, 130], 'Siddharth Anand · Hrithik', '₹475 Cr+'),
    item(5019, 'Tiger Zinda Hai', ['Hindi', 'Action'], 'Action', 'Action', 'p3', 1.5, [130, 120, 125, 125, 125, 125], 'Ali Abbas · Salman Khan', '₹565 Cr+'),
    item(5020, 'Saaho', ['Telugu', 'Action'], 'Action', 'Action', 'p3', 1.0, [120, 110, 115, 120, 110, 120], 'Sujeeth · Prabhas', '₹430 Cr+'),
    item(5021, 'Enthiran (Robot)', ['Tamil', 'Sci-Fi'], 'Sci-Fi', 'Classic', 'p3', 1.5, [120, 130, 140, 140, 145, 130], 'Shankar · Rajinikanth', '₹290 Cr+'),
    item(5022, 'Dhoom 3', ['Hindi', 'Action'], 'Action', 'Sequel', 'p3', 1.5, [125, 115, 120, 120, 115, 120], 'Vijay Krishna · Aamir', '₹555 Cr+'),
    item(5023, 'Krrish 3', ['Hindi', 'Sci-Fi'], 'Sci-Fi', 'Sequel', 'p3', 1.0, [115, 110, 115, 115, 120, 115], 'Rakesh Roshan · Hrithik', '₹390 Cr+'),
    item(5024, 'Bholaa / Kaithi', ['Tamil', 'Action'], 'Thriller', 'Tamil', 'p3', 1.0, [105, 135, 140, 135, 140, 125], 'Lokesh · Karthi', 'Cult Action'),

    // Pot 4: Mythic & Folklore
    item(5025, 'Kantara', ['Kannada', 'Mythic'], 'Mythology', 'Kannada', 'p4', 2.0, [130, 155, 155, 145, 150, 145], 'Rishab Shetty', '₹400 Cr+'),
    item(5026, 'HanuMan', ['Telugu', 'Mythic'], 'Mythology', 'Mythic', 'p4', 1.5, [125, 130, 135, 135, 135, 135], 'Prashanth Varma · Teja', '₹350 Cr+'),
    item(5027, 'Ponniyin Selvan 1', ['Tamil', 'Mythic'], 'Mythology', 'Tamil', 'p4', 1.5, [125, 135, 140, 140, 120, 125], 'Mani Ratnam · Vikram', '₹500 Cr+'),
    item(5028, 'Rangasthalam', ['Telugu', 'Drama'], 'Mass Drama', 'Telugu', 'p4', 1.5, [120, 155, 150, 145, 145, 135], 'Sukumar · Ram Charan', '₹216 Cr+'),
    item(5029, 'Sita Ramam', ['Telugu', 'Classic'], 'Mass Drama', 'Classic', 'p4', 1.0, [105, 140, 140, 140, 150, 125], 'Hanu Raghavapudi · DQ', '₹100 Cr+'),
    item(5030, 'Tumbbad', ['Hindi', 'Mythic'], 'Mythology', 'Classic', 'p4', 1.0, [95, 145, 150, 135, 150, 130], 'Rahi Anil Barve', 'Cult Masterpiece'),
    item(5031, 'Eega (Makkhi)', ['Telugu', 'Sci-Fi'], 'Sci-Fi', 'Classic', 'p4', 1.0, [105, 130, 155, 135, 145, 130], 'SS Rajamouli · Nani', '₹130 Cr+'),
    item(5032, 'Karthikeya 2', ['Telugu', 'Mythic'], 'Mythology', 'Mythic', 'p4', 1.0, [105, 120, 125, 120, 125, 120], 'Chandoo Mondeti · Nikhil', '₹120 Cr+'),

    // Pot 5: Thrillers & LCU
    item(5033, 'Vikram', ['Tamil', 'Action'], 'Thriller', 'Tamil', 'p5', 2.0, [130, 145, 145, 155, 145, 145], 'Lokesh · Kamal Haasan', '₹440 Cr+'),
    item(5034, 'Drishyam 2', ['Hindi', 'Thriller'], 'Thriller', 'Sequel', 'p5', 1.5, [120, 140, 140, 115, 140, 125], 'Abhishek Pathak · Ajay', '₹345 Cr+'),
    item(5035, 'Maharaja', ['Tamil', 'Thriller'], 'Thriller', 'Tamil', 'p5', 1.5, [110, 150, 150, 125, 150, 135], 'Nithilan · Vijay Sethupathi', '₹190 Cr+'),
    item(5036, 'Pushpa: The Rise', ['Telugu', 'Mass'], 'Mass Drama', 'Telugu', 'p5', 1.5, [125, 140, 140, 145, 135, 140], 'Sukumar · Allu Arjun', '₹370 Cr+'),
    item(5037, 'KGF: Chapter 1', ['Kannada', 'Mass'], 'Action', 'Kannada', 'p5', 1.5, [120, 135, 145, 145, 145, 140], 'Prashanth Neel · Yash', '₹250 Cr+'),
    item(5038, 'Andhadhun', ['Hindi', 'Thriller'], 'Thriller', 'Classic', 'p5', 1.5, [120, 145, 145, 125, 150, 130], 'Sriram Raghavan · Ayushmann', '₹456 Cr+'),
    item(5039, 'Manjummel Boys', ['Drama', 'Thriller'], 'Thriller', 'Classic', 'p5', 1.0, [115, 150, 150, 130, 145, 135], 'Chidambaram · Soubin', '₹242 Cr+'),
    item(5040, 'Goodachari', ['Telugu', 'Thriller'], 'Thriller', 'Action', 'p5', 0.75, [95, 125, 130, 115, 130, 115], 'Sashi Kiran · Adivi Sesh', 'Spy Hit'),

    // Pot 6: Cult & Classics
    item(5041, '3 Idiots', ['Hindi', 'Classic'], 'Mass Drama', 'Classic', 'p6', 2.0, [130, 150, 155, 140, 160, 150], 'Rajkumar Hirani · Aamir', '₹460 Cr+'),
    item(5042, 'PK', ['Hindi', 'Sci-Fi'], 'Sci-Fi', 'Hindi', 'p6', 2.0, [135, 145, 145, 125, 145, 135], 'Rajkumar Hirani · Aamir', '₹770 Cr+'),
    item(5043, 'Bajrangi Bhaijaan', ['Hindi', 'Drama'], 'Mass Drama', 'Hindi', 'p6', 2.0, [145, 145, 145, 135, 150, 145], 'Kabir Khan · Salman', '₹920 Cr+'),
    item(5044, 'Magadheera', ['Telugu', 'Mythic'], 'Mythology', 'Classic', 'p6', 1.5, [115, 130, 145, 135, 145, 135], 'SS Rajamouli · Ram Charan', 'Industry Hit'),
    item(5045, 'Amaran', ['Tamil', 'Action'], 'Action', 'Tamil', 'p6', 1.5, [125, 145, 140, 130, 135, 135], 'Rajkumar · Sivakarthikeyan', '₹335 Cr+'),
    item(5046, 'Jersey', ['Telugu', 'Drama'], 'Mass Drama', 'Classic', 'p6', 1.0, [100, 155, 145, 145, 155, 130], 'Gowtam Tinnanuri · Nani', 'Cult Classic'),
    item(5047, 'Munna Bhai MBBS', ['Hindi', 'Comedy'], 'Mass Drama', 'Classic', 'p6', 1.0, [105, 140, 145, 120, 160, 135], 'Rajkumar Hirani · Sanjay', 'Evergreen'),
    item(5048, '777 Charlie', ['Kannada', 'Drama'], 'Mass Drama', 'Kannada', 'p6', 0.75, [105, 135, 135, 125, 145, 125], 'Kiranraj K · Rakshit', '₹105 Cr+'),
  ],
};

// Ensure every character within each universe has well-differentiated OVRs across 66-99 instead of clamping ties at 99 or 73
function calibrateCategoryOvrs(categoryData) {
  if (!categoryData?.pool?.length) return;
  const scored = [...categoryData.pool].map((p) => ({
    item: p,
    raw: p.bst + (p.isLegendary ? 42 : 0) + (p.basePrice || 0) * 8,
  }));
  scored.sort((a, b) => b.raw - a.raw || a.item.dex - b.item.dex);
  const maxRaw = scored[0].raw;
  const minRaw = scored[scored.length - 1].raw;
  const span = Math.max(1, maxRaw - minRaw);

  let prevOvr = 100;
  scored.forEach((entry, idx) => {
    const normalized = 99 - Math.round(((maxRaw - entry.raw) / span) * 37);
    const candidate = idx === 0 ? 99 : Math.min(normalized, prevOvr > 63 ? prevOvr - 1 : 62);
    entry.item.ovr = Math.max(62, Math.min(99, candidate));
    prevOvr = entry.item.ovr;
  });
}

[MARVEL_DATA, DC_DATA, BEN10_DATA, PANINDIA_DATA, TFI_DATA].forEach(calibrateCategoryOvrs);
