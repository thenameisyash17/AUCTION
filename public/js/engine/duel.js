import { getEffectiveness } from './battleSim.js';

const TYPE_STANDARD_MOVE = {
  Electric: 'Thunderbolt',
  Fire: 'Flamethrower',
  Water: 'Hydro Pulse',
  Grass: 'Energy Ball',
  Psychic: 'Psychic',
  Dragon: 'Dragon Claw',
  Dark: 'Dark Pulse',
  Ghost: 'Shadow Ball',
  Fighting: 'Aura Sphere',
  Steel: 'Iron Tail',
  Ice: 'Ice Beam',
  Fairy: 'Moonblast',
  Rock: 'Stone Edge',
  Ground: 'Earth Power',
  Flying: 'Air Slash',
  Bug: 'Bug Buzz',
  Poison: 'Sludge Bomb',
  Normal: 'Hyper Fang',
  // Marvel traits
  Tech: 'Repulsor Blast',
  Cosmic: 'Cosmic Nova',
  Energy: 'Photon Surge',
  Gamma: 'Gamma Smash',
  Vibranium: 'Kinetic Pulse',
  Magic: 'Eldritch Bolt',
  Mutant: 'Omega Pulse',
  Villain: 'Doomsday Ray',
  Asgard: 'Bifrost Lightning',
  Melee: 'Combo Strike',
  Stealth: 'Shadow Ambush',
  Agility: 'Acrobatic Kick',
  Weapon: 'Arsenal Barrage',
  Hero: 'Heroic Charge',
};

const TYPE_COVERAGE_MOVE = {
  Electric: { name: 'Iron Tail', type: 'Steel' },
  Fire: { name: 'Dragon Claw', type: 'Dragon' },
  Water: { name: 'Ice Beam', type: 'Ice' },
  Grass: { name: 'Sludge Bomb', type: 'Poison' },
  Psychic: { name: 'Shadow Ball', type: 'Ghost' },
  Dragon: { name: 'Thunder Fang', type: 'Electric' },
  Dark: { name: 'Steel Wing', type: 'Steel' },
  Ghost: { name: 'Dazzling Gleam', type: 'Fairy' },
  Fighting: { name: 'Rock Slide', type: 'Rock' },
  Steel: { name: 'Earthquake', type: 'Ground' },
  Ice: { name: 'Water Pulse', type: 'Water' },
  Fairy: { name: 'Psyshock', type: 'Psychic' },
  Rock: { name: 'Brick Break', type: 'Fighting' },
  Ground: { name: 'Crunch', type: 'Dark' },
  Flying: { name: 'Steel Wing', type: 'Steel' },
  Bug: { name: 'Aerial Ace', type: 'Flying' },
  Poison: { name: 'Night Slash', type: 'Dark' },
  Normal: { name: 'Close Combat', type: 'Fighting' },
  // Marvel coverage moves
  Tech: { name: 'Photon Cannon', type: 'Energy' },
  Cosmic: { name: 'Astral Burst', type: 'Magic' },
  Energy: { name: 'Arc Overload', type: 'Tech' },
  Gamma: { name: 'Thunderclap', type: 'Melee' },
  Vibranium: { name: 'Panther Claw', type: 'Melee' },
  Magic: { name: 'Mirror Dimension', type: 'Cosmic' },
  Mutant: { name: 'Telekinetic Crush', type: 'Energy' },
  Villain: { name: 'Hex Disruption', type: 'Magic' },
  Asgard: { name: 'Stormbreaker Cleave', type: 'Weapon' },
  Melee: { name: 'Stealth Counter', type: 'Stealth' },
  Stealth: { name: 'Tactical Blade', type: 'Weapon' },
  Agility: { name: 'Web Slam', type: 'Melee' },
  Weapon: { name: 'Valkyrie Dash', type: 'Agility' },
  Hero: { name: 'Shield Ricochet', type: 'Vibranium' },
};

const MARVEL_TRAIT_CHART = {
  Cosmic: { Melee: 2, Stealth: 2, Cosmic: 0.5 },
  Magic: { Tech: 2, Gamma: 2, Vibranium: 0.5 },
  Tech: { Agility: 2, Villain: 2, Magic: 0.5 },
  Gamma: { Tech: 2, Weapon: 2, Magic: 0.5 },
  Vibranium: { Energy: 2, Weapon: 2, Cosmic: 0.5 },
  Energy: { Mutant: 2, Stealth: 2, Vibranium: 0.5 },
  Asgard: { Villain: 2, Melee: 2 },
  Villain: { Hero: 2, Agility: 2 },
  Mutant: { Tech: 2, Weapon: 2 },
  Hero: { Villain: 2, Stealth: 2 },
  Stealth: { Magic: 2, Energy: 2 },
  Weapon: { Agility: 2, Melee: 2 },
};

