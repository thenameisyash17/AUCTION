import { deriveFranchiseShort, getCategoryConfig, isDuelCategory, pickRandomPowerfulEmblem } from '../data/categories.js';

export const MIN_BASE_PRICE = 0.5; // ₹50 Lakhs (0.50 Cr)

export const FORMAT_PRESETS = {
  quick: {
    id: 'quick',
    name: 'Battle Six (Fast)',
    description: '6–8 Pokémon battle squad · ₹60 Cr purse',
    minSquad: 6,
    maxSquad: 8,
    maxLegendaries: 2,
    startingPurse: 60.0,
    potLimit: 8,
  },
  standard: {
    id: 'standard',
    name: 'Premier League',
    description: '8–10 Pokémon franchise · ₹85 Cr purse',
    minSquad: 8,
    maxSquad: 10,
    maxLegendaries: 2,
    startingPurse: 85.0,
    potLimit: 10,
  },
  mega: {
    id: 'mega',
    name: 'Mega Auction (IPL)',
    description: '10–14 Pokémon deep squad · ₹110 Cr purse',
    minSquad: 10,
    maxSquad: 14,
    maxLegendaries: 3,
    startingPurse: 110.0,
    potLimit: 12,
  },
};

export const MODE_PRESETS = {
  mega: {
    id: 'mega',
    name: 'Mega Auction',
    subtitle: 'Fresh slate · Balanced 11s bidding',
    timerInitial: 11,
    timerReset: 6,
    retentions: 0,
  },
  mini: {
    id: 'mini',
    name: 'Mini Auction',
    subtitle: '2 retained stars + tighter purse',
    timerInitial: 10,
    timerReset: 6,
    retentions: 2,
  },
  blitz: {
    id: 'blitz',
    name: 'Blitz Auction',
    subtitle: 'High-speed 7s clock · 4s bid resets',
    timerInitial: 7,
    timerReset: 4,
    retentions: 0,
  },
};

// 5-Lakh precision (0.05 Cr)
export function roundCr(val) {
  return Math.round(val * 20) / 20;
}

export const roundHalf = roundCr;

export function formatMoney(crVal) {
  const num = Number(crVal) || 0;
  if (num > 0 && num < 1) {
    const lakhs = Math.round(num * 100);
    return `₹${lakhs} L`;
  }
  return `₹${num.toFixed(2)} Cr`;
}

// Authentic IPL-style tiered increments in Crores
export function getNextBidIncrement(currentBid) {
  if (currentBid < 2.0) return 0.1;   // +₹10 L
  if (currentBid < 5.0) return 0.2;   // +₹20 L
  if (currentBid < 15.0) return 0.25; // +₹25 L
  return 0.5;                         // +₹50 L
}

export function getRequiredNextBid(lot) {
  if (!lot) return 0;
  if (!lot.highestBidderId || lot.currentBid === 0) {
    return lot.basePrice;
  }
  return roundCr(lot.currentBid + getNextBidIncrement(lot.currentBid));
}

export function getMaxAllowedBid(team, rules) {
  if (!team || team.squad.length >= rules.maxSquad) return 0;
  return Math.max(0, roundCr(team.purse));
}

export function canTeamBidOnLot(team, lot, rules, amount) {
  if (!team || !lot) return { ok: false, reason: 'Invalid lot or team' };
  if (lot.highestBidderId === team.id) return { ok: false, reason: 'You already hold the highest bid' };
  if (team.squad.length >= rules.maxSquad) return { ok: false, reason: `Squad full (${rules.maxSquad}/${rules.maxSquad})` };
  const minRequired = getRequiredNextBid(lot);
  if (amount < minRequired) return { ok: false, reason: `Minimum bid is ${formatMoney(minRequired)}` };
  const maxBid = getMaxAllowedBid(team, rules);
  if (amount > maxBid) {
    return { ok: false, reason: `Insufficient purse (${formatMoney(maxBid)})` };
  }
  return { ok: true };
}

