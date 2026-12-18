import { ROLES, TYPE_CHART, TYPE_COLORS } from '../data/pokemon.js';

const ALL_TYPES = Object.keys(TYPE_COLORS);

export function getEffectiveness(attackType, defenderTypes) {
  const chart = TYPE_CHART[attackType] || {};
  let mult = 1;
  for (const defType of defenderTypes) {
    if (chart[defType] !== undefined) {
      mult *= chart[defType];
    }
  }
  return mult;
}

export function analyzeSquad(team, rules) {
  const rolesList = rules?.roles || ROLES;
  const isPokemon = !rules?.categoryId || rules.categoryId === 'pokemon' || rules.categoryId === 'pokemon_battle';
  const squad = team.squad || [];
  if (squad.length === 0) {
    return {
      avgOvr: 0,
      totalBst: 0,
      rolesCovered: [],
      missingRoles: [...rolesList],
      offensiveCoverageCount: 0,
      sharedWeaknesses: [],
      powerScore: 0,
      meetsMin: false,
      bestValueMon: null,
      priciestMon: null,
    };
  }

  const avgOvr = Math.round(squad.reduce((acc, m) => acc + m.ovr, 0) / squad.length);
  const totalBst = squad.reduce((acc, m) => acc + m.bst, 0);

  const roleSet = new Set(squad.map((m) => m.role));
  const rolesCovered = rolesList.filter((r) => roleSet.has(r));
  const missingRoles = rolesList.filter((r) => !roleSet.has(r));

  const stabTypes = new Set(squad.flatMap((m) => m.types));
  let offensiveCoverageCount = 0;
  let sharedWeaknesses = [];

  if (isPokemon) {
    for (const targetType of ALL_TYPES) {
      const hitsSuper = [...stabTypes].some((atk) => getEffectiveness(atk, [targetType]) >= 2);
      if (hitsSuper) offensiveCoverageCount += 1;
    }

    const weaknessCounts = {};
    for (const atkType of ALL_TYPES) {
      let weak = 0;
      let resist = 0;
      for (const mon of squad) {
        const m = getEffectiveness(atkType, mon.types);
        if (m >= 2) weak += 1;
        else if (m <= 0.5) resist += 1;
      }
      if (weak >= 2 && weak > resist) {
        weaknessCounts[atkType] = weak - resist;
      }
    }
    sharedWeaknesses = Object.entries(weaknessCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([type, net]) => ({ type, net }));
  } else {
    // Non-Pokémon categories: reward trait diversity across the squad (scaled to /18)
    offensiveCoverageCount = Math.min(18, stabTypes.size * 2);
  }

  // Best value & priciest
  const sortedByValue = [...squad].sort((a, b) => {
    const valA = a.ovr / Math.max(0.5, a.pricePaid || a.basePrice);
    const valB = b.ovr / Math.max(0.5, b.pricePaid || b.basePrice);
    return valB - valA;
  });
  const sortedByPrice = [...squad].sort((a, b) => (b.pricePaid || 0) - (a.pricePaid || 0));

  const roleCounts = rolesList.map((r) => squad.filter((m) => m.role === r).length);
  const allRolesEqual =
    rolesList.length > 0 &&
    roleCounts.every((c) => c > 0) &&
    Math.max(...roleCounts) - Math.min(...roleCounts) <= 1;
  const balanceBonus = allRolesEqual ? 3 : 0;

  const meetsMin = squad.length >= (rules?.minSquad || 6);
  const maxSquad = Math.max(squad.length, rules?.maxSquad || rules?.minSquad || 10);
  const coreCount = Math.min(squad.length, Math.max(3, Math.ceil(maxSquad * 0.6)));
  const topCore = [...squad].sort((a, b) => (b.ovr || 0) - (a.ovr || 0)).slice(0, coreCount);
  const coreAvgOvr = topCore.reduce((acc, m) => acc + (m.ovr || 0), 0) / topCore.length;
  const coreStarAvg =
    topCore.reduce((acc, m) => acc + Math.pow(Math.max(1, (m.ovr || 75) - 65) / 10, 1.5), 0) / topCore.length;

  // Support/small characters add depth & chemistry WITHOUT dragging down top-core star power
  const supportCount = Math.max(0, squad.length - coreCount);
  const supportDepthBonus = Math.min(5.0, supportCount * 1.1);
  const fullSquadBonus = squad.length >= maxSquad ? 2.0 : 0;
  const starTypes = new Set(squad.filter((m) => m.isLegendary || (m.ovr || 0) >= 88).flatMap((m) => m.types || []));
  const chemistryMatches = squad.filter(
    (m) => !m.isLegendary && (m.ovr || 0) < 88 && (m.types || []).some((t) => starTypes.has(t))
  ).length;
  const chemistryBonus = Math.min(2.5, chemistryMatches * 0.55);

  const roleRatio = rolesCovered.length / Math.max(1, rolesList.length);
  const missingRatio = missingRoles.length / Math.max(1, rolesList.length);
  const roleBonus = roleRatio * 3.5;
  const missingRolePenalty = missingRatio * 1.5;
  const coverageBonus = (offensiveCoverageCount / ALL_TYPES.length) * 3.0;
  const weaknessPenalty = sharedWeaknesses.reduce((acc, w) => acc + w.net * 0.9, 0);
  const minPenalty = meetsMin ? 0 : (rules.minSquad - squad.length) * 8;

  const powerScore = Math.max(
    10,
    Math.min(
      115,
      Math.round(
        coreAvgOvr * 0.78 +
          coreStarAvg * 5.8 +
          roleBonus +
          coverageBonus +
          balanceBonus +
          supportDepthBonus +
          fullSquadBonus +
          chemistryBonus -
          missingRolePenalty -
          weaknessPenalty -
          minPenalty
      )
    )
  );

  return {
    avgOvr,
    totalBst,
    rolesCovered,
    missingRoles,
    offensiveCoverageCount,
    sharedWeaknesses,
    balancedRoster: allRolesEqual,
    powerScore,
    meetsMin,
    bestValueMon: sortedByValue[0] || null,
    priciestMon: sortedByPrice[0] || null,
  };
}

