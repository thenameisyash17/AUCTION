import { canTeamBidOnLot, formatMoney, getMaxAllowedBid, getPoolScarcity, getRequiredNextBid, roundCr } from './auction.js';

export function computeAiValuation(team, lot, state) {
  const rules = state.rules;
  const mon = lot.pokemon;
  const maxAllowed = getMaxAllowedBid(team, rules);
  if (maxAllowed < lot.basePrice) return 0;

  // Purse-scaled intrinsic market value (in Crores)
  // Top OVR 92+ stars reach ₹12-22 Cr in a ₹60-110 Cr auction; mid OVR 83-88 reach ₹4-10 Cr
  const scale = rules.startingPurse / 85.0; // ~0.71 for 60Cr, 1.0 for 85Cr, 1.29 for 110Cr
  const ovrDelta = Math.max(0, mon.ovr - 72);
  let val = (0.8 + Math.pow(ovrDelta / 10, 1.85) * 2.1) * scale;
  val = Math.max(lot.basePrice * 1.15, val);

  if (mon.shiny) val *= 1.18;
  if (mon.isLegendary) val *= 1.2;

  // Role need & scarcity multiplier
  const existingRoles = new Set(team.squad.map((m) => m.role));
  if (!existingRoles.has(mon.role)) {
    val *= 1.22;
    const scarcity = getPoolScarcity(state);
    if ((scarcity[mon.role] || 0) <= 4) {
      val *= 1.15; // Scarce role premium!
    }
  } else {
    const roleCount = team.squad.filter((m) => m.role === mon.role).length;
    if (roleCount >= 2) val *= 0.78;
  }

  // Type diversity & home-region / type preference
  const existingTypes = new Set(team.squad.flatMap((m) => m.types));
  const addsNewType = mon.types.some((t) => !existingTypes.has(t));
  if (addsNewType) val *= 1.12;
  if (mon.types.some((t) => team.preferredTypes.includes(t))) val *= 1.1;
  if (team.homeRegions?.includes(mon.region)) val *= 1.08;

  // Archetype personality
  switch (team.aiStyle) {
    case 'aggressive':
    case 'starHunter':
      if (mon.ovr >= 89 || mon.isLegendary) val *= 1.24;
      break;
    case 'moneyball':
      if (mon.basePrice <= 1.0 && mon.ovr >= 82) val *= 1.32;
      if (mon.basePrice >= 2.5) val *= 0.86;
      break;
    case 'speedster':
      if (mon.stats.spe >= 105) val *= 1.22;
      break;
    case 'bulky':
      if (mon.stats.hp + mon.stats.def + mon.stats.spd >= 275) val *= 1.22;
      break;
    case 'synergy':
      if (addsNewType && !existingRoles.has(mon.role)) val *= 1.2;
      break;
    default:
      break;
  }

  // Anti-steal check: if a human is currently leading far below market value, push harder
  const leader = state.teams.find((t) => t.id === lot.highestBidderId);
  if (leader?.isHuman && lot.currentBid > 0 && lot.currentBid < val * 0.75) {
    val *= 1.08;
  }

  // Budget discipline relative to remaining mandatory slots
  const slotsLeft = Math.max(1, rules.minSquad - team.squad.length);
  const avgBudgetPerSlot = team.purse / slotsLeft;
  const baselineSlotBudget = rules.startingPurse / rules.minSquad;
  const comfortRatio = avgBudgetPerSlot / baselineSlotBudget;
  val *= Math.min(1.22, Math.max(0.45, comfortRatio));

  // Late-draft fill urgency if still under minSquad
  if (team.squad.length < rules.minSquad && lot.isAccelerated) {
    val *= 1.28;
  }

  // Deterministic lot jitter per team (-11% to +12%)
  const hash = ((mon.dex * 31 + team.id.charCodeAt(0) * 17) % 24) - 11;
  val *= 1 + hash / 100;

  return Math.min(maxAllowed, roundCr(val));
}

export function pickAiBidder(state) {
  const lot = state.currentLot;
  if (!lot || lot.status !== 'ACTIVE') return null;

  const nextBid = getRequiredNextBid(lot);
  const eligible = [];

  for (const team of state.teams) {
    if (team.isHuman) continue;
    if (lot.passedTeamIds?.includes(team.id)) continue;

    const check = canTeamBidOnLot(team, lot, state.rules, nextBid);
    if (!check.ok) continue;

    const maxVal = computeAiValuation(team, lot, state);
    if (nextBid <= maxVal) {
      const headroom = maxVal - nextBid;
      eligible.push({ team, headroom, nextBid });
    }
  }

  if (eligible.length === 0) return null;

  eligible.sort((a, b) => b.headroom - a.headroom);
  const topPool = eligible.slice(0, Math.min(2, eligible.length));
  const chosen = topPool[Math.floor(Math.random() * topPool.length)];
  return {
    teamId: chosen.team.id,
    amount: chosen.nextBid,
  };
}

export function shouldAiUseRtm(team, lot, state) {
  if (!team || team.isHuman || (team.rtmCards || 0) <= 0) return false;
  const val = computeAiValuation(team, lot, state);
  const mon = lot.pokemon;
  const existingRoles = new Set(team.squad.map((m) => m.role));
  const highPriority = mon.ovr >= 85 || !existingRoles.has(mon.role) || mon.isLegendary;
  return highPriority && lot.currentBid <= val * 1.12;
}

export function getAiQuip(eventType, team, lot) {
  const monName = lot.pokemon.name;
  const price = formatMoney(lot.currentBid);
  const soldQuips = [
    `${team.ownerName}: "Welcome to ${team.name}, ${monName}! Worth every Rupee of ${price}."`,
    `${team.ownerName}: "Secured ${monName} at ${price} — massive signing for our squad."`,
    `${team.ownerName}: "You can't outlast ${team.name} in a bidding war!"`,
  ];
  const warQuips = [
    `${team.ownerName}: "Not letting ${monName} go cheap — raising the paddle!"`,
    `${team.ownerName}: "We saved purse specifically for ${monName}."`,
    `${team.ownerName}: "${monName} fits our starting six. Keep bidding!"`,
  ];
  const pool = eventType === 'sold' ? soldQuips : warQuips;
  return pool[Math.floor(Math.random() * pool.length)];
}