export function getDuelMoveMultiplier(moveType, defenderTypes = []) {
  const pokMult = getEffectiveness(moveType, defenderTypes);
  if (pokMult !== 1) return pokMult;
  const chart = MARVEL_TRAIT_CHART[moveType];
  if (!chart) return 1;
  let mult = 1;
  for (const dt of defenderTypes) {
    if (chart[dt] !== undefined) mult *= chart[dt];
  }
  return mult;
}

export function buildDuelMoves(mon, isMarvel = false) {
  const primaryType = mon.types?.[0] || (isMarvel ? 'Hero' : 'Normal');
  const secondaryType = mon.types?.[1] || null;
  const stdName = TYPE_STANDARD_MOVE[primaryType] || `${primaryType} Strike`;
  const cov = secondaryType
    ? { name: TYPE_STANDARD_MOVE[secondaryType] || `${secondaryType} Strike`, type: secondaryType }
    : (TYPE_COVERAGE_MOVE[primaryType] || { name: 'Tactical Strike', type: isMarvel ? 'Melee' : 'Steel' });

  return [
    {
      id: 'quick',
      name: isMarvel ? 'Quick Strike' : 'Quick Attack',
      type: isMarvel ? 'Agility' : 'Normal',
      baseDmg: 12,
      powerCost: 8,
      defDrop: 8,
      maxUses: 5,
      usesLeft: 5,
    },
    {
      id: 'primary',
      name: stdName === mon.signatureMove ? `${primaryType} Burst` : stdName,
      type: primaryType,
      baseDmg: 26,
      powerCost: 16,
      defDrop: 15,
      maxUses: 4,
      usesLeft: 4,
    },
    {
      id: 'cover',
      name: cov.name === mon.signatureMove ? `${cov.type} Smash` : cov.name,
      type: cov.type,
      baseDmg: 28,
      powerCost: 16,
      defDrop: 18,
      maxUses: 4,
      usesLeft: 4,
    },
    {
      id: 'sig',
      name: mon.signatureMove || `${primaryType} Ultima`,
      type: primaryType,
      baseDmg: 40,
      powerCost: 22,
      defDrop: 24,
      maxUses: 2,
      usesLeft: 2,
    },
  ];
}

function makeFighter(mon, isMarvel = false) {
  const maxHp = Math.max(92, Math.min(172, Math.round(72 + (mon.stats?.hp || 75) * 0.36 + Math.max(0, mon.ovr - 70) * 1.45)));
  return {
    dex: mon.dex,
    name: mon.name,
    types: mon.types || [isMarvel ? 'Hero' : 'Normal'],
    role: mon.role,
    ovr: mon.ovr,
    stats: mon.stats,
    ability: mon.ability,
    signatureMove: mon.signatureMove,
    shiny: Boolean(mon.shiny),
    isLegendary: Boolean(mon.isLegendary),
    hp: maxHp,
    maxHp,
    powerPct: 100,
    defPct: 100,
    fainted: false,
    faintReason: '',
    moves: buildDuelMoves(mon, isMarvel),
  };
}

export function createBattleState(teams, categoryId = 'pokemon_battle') {
  const isMarvel = categoryId === 'marvel_battle';
  const sides = (teams || []).slice(0, 2).map((t) => ({
    teamId: t.id,
    teamName: t.name,
    short: t.short,
    color: t.color,
    emblemDex: t.emblemDex,
    isHuman: Boolean(t.isHuman),
    playerId: t.playerId,
    leadPicked: !t.isHuman,
    activeIdx: 0,
    roster: (t.squad || []).slice(0, 3).map((m) => makeFighter(m, isMarvel)),
  }));

  const bothReady = sides.every((s) => s.leadPicked);
  const spd0 = sides[0]?.roster[0]?.stats?.spe || 80;
  const spd1 = sides[1]?.roster[0]?.stats?.spe || 80;
  const firstTurnTeamId = spd0 >= spd1 ? sides[0]?.teamId : sides[1]?.teamId;

  return {
    categoryId,
    title: isMarvel ? 'Marvel 1v1 Battle Arena' : '1v1 Pokémon Battle Arena',
    unitNoun: isMarvel ? 'Hero' : 'Pokémon',
    status: bothReady ? 'ACTIVE' : 'PICK_LEAD',
    turnNumber: 1,
    turnTeamId: firstTurnTeamId,
    winnerTeamId: null,
    sides,
    log: [
      bothReady
        ? `${sides[0]?.teamName || 'P1'} vs ${sides[1]?.teamName || 'P2'} — Battle Begins!`
        : `Both teams: select your starting ${isMarvel ? 'Hero' : 'Pokémon'} from your 3 drafted picks!`,
    ],
  };
}