export function getPoolScarcity(state) {
  const remaining = [...state.queue, ...(state.unsoldPool || [])];
  const counts = { Legendary: 0 };
  for (const r of state.rules?.roles || []) counts[r] = 0;
  for (const item of remaining) {
    const role = item.pokemon.role;
    counts[role] = (counts[role] || 0) + 1;
    if (item.pokemon.isLegendary) counts.Legendary += 1;
  }
  return counts;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function resolveAuctionFormat(formatId = 'quick', isDuel = false, squadSize = 0, customPurse = 0) {
  const base = FORMAT_PRESETS[formatId] || FORMAT_PRESETS.quick;
  if (isDuel) {
    return {
      ...base,
      minSquad: 3,
      maxSquad: 3,
      maxLegendaries: 1,
      startingPurse: 30.0,
      potLimit: 4,
      name: '3v3 Battle',
    };
  }
  const parsedSize = Number(squadSize) || 0;
  if (parsedSize >= 1 && parsedSize <= 100) {
    const cleanSize = Math.floor(parsedSize);
    const parsedPurse = Number(customPurse) || 0;
    const cleanPurse = parsedPurse >= 5 && parsedPurse <= 5000 ? roundCr(parsedPurse) : Math.max(30, roundCr(cleanSize * 10));
    return {
      ...base,
      minSquad: cleanSize,
      maxSquad: cleanSize,
      maxLegendaries: Math.max(1, Math.round(cleanSize / 3)),
      startingPurse: cleanPurse,
      potLimit: Math.max(8, Math.ceil(cleanSize * 2)),
      name: `Custom ${cleanSize} / Team`,
    };
  }
  return base;
}

export function buildAuctionQueue(formatOrId, retainedDexSet = new Set(), categoryId = 'pokemon') {
  const cat = getCategoryConfig(categoryId);
  const queue = [];
  const seenDex = new Set(retainedDexSet);

  for (const pot of cat.pots) {
    const inPot = cat.pool.filter((p) => p.pot === pot.id && !seenDex.has(p.dex));
    for (const mon of shuffle(inPot)) {
      seenDex.add(mon.dex);
      const isShiny = Math.random() < 0.085;
      const basePrice = isShiny ? roundCr(mon.basePrice * 1.25) : mon.basePrice;
      queue.push({
        lotId: `${pot.id}-${mon.dex}`,
        potId: pot.id,
        potName: pot.name,
        pokemon: { ...mon, shiny: isShiny },
        basePrice,
        isAccelerated: false,
      });
    }
  }
  for (const mon of shuffle(cat.pool)) {
    if (seenDex.has(mon.dex)) continue;
    seenDex.add(mon.dex);
    const isShiny = Math.random() < 0.085;
    const basePrice = isShiny ? roundCr(mon.basePrice * 1.25) : mon.basePrice;
    queue.push({
      lotId: `${mon.pot || 'pool'}-${mon.dex}`,
      potId: mon.pot || 'pool',
      potName: mon.pot || 'Reserve Pool',
      pokemon: { ...mon, shiny: isShiny },
      basePrice,
      isAccelerated: false,
    });
  }
  return shuffle(queue);
}

const EXTRA_FRANCHISE_COLORS = [
  '#DC2626', '#2563EB', '#059669', '#7C3AED', '#EA580C', '#0891B2',
  '#DB2777', '#CA8A04', '#4F46E5', '#0D9488', '#BE123C', '#65A30D',
];

export function createTeams({ categoryId = 'pokemon', franchiseCount = 6, includeAi = true, formatId = 'quick', squadSize = 0, customPurse = 0, modeId = 'mega', humanFranchiseId = null, humanName = 'You', humanFranchiseName = null, humanEmblemDex = null, aiEmblems = null, multiplayerPlayers = null }) {
  const cat = getCategoryConfig(categoryId);
  const isDuel = isDuelCategory(categoryId);
  const format = resolveAuctionFormat(formatId, isDuel, squadSize, customPurse);
  const baseMode = MODE_PRESETS[modeId] || MODE_PRESETS.mega;
  const mode = isDuel ? { ...baseMode, retentions: 0 } : baseMode;
  const franchises = cat.franchises;
  const targetHumanId = humanFranchiseId && franchises.some((f) => f.id === humanFranchiseId) ? humanFranchiseId : franchises[0].id;
  const requestedCount = isDuel ? 2 : (Number(franchiseCount) || 0);

  // Build slot descriptors supporting ANY N human players + optional AI fill (no duplicate franchises or icons)
  const slotDefs = [];
  if (Array.isArray(multiplayerPlayers) && multiplayerPlayers.length > 0) {
    multiplayerPlayers.forEach((mp, idx) => {
      const base = franchises.find((fr) => fr.id === mp.franchiseId) || franchises[idx % franchises.length];
      slotDefs.push({
        base,
        mp,
        slotId: mp.teamId || mp.franchiseId || `p-${idx + 1}`,
        color: idx < franchises.length ? base.color : EXTRA_FRANCHISE_COLORS[idx % EXTRA_FRANCHISE_COLORS.length],
        isOverflow: Boolean(mp.isUnknownProfile) || String(mp.teamId || '').startsWith('mystery-'),
      });
    });
    if (includeAi) {
      const desiredTotal = requestedCount > 0 ? Math.max(slotDefs.length, requestedCount) : Math.max(slotDefs.length, 4);
      const usedBaseIds = new Set(slotDefs.map((s) => s.base.id));
      const unusedBases = franchises.filter((f) => !usedBaseIds.has(f.id));
      let mysterySeq = 1;
      while (slotDefs.length < desiredTotal) {
        const nextBase = unusedBases.shift();
        if (nextBase) {
          usedBaseIds.add(nextBase.id);
          slotDefs.push({
            base: nextBase,
            mp: null,
            slotId: nextBase.id,
            color: nextBase.color,
            isOverflow: false,
          });
        } else {
          const seq = mysterySeq++;
          slotDefs.push({
            base: {
              ...franchises[slotDefs.length % franchises.length],
              id: `mystery-${seq}`,
              name: `Unknown Challenger ${seq}`,
              short: `UC${seq}`,
              aiManager: `Mystery AI ${seq}`,
            },
            mp: null,
            slotId: `mystery-${seq}`,
            color: EXTRA_FRANCHISE_COLORS[slotDefs.length % EXTRA_FRANCHISE_COLORS.length],
            isOverflow: true,
          });
        }
      }
    }
  } else {
    const humanBase = franchises.find((f) => f.id === targetHumanId) || franchises[0];
    slotDefs.push({ base: humanBase, mp: null, slotId: humanBase.id, color: humanBase.color, isSoloHuman: true, isOverflow: false });
    if (includeAi) {
      const desiredTotal = Math.max(2, requestedCount || 6);
      const others = franchises.filter((f) => f.id !== humanBase.id);
      let mysterySeq = 1;
      while (slotDefs.length < desiredTotal) {
        const nextBase = others.shift();
        if (nextBase) {
          slotDefs.push({
            base: nextBase,
            mp: null,
            slotId: nextBase.id,
            color: nextBase.color,
            isOverflow: false,
          });
        } else {
          const seq = mysterySeq++;
          slotDefs.push({
            base: {
              ...franchises[slotDefs.length % franchises.length],
              id: `mystery-${seq}`,
              name: `Unknown Challenger ${seq}`,
              short: `UC${seq}`,
              aiManager: `Mystery AI ${seq}`,
            },
            mp: null,
            slotId: `mystery-${seq}`,
            color: EXTRA_FRANCHISE_COLORS[slotDefs.length % EXTRA_FRANCHISE_COLORS.length],
            isOverflow: true,
          });
        }
      }
    }
  }

  const retainedDexSet = new Set();
  const nonLegendPool = shuffle(cat.pool.filter((p) => !p.isLegendary && p.basePrice <= 2.0));
  const usedEmblemDex = new Set();
  if (humanEmblemDex && humanEmblemDex !== 'unknown') usedEmblemDex.add(Number(humanEmblemDex));
  if (Array.isArray(multiplayerPlayers)) {
    multiplayerPlayers.forEach((mp) => {
      if (mp.emblemDex && mp.emblemDex !== 'unknown') usedEmblemDex.add(Number(mp.emblemDex));
    });
  }

  const teams = slotDefs.map((slot) => {
    const f = slot.base;
    const mp = slot.mp;
    const isHuman = mp ? true : Boolean(slot.isSoloHuman);
    const ownerName = mp ? mp.name : (isHuman ? humanName : f.aiManager);
    const rawCustomName = mp ? mp.franchiseName : (isHuman ? humanFranchiseName : null);
    const teamName = String(rawCustomName || f.name).trim().slice(0, 28) || f.name;
    const teamShort = teamName !== f.name ? deriveFranchiseShort(teamName, f.short) : f.short;

    let emblemDex = null;
    if (mp?.emblemDex === 'unknown' || slot.isOverflow) {
      emblemDex = 'unknown';
    } else {
      const candidate = mp?.emblemDex
        ? Number(mp.emblemDex)
        : (isHuman && humanEmblemDex ? Number(humanEmblemDex) : (aiEmblems?.[slot.slotId] ? Number(aiEmblems[slot.slotId]) : null));
      if (candidate && cat.pool.some((p) => p.dex === candidate)) {
        emblemDex = candidate;
      } else {
        emblemDex = pickRandomPowerfulEmblem(categoryId, usedEmblemDex) || 'unknown';
      }
      if (emblemDex && emblemDex !== 'unknown') usedEmblemDex.add(emblemDex);
    }

    const squad = [];
    let purse = format.startingPurse;
    const legendaryCount = 0;

    if (mode.retentions > 0) {
      const candidates = nonLegendPool.filter(
        (p) => !retainedDexSet.has(p.dex) && p.types.some((t) => f.preferredTypes.includes(t))
      );
      const fallback = nonLegendPool.filter((p) => !retainedDexSet.has(p.dex));
      const picks = [...candidates, ...fallback].slice(0, mode.retentions);

      for (const mon of picks) {
        retainedDexSet.add(mon.dex);
        const pricePaid = roundCr(Math.min(10.0, mon.basePrice * 3.5));
        purse = roundCr(purse - pricePaid);
        squad.push({
          ...mon,
          shiny: false,
          pricePaid,
          retained: true,
        });
      }
    }

    return {
      id: slot.slotId,
      name: teamName,
      short: teamShort,
      emblemDex,
      color: slot.color || f.color,
      accent: f.accent || slot.color || f.color,
      motto: f.motto,
      aiStyle: f.aiStyle,
      homeRegions: f.homeRegions,
      preferredTypes: f.preferredTypes,
      ownerName,
      playerId: mp ? mp.id : (isHuman ? 'human' : `ai-${slot.slotId}`),
      isHuman,
      purse,
      startingPurse: format.startingPurse,
      squad,
      legendaryCount,
    };
  });

  return { teams, retainedDexSet };
}

export function createInitialAuctionState(config) {
  const categoryId = config.categoryId || 'pokemon';
  const cat = getCategoryConfig(categoryId);
  const isDuel = isDuelCategory(categoryId);
  const format = resolveAuctionFormat(config.formatId, isDuel, config.squadSize, config.customPurse);
  const baseMode = MODE_PRESETS[config.modeId] || MODE_PRESETS.mega;
  const mode = isDuel ? { ...baseMode, retentions: 0 } : baseMode;
  const { teams, retainedDexSet } = createTeams({ ...config, categoryId, franchiseCount: isDuel ? 2 : config.franchiseCount, squadSize: isDuel ? 3 : config.squadSize, customPurse: isDuel ? 0 : config.customPurse });
  const queue = buildAuctionQueue(format, retainedDexSet, categoryId);

  const firstItem = queue.shift() || null;
  const currentLot = firstItem
    ? {
        ...firstItem,
        currentBid: 0,
        highestBidderId: null,
        bidHistory: [],
        passedTeamIds: [],
        timeLeft: mode.timerInitial,
        maxTime: mode.timerInitial,
        status: 'ACTIVE', // ACTIVE | SOLD | UNSOLD
      }
    : null;

  return {
    phase: 'AUCTION',
    rules: {
      categoryId: cat.id,
      categoryName: cat.name,
      capLabel: cat.capLabel,
      statLabels: cat.statLabels,
      metaLabels: cat.metaLabels,
      roles: cat.roles,
      formatId: format.id,
      formatName: format.name,
      modeId: mode.id,
      modeName: mode.name,
      minSquad: format.minSquad,
      maxSquad: format.maxSquad,
      maxLegendaries: format.maxLegendaries,
      startingPurse: format.startingPurse,
      timerInitial: mode.timerInitial,
      timerReset: mode.timerReset,
    },
    teams,
    queue,
    unsoldPool: [],
    acceleratedStarted: false,
    currentLot,
    lotsCompleted: 0,
    totalInitialLots: queue.length + (firstItem ? 1 : 0),
    feed: [
      {
        id: Date.now(),
        type: 'system',
        text: `Welcome to ${cat.name} · ${format.name} (${mode.name})! ${teams.length} franchises enter with ${formatMoney(format.startingPurse)} purse.`,
        ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      },
    ],
  };
}

export function allTeamsMeetMinimum(teams, rules) {
  return teams.every((t) => t.squad.length >= rules.minSquad);
}

export function allTeamsFull(teams, rules) {
  return teams.every((t) => t.squad.length >= rules.maxSquad);
}