function simulateMatch(teamA, teamB, rules) {
  const analysisA = analyzeSquad(teamA, rules);
  const analysisB = analyzeSquad(teamB, rules);

  // Pick top 6 active fighters by OVR from each squad
  const squadA = [...teamA.squad].sort((a, b) => b.ovr - a.ovr).slice(0, 6);
  const squadB = [...teamB.squad].sort((a, b) => b.ovr - a.ovr).slice(0, 6);

  let scoreA = analysisA.powerScore;
  let scoreB = analysisB.powerScore;
  const highlights = [];

  // Simulate 3 key head-to-head clashes (tactical clash impact calibrated so squad balance & depth remain meaningful)
  const rounds = Math.min(3, squadA.length, squadB.length);
  for (let i = 0; i < rounds; i++) {
    const monA = squadA[i];
    const monB = squadB[i];
    const multA = Math.max(...monA.types.map((t) => getEffectiveness(t, monB.types)));
    const multB = Math.max(...monB.types.map((t) => getEffectiveness(t, monA.types)));

    const roundPowerA =
      monA.ovr * 1.25 +
      (multA >= 2 ? 7 : multA <= 0.5 ? -4 : 0) +
      (monA.stats.spe > monB.stats.spe ? 2 : 0) +
      (analysisA.balancedRoster ? 1.5 : 0);
    const roundPowerB =
      monB.ovr * 1.25 +
      (multB >= 2 ? 7 : multB <= 0.5 ? -4 : 0) +
      (monB.stats.spe > monA.stats.spe ? 2 : 0) +
      (analysisB.balancedRoster ? 1.5 : 0);

    if (roundPowerA >= roundPowerB) {
      scoreA += 2;
      const reason = multA >= 2 ? `super-effective ${monA.signatureMove}` : `superior speed & ${monA.signatureMove}`;
      highlights.push(`${monA.name} (${teamA.short}) overwhelms ${monB.name} (${teamB.short}) with ${reason}!`);
    } else {
      scoreB += 2;
      const reason = multB >= 2 ? `super-effective ${monB.signatureMove}` : `clutch ${monB.signatureMove}`;
      highlights.push(`${monB.name} (${teamB.short}) shuts down ${monA.name} (${teamA.short}) via ${reason}!`);
    }
  }

  // Slight deterministic + narrow variance tiebreaker
  const winner = scoreA >= scoreB ? teamA : teamB;
  const loser = winner.id === teamA.id ? teamB : teamA;
  const margin = Math.max(1, Math.round(Math.abs(scoreA - scoreB)));

  return {
    teamA,
    teamB,
    winner,
    loser,
    scoreA: Math.round(scoreA),
    scoreB: Math.round(scoreB),
    margin,
    highlights,
  };
}