function nextAliveIndex(roster) {
  return roster.findIndex((f) => !f.fainted && f.hp > 0 && f.powerPct > 0 && f.moves.some((m) => m.usesLeft > 0));
}

export function selectLeadPokemon(battle, teamId, slotIdx) {
  if (!battle || (battle.status !== 'PICK_LEAD' && battle.status !== 'ACTIVE')) {
    return { ok: false, reason: 'Battle is finished' };
  }
  const side = battle.sides.find((s) => s.teamId === teamId);
  if (!side) return { ok: false, reason: 'Team not found' };
  const idx = Number(slotIdx);
  const mon = side.roster[idx];
  if (!mon || mon.fainted) return { ok: false, reason: `Invalid ${battle.unitNoun || 'fighter'}` };

  side.activeIdx = idx;
  side.leadPicked = true;

  if (battle.status === 'PICK_LEAD') {
    battle.log.unshift(`${side.short} selected ${mon.name} to lead!`);
    if (battle.sides.every((s) => s.leadPicked)) {
      battle.status = 'ACTIVE';
      const f0 = battle.sides[0].roster[battle.sides[0].activeIdx];
      const f1 = battle.sides[1].roster[battle.sides[1].activeIdx];
      battle.turnTeamId = (f0?.stats?.spe || 80) >= (f1?.stats?.spe || 80)
        ? battle.sides[0].teamId
        : battle.sides[1].teamId;
      battle.log.unshift(`⚔️ ${f0?.name} vs ${f1?.name} — Battle Start!`);
    }
    if (battle.log.length > 16) battle.log.length = 16;
    return { ok: true };
  }

  return executeBattleTurn(battle, teamId, { switchIndex: idx });
}