export function simulateChampionship(teams, rules) {
  const standings = teams
    .map((team) => ({
      team,
      analysis: analyzeSquad(team, rules),
    }))
    .sort((a, b) => b.analysis.powerScore - a.analysis.powerScore);

  const top4 = standings.slice(0, Math.min(4, standings.length)).map((s) => s.team);
  const matches = [];
  let champion = standings[0]?.team || null;

  if (top4.length >= 4) {
    const semi1 = simulateMatch(top4[0], top4[3], rules);
    const semi2 = simulateMatch(top4[1], top4[2], rules);
    const grandFinal = simulateMatch(semi1.winner, semi2.winner, rules);
    matches.push({ stage: 'Semi-Final 1', ...semi1 });
    matches.push({ stage: 'Semi-Final 2', ...semi2 });
    matches.push({ stage: 'Grand Final', ...grandFinal });
    champion = grandFinal.winner;
  } else if (top4.length >= 2) {
    const grandFinal = simulateMatch(top4[0], top4[1], rules);
    matches.push({ stage: 'Grand Final', ...grandFinal });
    champion = grandFinal.winner;
  }

  // League awards
  const allSignings = teams.flatMap((t) =>
    t.squad.map((m) => ({ ...m, teamName: t.name, teamShort: t.short, teamColor: t.color }))
  );

  const goldenGavel = [...allSignings].sort((a, b) => (b.pricePaid || 0) - (a.pricePaid || 0))[0] || null;
  const moneyballSteal =
    [...allSignings]
      .filter((m) => !m.retained)
      .sort((a, b) => b.ovr / Math.max(0.5, b.pricePaid || 0.5) - a.ovr / Math.max(0.5, a.pricePaid || 0.5))[0] || null;
  const bestSynergy = [...standings].sort(
    (a, b) =>
      b.analysis.offensiveCoverageCount + b.analysis.rolesCovered.length * 2 -
      (a.analysis.offensiveCoverageCount + a.analysis.rolesCovered.length * 2)
  )[0];

  return {
    standings,
    matches,
    champion,
    awards: {
      goldenGavel,
      moneyballSteal,
      bestSynergy: bestSynergy ? bestSynergy.team : null,
    },
  };
}