export function executeBattleTurn(battle, actingTeamId, { moveIndex = 0, switchIndex = null } = {}) {
  if (!battle || battle.status !== 'ACTIVE') {
    return { ok: false, reason: battle?.status === 'PICK_LEAD' ? 'Select starting fighter first' : 'Battle finished' };
  }
  if (battle.turnTeamId !== actingTeamId) {
    return { ok: false, reason: 'Wait for your turn' };
  }

  const atkSideIdx = battle.sides.findIndex((s) => s.teamId === actingTeamId);
  const defSideIdx = atkSideIdx === 0 ? 1 : 0;
  const atkSide = battle.sides[atkSideIdx];
  const defSide = battle.sides[defSideIdx];
  if (!atkSide || !defSide) return { ok: false, reason: 'Invalid teams' };

  if (switchIndex !== null && switchIndex !== undefined) {
    const idx = Number(switchIndex);
    const target = atkSide.roster[idx];
    if (!target || target.fainted || idx === atkSide.activeIdx) {
      return { ok: false, reason: `Cannot switch to that ${battle.unitNoun || 'fighter'}` };
    }
    atkSide.activeIdx = idx;
    battle.log.unshift(`${atkSide.short} sent out ${target.name} (HP ${target.hp}, PWR ${target.powerPct}%)!`);
    if (battle.log.length > 16) battle.log.length = 16;
    battle.turnNumber += 1;
    battle.turnTeamId = defSide.teamId;
    return { ok: true };
  }

  const attacker = atkSide.roster[atkSide.activeIdx];
  const defender = defSide.roster[defSide.activeIdx];
  if (!attacker || attacker.fainted || !defender || defender.fainted) {
    return { ok: false, reason: 'No active fighter ready' };
  }

  const move = attacker.moves[Number(moveIndex)];
  if (!move) return { ok: false, reason: 'Invalid attack' };
  if (move.usesLeft <= 0) {
    return { ok: false, reason: `${move.name} has 0 uses left! Pick another attack.` };
  }

  const rawMult = getDuelMoveMultiplier(move.type, defender.types);
  const typeMult = rawMult >= 2 ? 1.4 : rawMult <= 0.5 ? 0.72 : 1.0;
  const powerScale = 0.45 + 0.55 * (attacker.powerPct / 100);
  const defScale = 100 / (60 + defender.defPct * 0.4);
  const ovrGap = (attacker.ovr || 85) - (defender.ovr || 85);
  const realityMult = Math.max(0.32, Math.min(2.15, Math.pow(1.045, ovrGap)));

  const damage = Math.max(4, Math.round(move.baseDmg * powerScale * defScale * typeMult * realityMult));

  move.usesLeft = Math.max(0, move.usesLeft - 1);
  attacker.powerPct = Math.max(0, attacker.powerPct - move.powerCost);
  defender.hp = Math.max(0, defender.hp - damage);
  defender.defPct = Math.max(20, defender.defPct - move.defDrop);

  const multNote = typeMult >= 2 ? ' (Super Effective!)' : typeMult <= 0.5 ? ' (Resisted)' : '';
  battle.log.unshift(
    `${attacker.name} used ${move.name}${multNote} [${move.usesLeft}/${move.maxUses}]: -${damage} HP & -${move.defDrop}% DEF on ${defender.name} · ${attacker.name} ATK Power ${attacker.powerPct}%`
  );

  if (defender.hp <= 0) {
    defender.fainted = true;
    defender.faintReason = 'HP 0';
    battle.log.unshift(`💥 ${defender.name} (${defSide.short}) was knocked out!`);
    const nextDef = nextAliveIndex(defSide.roster);
    if (nextDef >= 0) {
      defSide.activeIdx = nextDef;
      battle.log.unshift(`${defSide.short} sent out ${defSide.roster[nextDef].name}!`);
    } else {
      battle.status = 'FINISHED';
      battle.winnerTeamId = atkSide.teamId;
      battle.log.unshift(`🏆 ${atkSide.teamName} wins the 1v1 Battle!`);
      if (battle.log.length > 16) battle.log.length = 16;
      return { ok: true, finished: true };
    }
  }

  const anyMoveLeft = attacker.moves.some((m) => m.usesLeft > 0);
  if (attacker.powerPct <= 0 || !anyMoveLeft) {
    attacker.fainted = true;
    attacker.faintReason = !anyMoveLeft ? 'All Moves 0' : 'Power 0%';
    battle.log.unshift(`⚡ ${attacker.name} (${atkSide.short}) reached 0 power and collapsed!`);
    const nextAtk = nextAliveIndex(atkSide.roster);
    if (nextAtk >= 0) {
      atkSide.activeIdx = nextAtk;
      battle.log.unshift(`${atkSide.short} sent out ${atkSide.roster[nextAtk].name}!`);
    } else {
      battle.status = 'FINISHED';
      battle.winnerTeamId = defSide.teamId;
      battle.log.unshift(`🏆 ${defSide.teamName} wins the 1v1 Battle!`);
      if (battle.log.length > 16) battle.log.length = 16;
      return { ok: true, finished: true };
    }
  }

  if (battle.log.length > 16) battle.log.length = 16;
  battle.turnNumber += 1;
  battle.turnTeamId = defSide.teamId;
  return { ok: true };
}

export function pickAiBattleMove(battle, aiTeamId) {
  const aiSide = battle?.sides?.find((s) => s.teamId === aiTeamId);
  const oppSide = battle?.sides?.find((s) => s.teamId !== aiTeamId);
  const aiMon = aiSide?.roster[aiSide.activeIdx];
  const oppMon = oppSide?.roster[oppSide.activeIdx];
  if (!aiMon || !oppMon) return { moveIndex: 0 };

  const usable = aiMon.moves
    .map((m, idx) => ({ m, idx }))
    .filter(({ m }) => m.usesLeft > 0);
  if (usable.length === 0) return { moveIndex: 0 };

  let bestIdx = usable[0].idx;
  let bestScore = -1;
  for (const { m, idx } of usable) {
    const mult = getDuelMoveMultiplier(m.type, oppMon.types);
    const suicidePenalty =
      aiMon.powerPct <= m.powerCost && oppMon.hp > 35 && aiSide.roster.filter((f) => !f.fainted).length <= 1
        ? 0.2
        : 1;
    const score = m.baseDmg * mult * suicidePenalty;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  }
  return { moveIndex: bestIdx };
}