export function computeLiveWinProbabilities(teams, rules) {
  if (!Array.isArray(teams) || teams.length === 0) return [];

  // Win rate calculated strictly from sold/acquired characters ONLY (zero unsold/purse bias)
  const rawList = teams.map((team) => {
    const analysis = analyzeSquad(team, rules);
    const count = team.squad.length;
    const soldScore =
      count > 0
        ? analysis.powerScore * 0.75 +
          count * 2.4 +
          (analysis.avgOvr || 0) * 0.25 +
          analysis.rolesCovered.length * 1.8
        : 0;

    return {
      team,
      analysis,
      count,
      soldScore,
    };
  });

  const activeTeams = rawList.filter((r) => r.count > 0);

  // Nobody bought any characters yet -> 0% for everyone
  if (activeTeams.length === 0) {
    return rawList.map((item, idx) => ({
      ...item,
      winProb: 0,
      rank: idx + 1,
      tag: 'No Signings',
    }));
  }

  // Only 1 franchise has bought characters and others have 0 -> 100% win rate for that franchise!
  if (activeTeams.length === 1) {
    const soleId = activeTeams[0].team.id;
    const ranked = rawList
      .map((item) => ({
        ...item,
        winProb: item.team.id === soleId ? 100 : 0,
      }))
      .sort((a, b) => b.winProb - a.winProb);

    return ranked.map((item, idx) => ({
      ...item,
      rank: idx + 1,
      tag: item.winProb === 100 ? 'Champion (100%)' : 'No Signings',
    }));
  }

  // Multiple teams have bought characters -> softmax strictly among teams with count > 0
  const temp = 4.8;
  const maxScore = Math.max(...activeTeams.map((r) => r.soldScore));
  const activeWeights = new Map();
  let sumWeights = 0;
  for (const item of activeTeams) {
    const w = Math.exp((item.soldScore - maxScore) / temp);
    activeWeights.set(item.team.id, w);
    sumWeights += w;
  }

  const exactPcts = rawList.map((item) =>
    item.count > 0 ? ((activeWeights.get(item.team.id) || 0) / (sumWeights || 1)) * 100 : 0
  );
  const rounded = exactPcts.map((p) => Math.floor(p));
  const remainder = 100 - rounded.reduce((a, b) => a + b, 0);

  const byFraction = exactPcts
    .map((p, idx) => ({ idx, frac: p - Math.floor(p), active: rawList[idx].count > 0 }))
    .filter((x) => x.active)
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder; i++) {
    rounded[byFraction[i % byFraction.length].idx] += 1;
  }

  const ranked = rawList
    .map((item, idx) => ({
      ...item,
      winProb: rounded[idx],
    }))
    .sort((a, b) => b.winProb - a.winProb || b.soldScore - a.soldScore);

  return ranked.map((item, rankIdx) => ({
    ...item,
    rank: rankIdx + 1,
    tag:
      item.count === 0
        ? 'No Signings'
        : rankIdx === 0
          ? 'Highest Win Rate'
          : rankIdx === 1
            ? 'Runner-Up'
            : 'Contender',
  }));
}

export function computeRoleCategoryWinRates(teams, rules) {
  const rolesList = rules?.roles || ROLES;
  return rolesList.map((roleName) => {
    const entries = teams.map((team) => {
      const inRole = (team.squad || []).filter((m) => m.role === roleName);
      const score = inRole.reduce((acc, m) => acc + m.ovr, 0);
      return { team, count: inRole.length, score };
    });

    const active = entries.filter((e) => e.count > 0);
    let probs;

    if (active.length === 0) {
      probs = entries.map(() => 0);
    } else if (active.length === 1) {
      probs = entries.map((e) => (e.count > 0 ? 100 : 0));
    } else {
      const maxS = Math.max(...active.map((e) => e.score));
      const temp = 14;
      const weights = entries.map((e) => (e.count > 0 ? Math.exp((e.score - maxS) / temp) : 0));
      const sumW = weights.reduce((a, b) => a + b, 0) || 1;
      const exact = weights.map((w) => (w / sumW) * 100);
      probs = exact.map((p) => Math.floor(p));
      const rem = 100 - probs.reduce((a, b) => a + b, 0);
      const fracIdx = exact
        .map((p, idx) => ({ idx, frac: p - Math.floor(p), ok: entries[idx].count > 0 }))
        .filter((x) => x.ok)
        .sort((a, b) => b.frac - a.frac);
      for (let i = 0; i < rem; i++) {
        probs[fracIdx[i % fracIdx.length].idx] += 1;
      }
    }

    const ranked = entries
      .map((e, idx) => ({ ...e, winProb: probs[idx] }))
      .sort((a, b) => b.winProb - a.winProb || b.score - a.score);

    return {
      role: roleName,
      winner: ranked[0]?.winProb > 0 ? ranked[0].team : null,
      winnerProb: ranked[0]?.winProb || 0,
      teams: ranked,
    };
  });
}
