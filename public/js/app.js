import {
  BADGE_COLORS,
  CATEGORIES,
  deriveFranchiseShort,
  getCategoryConfig,
  getItemArtwork,
  getItemDirectArtwork,
  getItemFallbackSvg,
  getUnknownProfileSvg,
  isDuelCategory,
  isQuizCategory,
  pickRandomPowerfulEmblem,
} from './data/categories.js';
import {
  FORMAT_PRESETS,
  MIN_BASE_PRICE,
  MODE_PRESETS,
  allTeamsFull,
  allTeamsMeetMinimum,
  canTeamBidOnLot,
  createInitialAuctionState,
  formatMoney,
  getMaxAllowedBid,
  getNextBidIncrement,
  getPoolScarcity,
  getRequiredNextBid,
  resolveAuctionFormat,
  roundCr,
} from './engine/auction.js';
import { computeAiValuation, getAiQuip, pickAiBidder } from './engine/ai.js';
import { analyzeSquad, computeLiveWinProbabilities, computeRoleCategoryWinRates, getEffectiveness, simulateChampionship } from './engine/battleSim.js';
import { createBattleState, executeBattleTurn, getDuelMoveMultiplier, pickAiBattleMove, selectLeadPokemon } from './engine/duel.js';
import { advanceQuizQuestion, createQuizState, pickAiQuizBuzz, submitQuizAnswer } from './engine/quiz.js';
import { soundEngine } from './engine/sound.js';
import { MultiplayerClient } from './net/multiplayer.js';

const FALLBACK_ART_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <circle cx="60" cy="60" r="52" fill="#1E293B" stroke="#475569" stroke-width="4"/>
    <path d="M8 60 A52 52 0 0 1 112 60 Z" fill="#EF4444"/>
    <rect x="8" y="56" width="104" height="8" fill="#0F172A"/>
    <circle cx="60" cy="60" r="15" fill="#F8FAFC" stroke="#0F172A" stroke-width="5"/>
  </svg>`
)}`;

const mpClient = new MultiplayerClient();

const appState = {
  view: 'LOBBY', // LOBBY | WAITING | AUCTION | FINALE
  playMode: 'solo', // solo | create | join
  lobby: {
    playerName: '',
    categoryId: 'pokemon',
    joinCategoryId: null,
    franchiseId: 'kanto',
    franchiseName: '',
    franchiseNameDirty: false,
    franchiseEmblems: {},
    formatId: 'quick',
    squadSize: 0,
    customPurse: 0,
    customPurseDirty: false,
    customTeamsMode: false,
    customSquadMode: false,
    modeId: 'mega',
    franchiseCount: 6,
    includeAi: true,
    joinCode: '',
    takenFranchiseIds: [],
    openRooms: [],
  },
  poolFilter: 'all',
  poolSearch: '',
  isMultiplayer: false,
  myTeamId: 'kanto',
  room: null,
  auction: null,
  activeRightTab: 'squad', // squad | teams | feed
  selectedInspectTeamId: null,
  lastRenderedLotId: null,
  lastRenderedStatus: null,
  lastRenderedBidCount: -1,
  lastTickWholeSec: -1,
  soloInterval: null,
  soloLastTick: 0,
  soloAiCooldown: 0,
  personalWinRate: null,
  personalWinRateTimer: null,
  adminDrawerOpen: false,
  reactMenuOpen: false,
  lastRenderedReactionId: null,
  lastLocalReactionAt: 0,
  mpTimerAnchor: null,
  mpTimerInterval: null,
  quiz: null,
  soloQuizInterval: null,
  soloQuizLastTick: 0,
  soloQuizAiCooldown: 0,
  lastTimerRenderKey: '',
};
const prefetchedArtUrls = new Set();
function prefetchArtOnce(src) {
  if (!src || prefetchedArtUrls.has(src)) return;
  prefetchedArtUrls.add(src);
  if (prefetchedArtUrls.size > 160) prefetchedArtUrls.clear();
  const img = new Image();
  img.referrerPolicy = 'no-referrer';
  img.decoding = 'async';
  img.src = src;
}

function isYashAdmin() {
  const mpName = appState.isMultiplayer && appState.room
    ? appState.room.players?.find((p) => p.id === mpClient.playerId)?.name
    : '';
  const teamOwner = appState.auction?.teams?.find((t) => t.id === appState.myTeamId)?.ownerName || '';
  const lobbyName = appState.lobby?.playerName || '';
  return [mpName, teamOwner, lobbyName].some(
    (n) => ['yash', 'ash'].includes(String(n || '').trim().toLowerCase())
  );
}

function computeLotWinImpact(st, lot, teamId) {
  if (!st?.teams || !lot?.pokemon) return null;
  const beforeRates = computeLiveWinProbabilities(st.teams, st.rules);
  const beforeEntry = beforeRates.find((r) => r.team.id === teamId);
  if (!beforeEntry) return null;

  const price = lot.currentBid > 0 ? lot.currentBid : lot.basePrice;
  const simTeams = st.teams.map((t) => {
    if (t.id !== teamId) return t;
    return {
      ...t,
      purse: roundCr(Math.max(0, t.purse - price)),
      legendaryCount: t.legendaryCount + (lot.pokemon.isLegendary ? 1 : 0),
      squad: [...t.squad, { ...lot.pokemon, pricePaid: price, retained: false }],
    };
  });

  const afterRates = computeLiveWinProbabilities(simTeams, st.rules);
  const afterEntry = afterRates.find((r) => r.team.id === teamId);
  if (!afterEntry) return null;
  return {
    team: beforeEntry.team,
    beforeProb: beforeEntry.winProb,
    afterProb: afterEntry.winProb,
    delta: afterEntry.winProb - beforeEntry.winProb,
    beforeRank: beforeEntry.rank,
    afterRank: afterEntry.rank,
  };
}

function renderYashAnalyticsDrawer() {
  const existing = document.getElementById('yash-analytics-drawer');
  const st = appState.auction;
  if (appState.view !== 'AUCTION' || !appState.adminDrawerOpen || !isYashAdmin() || !st) {
    if (existing) existing.remove();
    return;
  }

  let drawer = existing;
  if (!drawer) {
    drawer = document.createElement('aside');
    drawer.id = 'yash-analytics-drawer';
    drawer.className = 'yash-analytics-drawer';
    drawer.innerHTML = `
      <div class="yash-drawer-head">
        <div class="yash-drawer-title">📊 Live Win Tracker</div>
        <button id="btn-close-yash-drawer" class="btn-close" style="width:26px;height:26px;font-size:0.8rem;" type="button" aria-label="Close">✕</button>
      </div>
      <div id="yash-drawer-live"></div>
      <div id="yash-drawer-powers" class="yash-section"></div>
    `;
    document.body.appendChild(drawer);
    document.getElementById('btn-close-yash-drawer')?.addEventListener('click', () => {
      appState.adminDrawerOpen = false;
      renderYashAnalyticsDrawer();
    });
  }

  const prevDrawerScroll = drawer.scrollTop;
  const lot = st.currentLot;
  const catId = st.rules.categoryId || 'pokemon';
  const cat = getCategoryConfig(catId);
  const maxPoolOvr = Math.max(...cat.pool.map((p) => p.ovr || 90), 85);
  const liveRates = computeLiveWinProbabilities(st.teams, st.rules);
  const roleLeaders = computeRoleCategoryWinRates(st.teams, st.rules);
  const myImpact = lot ? computeLotWinImpact(st, lot, appState.myTeamId) : null;
  const lotPowerRate = lot ? computeCharacterPowerRate(lot.pokemon, maxPoolOvr) : 0;

  const ownerByDex = new Map();
  for (const t of st.teams) {
    for (const m of t.squad) ownerByDex.set(m.dex, t.short);
  }
  const rankedPool = [...cat.pool]
    .map((p) => ({
      ...p,
      powerRate: computeCharacterPowerRate(p, maxPoolOvr),
      ownerShort: ownerByDex.get(p.dex) || null,
    }))
    .sort((a, b) => b.powerRate - a.powerRate || (b.ovr || 0) - (a.ovr || 0));

  const myTeamObj = st.teams.find((t) => t.id === appState.myTeamId);
  const myVal = lot && myTeamObj ? computeAiValuation(myTeamObj, lot, st) : 0;
  const rivalVals = lot
    ? st.teams
        .filter((t) => t.id !== appState.myTeamId)
        .map((t) => computeAiValuation(t, lot, st))
    : [];
  const rivalMaxVal = rivalVals.length > 0 ? Math.max(...rivalVals) : 0;
  const bestBuyPrice = lot
    ? roundCr(Math.max(lot.basePrice, Math.min(getMaxAllowedBid(myTeamObj, st.rules), (myVal + Math.max(lot.basePrice, rivalMaxVal)) / 2 || myVal)))
    : 0;

  // Compute top 3 teams that benefit most from winning this character
  const topImpacts = lot
    ? st.teams
        .map((t) => computeLotWinImpact(st, lot, t.id))
        .filter(Boolean)
        .sort((a, b) => b.delta - a.delta || b.afterProb - a.afterProb)
        .slice(0, 3)
    : [];

  const fmtDelta = (d) => {
    if (d > 0) return `<span class="yash-delta-pill pos">+${d}%</span>`;
    if (d < 0) return `<span class="yash-delta-pill neg">${d}%</span>`;
    return `<span class="yash-delta-pill zero">0%</span>`;
  };

  const totalSignedCount = st.teams.reduce((sum, t) => sum + t.squad.length, 0);
  const powersKey = `${catId}:${totalSignedCount}`;
  const liveContainer = document.getElementById('yash-drawer-live');
  const powersContainer = document.getElementById('yash-drawer-powers');

  if (liveContainer) {
    liveContainer.innerHTML = `
    ${
      lot
        ? `<div class="yash-section">
            <div class="yash-section-label">
              <span>${escapeHtml(lot.pokemon.name)} · ⚡ ${lotPowerRate}% Power (OVR ${lot.pokemon.ovr})</span>
              <span>${formatMoney(lot.currentBid > 0 ? lot.currentBid : lot.basePrice)}</span>
            </div>
            <div class="yash-impact-row" style="background:#EEF2FF;padding:5px 7px;border-radius:7px;margin-bottom:5px;font-weight:700;">
              <span>💎 Best Buy Price</span>
              <span style="font-family:var(--font-mono);color:#1D4ED8;">${formatMoney(bestBuyPrice)} <span style="font-weight:500;color:var(--text-muted);font-size:0.68rem;">(Target ${formatMoney(myVal)} · Rival ~${formatMoney(rivalMaxVal)})</span></span>
            </div>
            ${
              myImpact
                ? `<div class="yash-impact-row" style="font-weight:700;border-bottom:1px dashed var(--border);padding-bottom:6px;margin-bottom:4px;">
                    <span>You (${escapeHtml(myImpact.team.short)})</span>
                    <span>${myImpact.beforeProb}% → <strong>${myImpact.afterProb}%</strong> ${fmtDelta(myImpact.delta)}</span>
                  </div>`
                : ''
            }
            ${topImpacts
              .map(
                (imp) => `
              <div class="yash-impact-row">
                <span style="display:flex;align-items:center;gap:5px;min-width:0;">
                  ${renderTeamBadgeHtml(imp.team, catId, 18)}
                  <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(imp.team.name)}</span>
                </span>
                <span style="white-space:nowrap;">${imp.beforeProb}% → ${imp.afterProb}% ${fmtDelta(imp.delta)}</span>
              </div>
            `
              )
              .join('')}
          </div>`
        : ''
    }

    <div class="yash-section">
      <div class="yash-section-label">
        <span>Continuous Win Rate (Sold Only)</span>
        <span>${st.teams.length} Teams</span>
      </div>
      ${liveRates
        .map(
          (r) => `
        <div class="yash-odds-line">
          <div class="yash-odds-top">
            <span style="display:flex;align-items:center;gap:6px;min-width:0;">
              <strong>#${r.rank}</strong>
              ${renderTeamBadgeHtml(r.team, catId, 18)}
              <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:${r.team.id === appState.myTeamId ? '800' : '600'};">${escapeHtml(r.team.name)}</span>
              <span style="color:var(--text-muted);font-size:0.68rem;">(${r.count})</span>
            </span>
            <strong style="font-family:var(--font-mono);color:${r.rank === 1 && r.winProb > 0 ? '#15803D' : 'var(--text-main)'};">${r.winProb}%</strong>
          </div>
          <div class="odds-bar-track" style="height:5px;">
            <div class="odds-bar-fill" style="width:${r.winProb}%;background:${r.team.color}"></div>
          </div>
        </div>
      `
        )
        .join('')}
    </div>

    <div class="yash-section">
      <div class="yash-section-label"><span>Role Category Leaders</span></div>
      ${roleLeaders
        .map(
          (rc) => `
        <div class="yash-impact-row" style="font-size:0.73rem;">
          <span style="color:var(--text-secondary);font-weight:600;">${escapeHtml(rc.role)}</span>
          <span>${rc.winner ? `<strong>${escapeHtml(rc.winner.short)}</strong> (${rc.winnerProb}%)` : '—'}</span>
        </div>
      `
        )
        .join('')}
    </div>

    ${
      st.queue?.length > 0
        ? `<div class="yash-section">
            <div class="yash-section-label"><span>Next Up (${st.queue.length} Left)</span></div>
            ${st.queue
              .slice(0, 5)
              .map(
                (q, idx) => `
              <div class="yash-impact-row" style="font-size:0.73rem;">
                <span>${idx + 1}. <strong>${escapeHtml(q.pokemon.name)}</strong> (${computeCharacterPowerRate(q.pokemon, maxPoolOvr)}%)</span>
                <span style="font-family:var(--font-mono);color:var(--text-muted);">OVR ${q.pokemon.ovr} · ${formatMoney(q.basePrice)}</span>
              </div>
            `
              )
              .join('')}
          </div>`
        : ''
    }
  `;
  }

  if (powersContainer && powersContainer.dataset.powersKey !== powersKey) {
    const prevListScroll = document.getElementById('yash-power-list')?.scrollTop || 0;
    powersContainer.dataset.powersKey = powersKey;
    powersContainer.innerHTML = `
      <div class="yash-section-label">
        <span>All Character Power Rates</span>
        <span>${rankedPool.length} Total</span>
      </div>
      <div id="yash-power-list" style="max-height:210px;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:4px;padding-right:2px;">
        ${rankedPool
          .map((p) => {
            const pCol = p.powerRate >= 85 ? '#15803D' : p.powerRate >= 65 ? '#1D4ED8' : '#B45309';
            return `
          <div class="yash-impact-row" style="font-size:0.72rem;padding:2px 0;">
            <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              <strong>${escapeHtml(p.name)}</strong>
              <span style="color:var(--text-muted);">${p.ownerShort ? `· ${escapeHtml(p.ownerShort)}` : `· ${escapeHtml(p.role)}`}</span>
            </span>
            <span style="font-family:var(--font-mono);font-weight:700;color:${pCol};flex-shrink:0;">${p.powerRate}% (OVR ${p.ovr})</span>
          </div>
        `;
          })
          .join('')}
      </div>
    `;
    const newList = document.getElementById('yash-power-list');
    if (newList) newList.scrollTop = prevListScroll;
  }

  drawer.scrollTop = prevDrawerScroll;
}

function spawnFloatingReaction(emoji, senderName = '', teamColor = '#2563EB') {
  const panelCenter = document.querySelector('.panel-center');
  if (!panelCenter || appState.view !== 'AUCTION') return;
  const bubble = document.createElement('div');
  bubble.className = 'floating-react-bubble';
  const offsetRight = 14 + Math.floor(Math.random() * 54);
  bubble.style.right = `${offsetRight}px`;
  bubble.style.borderColor = teamColor || '#2563EB';
  bubble.innerHTML = `<span style="font-size:1.15rem;line-height:1;">${escapeHtml(emoji)}</span>${senderName ? `<span>${escapeHtml(senderName)}</span>` : ''}`;
  panelCenter.appendChild(bubble);
  setTimeout(() => bubble.remove(), 1900);
}

// Safe multi-step image fallback: proxy -> direct CDN -> SVG monogram
window.__imgFallback = (imgEl) => {
  if (!imgEl) return;
  const direct = imgEl.dataset.direct;
  const svg = imgEl.dataset.svg;
  if (direct && imgEl.dataset.triedDirect !== '1' && imgEl.src !== direct) {
    imgEl.dataset.triedDirect = '1';
    imgEl.src = direct;
    return;
  }
  imgEl.onerror = null;
  if (svg) imgEl.src = svg;
};

function buildImgAttrs(mon, catId) {
  const src = getItemArtwork(mon, catId, mon.shiny);
  const direct = getItemDirectArtwork(mon, catId, mon.shiny);
  const svg = getItemFallbackSvg(mon, catId);
  return `referrerpolicy="no-referrer" src="${src}" data-direct="${escapeHtml(direct)}" data-svg="${escapeHtml(svg)}" onerror="window.__imgFallback(this)"`;
}

function ensureLobbyFranchiseEmblems(catId) {
  const cat = getCategoryConfig(catId);
  if (!appState.lobby.franchiseEmblems[cat.id]) {
    appState.lobby.franchiseEmblems[cat.id] = {};
  }
  const map = appState.lobby.franchiseEmblems[cat.id];
  const used = new Set(Object.values(map).filter(Boolean).map(Number));
  for (const f of cat.franchises) {
    if (!map[f.id] || !cat.pool.some((p) => p.dex === Number(map[f.id]))) {
      const dex = pickRandomPowerfulEmblem(cat.id, used);
      if (dex) {
        map[f.id] = dex;
        used.add(dex);
      }
    }
  }
  return map;
}

function rerollLobbyFranchiseEmblem(catId, franchiseId) {
  const cat = getCategoryConfig(catId);
  const map = ensureLobbyFranchiseEmblems(cat.id);
  const currentDex = Number(map[franchiseId]);
  const exclude = new Set([currentDex]);
  const nextDex = pickRandomPowerfulEmblem(cat.id, exclude);
  if (nextDex) map[franchiseId] = nextDex;
  return nextDex;
}

function renderTeamBadgeHtml(team, catId = 'pokemon', size = 28, extraClass = '') {
  const cat = getCategoryConfig(catId);
  const color = team?.color || '#2563EB';
  const name = team?.name || 'Franchise';
  const short = team?.short || deriveFranchiseShort(name, 'FRM');
  if (team?.emblemDex === 'unknown' || team?.isUnknownProfile) {
    return `<span class="team-avatar ${extraClass}" style="width:${size}px;height:${size}px;border-color:${color};" title="${escapeHtml(name)} · Unknown Challenger Profile"><img src="${getUnknownProfileSvg()}" alt="Unknown Challenger" /></span>`;
  }
  const emblemItem = team?.emblemDex ? cat.pool.find((p) => p.dex === Number(team.emblemDex)) : null;
  if (emblemItem) {
    const isPoke = cat.id === 'pokemon' || cat.id === 'pokemon_battle';
    return `<span class="team-avatar ${isPoke ? 'is-pokemon' : ''} ${extraClass}" style="width:${size}px;height:${size}px;border-color:${color};" title="${escapeHtml(name)} · ${escapeHtml(emblemItem.name)}"><img ${buildImgAttrs(emblemItem, cat.id)} alt="${escapeHtml(name)}" /></span>`;
  }
  return `<div class="team-badge ${extraClass}" style="width:${size}px;height:${size}px;font-size:${Math.max(10, Math.round(size * 0.36))}px;background:${color}">${escapeHtml(short)}</div>`;
}

function computeCharacterPowerRate(mon, maxOvr = 99) {
  const base = Math.pow(Math.max(1, Number(mon?.ovr || 70) - 62), 1.25);
  const top = Math.pow(Math.max(1, Number(maxOvr || 99) - 62), 1.25);
  return Math.max(15, Math.min(100, Math.round((base / top) * 100)));
}

// DOM References
const el = {
  confettiCanvas: document.getElementById('confetti-canvas'),
  topbarStatus: document.getElementById('topbar-status'),
  btnPowerRates: document.getElementById('btn-power-rates'),
  btnPool: document.getElementById('btn-pool'),
  poolModal: document.getElementById('pool-modal'),
  btnClosePool: document.getElementById('btn-close-pool'),
  poolModalTitle: document.getElementById('pool-modal-title'),
  poolModalBody: document.getElementById('pool-modal-body'),
  detailsModal: document.getElementById('details-modal'),
  btnCloseDetails: document.getElementById('btn-close-details'),
  detailsModalTitle: document.getElementById('details-modal-title'),
  detailsModalBody: document.getElementById('details-modal-body'),
  btnRules: document.getElementById('btn-rules'),
  btnCloseRules: document.getElementById('btn-close-rules'),
  rulesModal: document.getElementById('rules-modal'),
  btnSound: document.getElementById('btn-sound'),
  soundIcon: document.getElementById('sound-icon'),
  soundLabel: document.getElementById('sound-label'),
  btnFinishEarly: document.getElementById('btn-finish-early'),
  btnExit: document.getElementById('btn-exit'),
  viewLobby: document.getElementById('view-lobby'),
  viewWaiting: document.getElementById('view-waiting'),
  viewAuction: document.getElementById('view-auction'),
  viewBattle: document.getElementById('view-battle'),
  viewQuiz: document.getElementById('view-quiz'),
  viewFinale: document.getElementById('view-finale'),
  franchiseStandings: document.getElementById('franchise-standings'),
  leagueCapPill: document.getElementById('league-cap-pill'),
  personalWinrateBanner: document.getElementById('personal-winrate-banner'),
  potHeader: document.getElementById('pot-header'),
  spotlightStage: document.getElementById('spotlight-stage'),
  bidControls: document.getElementById('bid-controls'),
  rightPanelBody: document.getElementById('right-panel-body'),
  toastContainer: document.getElementById('toast-container'),
};

// ================= CONFETTI FX =================
function launchConfetti(colorHex = '#FACC15') {
  const canvas = el.confettiCanvas;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = [colorHex, '#FACC15', '#38BDF8', '#10B981', '#F472B6', '#FFFFFF'];
  const pieces = Array.from({ length: 85 }, () => ({
    x: canvas.width * (0.3 + Math.random() * 0.4),
    y: canvas.height * 0.38,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 13 - 4,
    size: 5 + Math.random() * 6,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.25,
    alpha: 1,
  }));

  let frame = 0;
  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.36;
      p.rot += p.vRot;
      p.alpha -= 0.012;
      if (p.alpha > 0 && p.y < canvas.height + 20) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
    }
    frame++;
    if (alive && frame < 140) {
      requestAnimationFrame(step);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  requestAnimationFrame(step);
}

// ================= TOASTS & UTILS =================
function showToast(message, type = 'info') {
  const div = document.createElement('div');
  div.className = `toast ${type}`;
  div.textContent = message;
  el.toastContainer.appendChild(div);
  setTimeout(() => div.remove(), 3200);
}

function nowTimeStr() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

let lastBackdropKey = '';
function updateUniverseBackdrop(catId = 'pokemon') {
  const host = document.getElementById('universe-backdrop');
  if (!host) return;
  if (lastBackdropKey === 'tura-clean') return;
  lastBackdropKey = 'tura-clean';
  host.innerHTML = '';
}

function switchView(nextView) {
  appState.view = nextView;
  el.viewLobby.classList.toggle('hidden', nextView !== 'LOBBY');
  el.viewWaiting.classList.toggle('hidden', nextView !== 'WAITING');
  el.viewAuction.classList.toggle('hidden', nextView !== 'AUCTION');
  el.viewBattle?.classList.toggle('hidden', nextView !== 'BATTLE');
  el.viewQuiz?.classList.toggle('hidden', nextView !== 'QUIZ');
  el.viewFinale.classList.toggle('hidden', nextView !== 'FINALE');

  el.btnExit.classList.toggle('hidden', nextView === 'LOBBY');
  const isHostOrSolo = !appState.isMultiplayer || (appState.room?.hostId && appState.room.hostId === mpClient.playerId);
  el.btnFinishEarly.classList.toggle('hidden', nextView !== 'AUCTION' || !isHostOrSolo);
  if (nextView !== 'AUCTION') {
    stopMpTimerLoop();
    appState.adminDrawerOpen = false;
    appState.reactMenuOpen = false;
    renderYashAnalyticsDrawer();
  }
  renderTopbarStatus();
}

function renderTopbarStatus() {
  el.btnPowerRates?.classList.add('hidden');
  const activeCatId =
    appState.view === 'LOBBY'
      ? (appState.playMode === 'join' ? (appState.lobby.joinCategoryId || appState.lobby.categoryId) : appState.lobby.categoryId)
      : (appState.auction?.rules?.categoryId || appState.quiz?.categoryId || appState.room?.config?.categoryId || appState.lobby.categoryId);
  updateUniverseBackdrop(activeCatId);
  if (appState.view === 'LOBBY') {
    el.topbarStatus.innerHTML = '';
    return;
  }
  if (appState.view === 'WAITING' && appState.room) {
    el.topbarStatus.innerHTML = `<span class="status-chip"><span class="status-dot"></span> Room ${escapeHtml(appState.room.code)}</span>`;
    return;
  }
  if (appState.view === 'AUCTION' && appState.auction) {
    const st = appState.auction;
    el.topbarStatus.innerHTML = `<span class="status-chip">Lot ${st.lotsCompleted + 1} · ${st.queue.length + 1} left</span>`;
    return;
  }
  if (appState.view === 'BATTLE' && appState.auction?.battle) {
    el.topbarStatus.innerHTML = `<span class="status-chip">⚔️ ${escapeHtml(appState.auction.battle.title || '1v1 Battle')} · Turn ${appState.auction.battle.turnNumber}</span>`;
    return;
  }
  if (appState.view === 'QUIZ' && appState.quiz) {
    const qz = appState.quiz;
    el.topbarStatus.innerHTML = `<span class="status-chip">🧠 Q ${Math.min(qz.currentIdx + 1, qz.totalQuestions)}/${qz.totalQuestions} · ${qz.totalBankSize}+ Bank</span>`;
    return;
  }
  if (appState.view === 'FINALE') {
    el.topbarStatus.innerHTML = `<span class="status-chip">🏆 Results</span>`;
  }
}

// ================= LOBBY RENDERER =================
function renderLobby() {
  const l = appState.lobby;
  const activeCatId = appState.playMode === 'join' ? (l.joinCategoryId || l.categoryId) : l.categoryId;
  const cat = getCategoryConfig(activeCatId);
  updateUniverseBackdrop(activeCatId);
  const franchises = cat.franchises;
  if (!franchises.some((f) => f.id === l.franchiseId)) {
    l.franchiseId = franchises[0].id;
  }
  const emblemMap = ensureLobbyFranchiseEmblems(cat.id);
  const selectedBase = franchises.find((f) => f.id === l.franchiseId) || franchises[0];
  if (!l.franchiseNameDirty) {
    l.franchiseName = selectedBase.name;
  }
  const effectiveFranchiseName = (l.franchiseName || '').trim() || selectedBase.name;
  const selectedEmblemDex = emblemMap[selectedBase.id];
  const selectedEmblemItem = cat.pool.find((p) => p.dex === Number(selectedEmblemDex));
  const takenSet = new Set(l.takenFranchiseIds || []);
  const allBaseTaken = appState.playMode === 'join' && franchises.length > 0 && franchises.every((f) => takenSet.has(f.id));
  if (appState.playMode === 'join' && !allBaseTaken && takenSet.has(selectedBase.id)) {
    const firstFree = franchises.find((f) => !takenSet.has(f.id));
    if (firstFree) l.franchiseId = firstFree.id;
  }

  el.viewLobby.innerHTML = `
    <div class="lobby-hero">
      <div class="lobby-kicker">YASH · Multiverse Draft</div>
      <h1>Build Your Dream ${escapeHtml(cat.name)} Franchise</h1>
      <p>Clean, fast mock auction room — manage your ₹ purse, build a balanced squad with no tier limits, bid against smart AI or friends, and simulate the Championship.</p>
    </div>

    <div class="lobby-grid">
      <div class="lobby-card">
        <div class="playmode-tabs">
          <button class="playmode-tab ${appState.playMode === 'solo' ? 'active' : ''}" data-playmode="solo">Solo vs AI</button>
          <button class="playmode-tab ${appState.playMode === 'create' ? 'active' : ''}" data-playmode="create">Create Room</button>
          <button class="playmode-tab ${appState.playMode === 'join' ? 'active' : ''}" data-playmode="join">Join Room</button>
        </div>

        <div class="form-row">
          <div class="field-group">
            <label for="inp-name">Manager Name</label>
            <input id="inp-name" class="input-text" maxlength="20" value="${escapeHtml(l.playerName)}" placeholder="Enter manager name" />
          </div>
          ${
            appState.playMode === 'join'
              ? `<div class="field-group">
                  <label for="inp-code">Room Code</label>
                  <div style="display:flex;gap:8px;">
                    <input id="inp-code" class="input-text" maxlength="6" style="text-transform:uppercase;font-family:var(--font-mono);" value="${escapeHtml(l.joinCode)}" placeholder="e.g. PK7A9M" />
                    <button id="btn-check-room" class="btn-secondary" type="button">Check</button>
                  </div>
                </div>`
              : `<div class="field-group">
                  <label for="sel-teams">Members / Players (Slots)</label>
                  ${
                    cat.maxPlayersStrict === 2
                      ? `<select id="sel-teams" class="select-input" disabled>
                          <option value="2" selected>2 Players Only (1v1 Battle)</option>
                        </select>`
                      : `<div style="display:flex;gap:6px;align-items:center;">
                          <select id="sel-teams" class="select-input">
                            ${appState.playMode === 'create' ? `<option value="0" ${!l.customTeamsMode && l.franchiseCount === 0 ? 'selected' : ''}>Unlimited (No Limit)</option>` : ''}
                            ${[2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24]
                              .map((n) => `<option value="${n}" ${!l.customTeamsMode && l.franchiseCount === n ? 'selected' : ''}>${n} Players</option>`)
                              .join('')}
                            <option value="custom" ${l.customTeamsMode || ![0, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24].includes(l.franchiseCount) ? 'selected' : ''}>Custom (${l.franchiseCount > 0 ? l.franchiseCount : 20})...</option>
                          </select>
                          ${
                            l.customTeamsMode || ![0, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24].includes(l.franchiseCount)
                              ? `<input id="inp-teams-custom" class="input-text" type="number" min="2" max="100" style="width:92px;flex-shrink:0;font-family:var(--font-mono);" value="${l.franchiseCount > 0 ? l.franchiseCount : 20}" placeholder="e.g. 20" />`
                              : ''
                          }
                        </div>`
                  }
                </div>`
          }
        </div>

        ${
          appState.playMode !== 'join'
            ? `<div class="form-row" style="grid-template-columns:1fr;margin-top:-6px;">
                <div class="field-group">
                  <label>AI Opponents</label>
                  <div class="radio-group" id="radio-ai-bots">
                    <label class="radio-pill ${l.includeAi ? 'active' : ''}">
                      <input type="radio" name="ai-bots" value="yes" ${l.includeAi ? 'checked' : ''} />
                      <span>🤖 Smart AI Fill</span>
                    </label>
                    <label class="radio-pill ${!l.includeAi ? 'active' : ''}">
                      <input type="radio" name="ai-bots" value="no" ${!l.includeAi ? 'checked' : ''} />
                      <span>👤 Humans Only</span>
                    </label>
                  </div>
                </div>
              </div>`
            : ''
        }

        <button id="btn-launch-lobby" class="btn-primary lobby-cta" style="margin-top:4px;margin-bottom:16px;" type="button">
          ${
            cat.isQuiz && appState.playMode === 'solo'
              ? `🧠 Start ${escapeHtml(cat.name)}`
              : appState.playMode === 'solo'
                ? `🚀 Enter ${escapeHtml(cat.name)} Auction`
                : appState.playMode === 'create'
                  ? '🚀 Create Multiplayer Room'
                  : '🚀 Join Live Room'
          }
        </button>

        <div class="section-title">
          <span>Choose Your Franchise</span>
          <span class="badge-muted">${franchises.length} Teams · ${escapeHtml(cat.name)}</span>
        </div>

        <div class="franchise-picker">
          ${franchises.map((f) => {
            const usedCount = appState.playMode === 'join' ? (l.takenFranchiseIds || []).filter((id) => id === f.id || id.startsWith(`${f.id}-`)).length : 0;
            const isLocked = appState.playMode === 'join' && !allBaseTaken && usedCount > 0;
            const selected = !allBaseTaken && l.franchiseId === f.id;
            const cardName = selected && l.franchiseNameDirty ? effectiveFranchiseName : f.name;
            const cardEmblemDex = emblemMap[f.id];
            return `
              <button type="button" class="franchise-option ${selected ? 'selected' : ''}" data-franchise="${f.id}" ${isLocked ? 'disabled style="opacity:0.42;cursor:not-allowed;"' : `style="--f-color:${f.color}"`}>
                ${renderTeamBadgeHtml({ id: f.id, name: cardName, short: f.short, color: f.color, emblemDex: cardEmblemDex }, cat.id, 38, 'franchise-crest')}
                <div class="franchise-meta">
                  <h4 data-franchise-title="${f.id}">${escapeHtml(cardName)} ${usedCount > 0 ? `(Taken)` : ''}</h4>
                  <p>${f.motto} · ${f.preferredTypes.join('/')}</p>
                </div>
              </button>
            `;
          }).join('')}
        </div>
        ${
          allBaseTaken
            ? `<div style="margin:6px 0 10px;padding:8px 10px;background:#18181F;border:1px solid rgba(255,46,77,0.45);border-radius:3px;font-size:0.76rem;color:#F4F4F5;">
                All ${franchises.length} franchises are taken — joining now auto-creates a new <strong>Unknown Challenger</strong> franchise with an Unknown Person profile!
              </div>`
            : ''
        }

        <div class="franchise-custom-card" style="--f-color:${selectedBase.color}">
          <div class="franchise-custom-preview">
            ${renderTeamBadgeHtml(
              {
                id: selectedBase.id,
                name: allBaseTaken && !l.franchiseNameDirty ? 'Unknown Challenger' : effectiveFranchiseName,
                short: deriveFranchiseShort(effectiveFranchiseName, selectedBase.short),
                color: selectedBase.color,
                emblemDex: allBaseTaken ? 'unknown' : selectedEmblemDex,
                isUnknownProfile: allBaseTaken,
              },
              cat.id,
              48,
              'franchise-preview-avatar'
            )}
            ${allBaseTaken ? '' : `<button id="btn-reroll-emblem" class="btn-secondary btn-reroll-emblem" type="button" title="Pick another random powerful image">🎲 Random</button>`}
          </div>
          <div class="field-group" style="flex:1;min-width:0;">
            <label for="inp-franchise-name">
              Modify Franchise Name
              ${selectedEmblemItem ? `<span class="emblem-caption">· ${escapeHtml(selectedEmblemItem.name)}</span>` : ''}
            </label>
            <input id="inp-franchise-name" class="input-text" maxlength="28" value="${escapeHtml(l.franchiseName)}" placeholder="${escapeHtml(selectedBase.name)}" />
          </div>
        </div>
      </div>

      <div class="lobby-card">
        ${
          appState.playMode !== 'join'
            ? `
          <div class="section-title">
            <span>Select Category</span>
            <span class="badge-muted">${CATEGORIES.length} Modes</span>
          </div>
          <div class="option-cards category-cards">
            ${CATEGORIES.map(
              (c) => `
              <button type="button" class="option-card ${c.maxPlayersStrict === 2 ? 'is-duel-card' : ''} ${l.categoryId === c.id ? 'selected' : ''}" data-category="${c.id}">
                <h4>${c.icon} ${escapeHtml(c.name)}</h4>
                <span class="cat-badge-mini">${c.isQuiz ? 'Quiz' : c.maxPlayersStrict === 2 ? '1v1' : c.pool.length}</span>
              </button>
            `
            ).join('')}
          </div>
          <div class="cat-active-summary">
            <span>${cat.icon} <strong>${escapeHtml(cat.name)}</strong></span>
            <span class="cat-active-tag">${escapeHtml(cat.tagline)}</span>
          </div>

          <div class="section-title"><span>Squad Format</span></div>
          <div class="option-cards">
            ${Object.values(FORMAT_PRESETS)
              .map(
                (fmt) => {
                  const isCustomFormat = cat.maxPlayersStrict !== 2 && (l.customSquadMode || l.squadSize > 0);
                  const customCount = cat.maxPlayersStrict === 2 ? 3 : 0;
                  const slotText = customCount > 0 ? `${customCount} per team` : `${fmt.minSquad}–${fmt.maxSquad} slots`;
                  const purseAmt = customCount > 0 ? Math.max(30, customCount * 10) : fmt.startingPurse;
                  return `
              <button type="button" class="option-card ${!isCustomFormat && l.formatId === fmt.id ? 'selected' : ''}" data-format="${fmt.id}">
                <h4>${fmt.name}</h4>
                <p>${slotText} · ${formatMoney(purseAmt)} · No Character Cap</p>
              </button>
            `;
                }
              )
              .join('')}
            ${
              cat.maxPlayersStrict !== 2
                ? (() => {
                    const customActive = l.customSquadMode || l.squadSize > 0;
                    const customN = l.squadSize > 0 ? l.squadSize : 12;
                    const customP = l.customPurse >= 5 ? l.customPurse : Math.max(30, customN * 10);
                    return `
              <button type="button" class="option-card ${customActive ? 'selected' : ''}" data-format="custom">
                <h4 id="custom-format-title">Custom (${customN} Slots)</h4>
                <p id="custom-format-sub">${customN} characters/team · ${formatMoney(customP)} Bid Purse · No Character Cap</p>
              </button>`;
                  })()
                : ''
            }
          </div>
          ${
            cat.maxPlayersStrict !== 2 && (l.customSquadMode || l.squadSize > 0)
              ? (() => {
                  const customN = l.squadSize > 0 ? l.squadSize : 12;
                  const customP = l.customPurse >= 5 ? l.customPurse : Math.max(30, customN * 10);
                  return `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:-4px 0 12px;">
                  <div style="display:flex;align-items:center;gap:6px;">
                    <label for="inp-format-custom" style="font-size:0.78rem;font-weight:700;color:var(--text-secondary);white-space:nowrap;">Characters (N):</label>
                    <input id="inp-format-custom" class="input-text" type="number" min="1" max="100" style="max-width:92px;font-family:var(--font-mono);" value="${customN}" placeholder="1-100" />
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;">
                    <label for="inp-purse-custom" style="font-size:0.78rem;font-weight:700;color:var(--text-secondary);white-space:nowrap;">Bid Purse (₹ Cr):</label>
                    <input id="inp-purse-custom" class="input-text" type="number" min="5" max="5000" step="5" style="max-width:104px;font-family:var(--font-mono);" value="${customP}" placeholder="e.g. 120" />
                  </div>
                </div>`;
                })()
              : ''
          }

          <div class="section-title"><span>Auction Mode</span></div>
          <div class="option-cards">
            ${Object.values(MODE_PRESETS)
              .map(
                (mode) => `
              <button type="button" class="option-card ${l.modeId === mode.id ? 'selected' : ''}" data-mode="${mode.id}">
                <h4>${mode.name}</h4>
                <p>${mode.subtitle}</p>
              </button>
            `
              )
              .join('')}
          </div>
        `
            : `
          <div class="section-title">
            <span>Join Live Multiplayer Room</span>
            <button id="btn-refresh-rooms" class="btn-secondary" style="padding:5px 10px;font-size:0.75rem;" type="button">Refresh</button>
          </div>
          <p style="color:var(--text-secondary);font-size:0.86rem;line-height:1.5;margin-bottom:12px;">
            Tap an open room below or enter a 6-character code and click <strong>Check</strong>.
          </p>
          <div class="open-rooms-list">
            ${
              l.openRooms && l.openRooms.length > 0
                ? l.openRooms
                    .map((r) => {
                      const rc = getCategoryConfig(r.categoryId);
                      return `
                        <button type="button" class="open-room-item ${l.joinCode === r.code ? 'selected' : ''}" data-pick-room="${r.code}">
                          <div>
                            <strong>${escapeHtml(r.code)}</strong> · ${rc.icon} ${escapeHtml(rc.name)}
                            <div style="font-size:0.73rem;color:var(--text-muted);">Host: ${escapeHtml(r.hostName)} · ${r.playerCount}${r.maxPlayers ? `/${r.maxPlayers}` : ' (Unlimited)'} players</div>
                          </div>
                          <span class="badge-muted" style="color:var(--blue);background:var(--blue-soft);">Select</span>
                        </button>
                      `;
                    })
                    .join('')
                : `<div style="padding:12px;border-radius:10px;background:var(--bg-subtle);border:1px dashed var(--border-strong);font-size:0.8rem;color:var(--text-muted);text-align:center;margin-bottom:12px;">No open rooms found yet. Create one on another tab/phone or enter a code!</div>`
            }
          </div>
        `
        }
      </div>
    </div>
  `;

  // Wire lobby events
  el.viewLobby.querySelectorAll('[data-playmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.playMode = btn.dataset.playmode;
      if (appState.playMode === 'create') {
        appState.lobby.franchiseCount = 0;
      } else if (appState.playMode === 'join') {
        // Require a fresh username entry when joining via code/link
        appState.lobby.playerName = '';
        refreshOpenRooms();
      } else if (appState.playMode === 'solo' && appState.lobby.franchiseCount === 0) {
        appState.lobby.franchiseCount = 6;
      }
      renderLobby();
    });
  });

  document.getElementById('btn-refresh-rooms')?.addEventListener('click', refreshOpenRooms);
  el.viewLobby.querySelectorAll('[data-pick-room]').forEach((btn) => {
    btn.addEventListener('click', () => inspectAndSelectRoom(btn.dataset.pickRoom));
  });

  const inpName = document.getElementById('inp-name');
  inpName?.addEventListener('input', (e) => {
    appState.lobby.playerName = e.target.value;
  });

  const inpCode = document.getElementById('inp-code');
  inpCode?.addEventListener('input', (e) => {
    appState.lobby.joinCode = e.target.value.toUpperCase();
  });

  const selTeams = document.getElementById('sel-teams');
  selTeams?.addEventListener('change', (e) => {
    if (e.target.value === 'custom') {
      appState.lobby.customTeamsMode = true;
      if (!appState.lobby.franchiseCount || appState.lobby.franchiseCount < 2) {
        appState.lobby.franchiseCount = 20;
      }
      renderLobby();
      document.getElementById('inp-teams-custom')?.focus();
      return;
    }
    appState.lobby.customTeamsMode = false;
    appState.lobby.franchiseCount = Number(e.target.value);
    renderLobby();
  });

  document.getElementById('inp-teams-custom')?.addEventListener('input', (e) => {
    const val = Math.max(2, Math.min(100, Math.floor(Number(e.target.value) || 2)));
    appState.lobby.franchiseCount = val;
  });

  el.viewLobby.querySelectorAll('input[name="ai-bots"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      appState.lobby.includeAi = e.target.value === 'yes';
      renderLobby();
    });
  });

  const updateCustomFormatLabels = () => {
    const n = appState.lobby.squadSize > 0 ? appState.lobby.squadSize : 12;
    const p = appState.lobby.customPurse >= 5 ? appState.lobby.customPurse : Math.max(30, n * 10);
    const tEl = document.getElementById('custom-format-title');
    const sEl = document.getElementById('custom-format-sub');
    if (tEl) tEl.textContent = `Custom (${n} Slots)`;
    if (sEl) sEl.textContent = `${n} characters/team · ${formatMoney(p)} Bid Purse · No Character Cap`;
  };

  document.getElementById('inp-format-custom')?.addEventListener('input', (e) => {
    const val = Math.max(1, Math.min(100, Math.floor(Number(e.target.value) || 1)));
    appState.lobby.squadSize = val;
    if (!appState.lobby.customPurseDirty) {
      appState.lobby.customPurse = Math.max(30, val * 10);
      const purseInp = document.getElementById('inp-purse-custom');
      if (purseInp) purseInp.value = String(appState.lobby.customPurse);
    }
    updateCustomFormatLabels();
  });

  document.getElementById('inp-purse-custom')?.addEventListener('input', (e) => {
    const raw = Number(e.target.value) || 0;
    const val = Math.max(5, Math.min(5000, Math.round(raw * 100) / 100));
    appState.lobby.customPurse = val;
    appState.lobby.customPurseDirty = true;
    updateCustomFormatLabels();
  });

  document.getElementById('btn-check-room')?.addEventListener('click', () => {
    inspectAndSelectRoom(appState.lobby.joinCode);
  });

  el.viewLobby.querySelectorAll('[data-category]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.lobby.categoryId = btn.dataset.category;
      const nextCat = getCategoryConfig(appState.lobby.categoryId);
      if (nextCat.maxPlayersStrict === 2) {
        appState.lobby.franchiseCount = 2;
      } else if (appState.playMode === 'create' && appState.lobby.franchiseCount === 2) {
        appState.lobby.franchiseCount = 0;
      }
      appState.lobby.franchiseId = nextCat.franchises[0].id;
      appState.lobby.franchiseNameDirty = false;
      appState.lobby.franchiseName = nextCat.franchises[0].name;
      ensureLobbyFranchiseEmblems(nextCat.id);
      renderLobby();
    });
  });

  el.viewLobby.querySelectorAll('[data-franchise]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.lobby.franchiseId = btn.dataset.franchise;
      const nextBase = cat.franchises.find((f) => f.id === btn.dataset.franchise);
      if (nextBase && !appState.lobby.franchiseNameDirty) {
        appState.lobby.franchiseName = nextBase.name;
      }
      renderLobby();
    });
  });

  const inpFranchiseName = document.getElementById('inp-franchise-name');
  inpFranchiseName?.addEventListener('input', (e) => {
    const val = e.target.value;
    appState.lobby.franchiseName = val;
    const trimmed = val.trim();
    appState.lobby.franchiseNameDirty = Boolean(trimmed) && trimmed !== selectedBase.name;
    const titleEl = el.viewLobby.querySelector(`[data-franchise-title="${selectedBase.id}"]`);
    if (titleEl) {
      titleEl.textContent = trimmed || selectedBase.name;
    }
  });

  document.getElementById('btn-reroll-emblem')?.addEventListener('click', () => {
    rerollLobbyFranchiseEmblem(cat.id, selectedBase.id);
    renderLobby();
  });

  el.viewLobby.querySelectorAll('[data-format]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.format === 'custom') {
        appState.lobby.customSquadMode = true;
        if (!appState.lobby.squadSize || appState.lobby.squadSize < 1) {
          appState.lobby.squadSize = 12;
        }
        if (!appState.lobby.customPurseDirty || appState.lobby.customPurse < 5) {
          appState.lobby.customPurse = Math.max(30, appState.lobby.squadSize * 10);
        }
        renderLobby();
        document.getElementById('inp-format-custom')?.focus();
        return;
      }
      appState.lobby.customSquadMode = false;
      appState.lobby.squadSize = 0;
      appState.lobby.customPurse = 0;
      appState.lobby.customPurseDirty = false;
      appState.lobby.formatId = btn.dataset.format;
      renderLobby();
    });
  });

  el.viewLobby.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.lobby.modeId = btn.dataset.mode;
      renderLobby();
    });
  });

  document.getElementById('btn-launch-lobby')?.addEventListener('click', handleLobbySubmit);
}

function saveMpSession() {
  try {
    if (mpClient.code && mpClient.playerId) {
      localStorage.setItem(
        'pokeauction_mp',
        JSON.stringify({
          code: mpClient.code,
          playerId: mpClient.playerId,
          teamId: appState.myTeamId,
          playerName: appState.lobby.playerName,
          savedAt: Date.now(),
        })
      );
    }
  } catch {}
}

function clearMpSession() {
  try {
    localStorage.removeItem('pokeauction_mp');
  } catch {}
}

function saveSoloSession() {
  try {
    if (appState.isMultiplayer) return;
    if (appState.view !== 'AUCTION' && appState.view !== 'QUIZ' && appState.view !== 'BATTLE') return;
    localStorage.setItem(
      'pokeauction_solo',
      JSON.stringify({
        view: appState.view,
        myTeamId: appState.myTeamId,
        playerName: appState.lobby.playerName,
        categoryId: appState.lobby.categoryId,
        auction: appState.auction,
        quiz: appState.quiz,
        savedAt: Date.now(),
      })
    );
  } catch {}
}

function clearSoloSession() {
  try {
    localStorage.removeItem('pokeauction_solo');
  } catch {}
}

async function refreshOpenRooms() {
  try {
    appState.lobby.openRooms = await mpClient.listRooms();
    if (appState.view === 'LOBBY' && appState.playMode === 'join') {
      renderLobby();
    }
  } catch {
    // Ignore transient network errors
  }
}

function promptJoinUsername(roomCode = '', onConfirm = null) {
  const cleanCode = String(roomCode || '').trim().toUpperCase();
  el.detailsModalTitle.textContent = cleanCode ? `Enter Username to Join Room ${cleanCode}` : 'Enter Username to Join Room';
  el.detailsModalBody.innerHTML = `
    <form id="join-username-form" style="display:flex;flex-direction:column;gap:12px;">
      <p style="font-size:0.86rem;color:var(--text-secondary);">
        Please enter your player username${cleanCode ? ` for room <strong>${escapeHtml(cleanCode)}</strong>` : ''}. Your name will be shown whenever you bid.
      </p>
      <input id="inp-join-prompt-name" class="input-text" maxlength="20" required placeholder="Enter your username..." value="" autocomplete="off" />
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button id="btn-cancel-join-prompt" class="btn-secondary" type="button">Cancel</button>
        <button class="btn-primary" style="padding:10px 18px;font-size:0.88rem;" type="submit">Continue</button>
      </div>
    </form>
  `;
  el.detailsModal.classList.remove('hidden');
  setTimeout(() => document.getElementById('inp-join-prompt-name')?.focus(), 40);

  document.getElementById('btn-cancel-join-prompt')?.addEventListener('click', () => {
    el.detailsModal.classList.add('hidden');
    document.getElementById('inp-name')?.focus();
  });

  document.getElementById('join-username-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = (document.getElementById('inp-join-prompt-name')?.value || '').trim();
    if (!val) return showToast('Please enter your username', 'error');
    appState.lobby.playerName = val;
    const inpNameEl = document.getElementById('inp-name');
    if (inpNameEl) inpNameEl.value = val;
    el.detailsModal.classList.add('hidden');
    if (typeof onConfirm === 'function') await onConfirm(val);
  });
}

async function inspectAndSelectRoom(rawCode, { askNameIfMissing = false } = {}) {
  try {
    const clean = String(rawCode || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
    if (!clean) return showToast('Enter a room code first', 'error');
    appState.lobby.joinCode = clean;
    const room = await mpClient.fetchRoom(clean);
    appState.lobby.joinCategoryId = room.config.categoryId || 'pokemon';
    const roomCat = getCategoryConfig(appState.lobby.joinCategoryId);
    appState.lobby.takenFranchiseIds = room.players.map((p) => p.teamId || p.franchiseId);
    const firstFree = roomCat.franchises.find((f) => !room.players.some((p) => p.franchiseId === f.id));
    if (firstFree) {
      appState.lobby.franchiseId = firstFree.id;
    }
    const maxLabel = room.config.franchiseCount > 0 ? `/${room.config.franchiseCount}` : ' · Unlimited';
    showToast(`Room ${room.code} (${roomCat.name}) found (${room.players.length}${maxLabel} players)`, 'success');
    renderLobby();
    if (askNameIfMissing && !appState.lobby.playerName.trim()) {
      promptJoinUsername(room.code);
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleLobbySubmit() {
  const l = appState.lobby;
  const playerName = l.playerName.trim();
  if (!playerName) {
    if (appState.playMode === 'join') {
      promptJoinUsername(l.joinCode, () => handleLobbySubmit());
      return;
    }
    showToast('Please enter your Manager Name', 'error');
    document.getElementById('inp-name')?.focus();
    return;
  }
  const activeCatId = appState.playMode === 'join' ? (l.joinCategoryId || l.categoryId) : l.categoryId;
  const cat = getCategoryConfig(activeCatId);
  updateUniverseBackdrop(activeCatId);
  const selectedBase = cat.franchises.find((f) => f.id === l.franchiseId) || cat.franchises[0];
  const emblemMap = ensureLobbyFranchiseEmblems(cat.id);
  const franchiseName = (l.franchiseName || '').trim().slice(0, 28) || selectedBase.name;
  const emblemDex = emblemMap[selectedBase.id];

  if (appState.playMode === 'solo') {
    clearMpSession();
    clearSoloSession();
    appState.isMultiplayer = false;
    if (isQuizCategory(l.categoryId)) {
      appState.quiz = createQuizState({
        categoryId: l.categoryId,
        franchiseCount: l.franchiseCount,
        includeAi: l.includeAi,
        questionCount: l.squadSize > 0 ? l.squadSize : 20,
        humanFranchiseId: l.franchiseId,
        humanName: playerName,
      });
      appState.myTeamId = l.franchiseId;
      switchView('QUIZ');
      startSoloQuizLoop();
      renderQuizArena();
      saveSoloSession();
      return;
    }
    appState.myTeamId = l.franchiseId;
    appState.auction = createInitialAuctionState({
      categoryId: l.categoryId,
      franchiseCount: l.franchiseCount,
      includeAi: l.includeAi,
      formatId: l.formatId,
      squadSize: l.squadSize,
      customPurse: l.customPurse,
      modeId: l.modeId,
      humanFranchiseId: l.franchiseId,
      humanName: playerName,
      humanFranchiseName: franchiseName,
      humanEmblemDex: emblemDex,
      aiEmblems: emblemMap,
    });
    resetRenderTracking();
    switchView('AUCTION');
    startSoloLoop();
    renderAuctionFull();
    saveSoloSession();
    if (appState.auction.currentLot?.pokemon?.shiny) {
      soundEngine.playShiny();
    }
    return;
  }

  try {
    if (appState.playMode === 'create') {
      const data = await mpClient.createRoom({
        hostName: playerName,
        franchiseId: l.franchiseId,
        franchiseName,
        emblemDex,
        categoryId: l.categoryId,
        formatId: l.formatId,
        squadSize: l.squadSize,
        customPurse: l.customPurse,
        modeId: l.modeId,
        franchiseCount: l.franchiseCount,
        includeAi: l.includeAi,
      });
      appState.isMultiplayer = true;
      appState.myTeamId = data.teamId || data.room?.players?.find((p) => p.id === data.playerId)?.teamId || l.franchiseId;
      appState.room = data.room;
      saveMpSession();
      bindMultiplayerHandlers();
      switchView('WAITING');
      renderWaitingRoom();
      showToast(`Room ${data.code} created! Share the code with friends.`, 'success');
    } else {
      if (!l.joinCode.trim()) return showToast('Enter a 6-character room code', 'error');
      const data = await mpClient.joinRoom({
        code: l.joinCode,
        playerName,
        franchiseId: l.franchiseId,
        franchiseName,
        emblemDex,
      });
      appState.isMultiplayer = true;
      appState.myTeamId = data.teamId || data.room?.players?.find((p) => p.id === data.playerId)?.teamId || l.franchiseId;
      appState.room = data.room;
      saveMpSession();
      bindMultiplayerHandlers();
      switchView('WAITING');
      renderWaitingRoom();
      showToast(`Joined Room ${data.code}!`, 'success');
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function startMpTimerLoop() {
  stopMpTimerLoop();
  appState.mpTimerInterval = setInterval(() => {
    if (!document.hidden && appState.isMultiplayer && appState.view === 'AUCTION') {
      updateTimerUI();
    }
  }, 420);
}

function stopMpTimerLoop() {
  if (appState.mpTimerInterval) {
    clearInterval(appState.mpTimerInterval);
    appState.mpTimerInterval = null;
  }
  appState.mpTimerAnchor = null;
}

function bindMultiplayerHandlers() {
  mpClient.onUpdate = (room) => {
    const prevLotId = appState.auction?.currentLot?.lotId;
    const prevStatus = appState.auction?.currentLot?.status;
    const prevBidCount = appState.auction?.currentLot?.bidHistory?.length || 0;

    appState.room = room;
    if (room.lastReaction && room.lastReaction.id !== appState.lastRenderedReactionId) {
      appState.lastRenderedReactionId = room.lastReaction.id;
      const myName = appState.lobby.playerName?.trim() || '';
      const isEcho =
        room.lastReaction.playerName === myName &&
        Date.now() - (appState.lastLocalReactionAt || 0) < 2500;
      if (!isEcho) {
        spawnFloatingReaction(room.lastReaction.emoji, room.lastReaction.playerName, room.lastReaction.teamColor);
      }
    }
    const myPlayer = room.players?.find((p) => p.id === mpClient.playerId);
    const myAuctionTeam = room.auction?.teams?.find((t) => t.playerId === mpClient.playerId);
    if (myAuctionTeam) {
      appState.myTeamId = myAuctionTeam.id;
    } else if (myPlayer?.teamId) {
      appState.myTeamId = myPlayer.teamId;
    }
    el.btnFinishEarly.classList.toggle(
      'hidden',
      appState.view !== 'AUCTION' || room.hostId !== mpClient.playerId
    );
    if (room.status === 'LOBBY') {
      if (appState.view !== 'WAITING') switchView('WAITING');
      renderWaitingRoom();
      return;
    }

    if (room.status === 'AUCTION' && room.auction) {
      appState.auction = room.auction;
      const curLot = room.auction.currentLot;
      if (curLot) {
        appState.mpTimerAnchor = {
          lotId: curLot.lotId,
          status: curLot.status,
          timeLeft: curLot.timeLeft,
          atPerf: performance.now(),
        };
      }
      if (appState.view !== 'AUCTION') {
        resetRenderTracking();
        switchView('AUCTION');
        startMpTimerLoop();
        renderAuctionFull();
        return;
      }

      const lot = room.auction.currentLot;
      if (lot) {
        if (lot.lotId !== prevLotId || lot.status !== prevStatus || lot.bidHistory.length !== prevBidCount) {
          if (lot.bidHistory.length > prevBidCount && lot.lotId === prevLotId) {
            soundEngine.playBid(lot.highestBidderId === appState.myTeamId);
          }
          if (lot.status === 'SOLD' && prevStatus !== 'SOLD') {
            soundEngine.playSold();
            if (lot.highestBidderId === appState.myTeamId) {
              triggerPersonalWinRate(lot, room.auction);
            }
          } else if (lot.status === 'UNSOLD' && prevStatus !== 'UNSOLD') {
            soundEngine.playUnsold();
          } else if (lot.lotId !== prevLotId && lot.pokemon.shiny) {
            soundEngine.playShiny();
          }
          renderAuctionFull();
        } else {
          updateTimerUI();
        }
      }
      return;
    }

    if (room.status === 'QUIZ' && room.quiz) {
      stopMpTimerLoop();
      appState.quiz = room.quiz;
      if (appState.view !== 'QUIZ') switchView('QUIZ');
      renderQuizArena();
      return;
    }

    if (room.status === 'FINISHED' && room.quiz) {
      stopMpTimerLoop();
      appState.quiz = room.quiz;
      if (appState.view !== 'QUIZ') switchView('QUIZ');
      renderQuizArena();
      launchConfetti('#FACC15');
      return;
    }

    if (room.status === 'BATTLE' && room.auction?.battle) {
      stopMpTimerLoop();
      appState.auction = room.auction;
      if (appState.view !== 'BATTLE') switchView('BATTLE');
      renderBattleArena();
      return;
    }

    if (room.status === 'FINISHED' && room.auction) {
      stopMpTimerLoop();
      appState.auction = room.auction;
      switchView('FINALE');
      renderFinale();
      launchConfetti('#FACC15');
    }
  };

  mpClient.onError = (msg) => showToast(msg, 'error');
}

function renderWaitingRoom() {
  const room = appState.room;
  if (!room) return;
  const isHost = room.hostId === mpClient.playerId;
  const cat = getCategoryConfig(room.config.categoryId || 'pokemon');
  const fmt = resolveAuctionFormat(
    room.config.formatId,
    isDuelCategory(cat.id),
    room.config.squadSize,
    room.config.customPurse
  );
  const mode = MODE_PRESETS[room.config.modeId] || MODE_PRESETS.mega;

  const includeAi = room.config.includeAi !== false;
  const maxSlots = Number(room.config.franchiseCount || 0);
  const aiFillCount = includeAi
    ? (maxSlots > 0 ? Math.max(0, maxSlots - room.players.length) : Math.max(0, 4 - room.players.length))
    : 0;
  const limitLabel = maxSlots > 0 ? `${maxSlots} Franchises` : 'Unlimited (No Limit)';

  el.viewWaiting.innerHTML = `
    <div class="waiting-card">
      <div class="lobby-kicker">${cat.icon} ${escapeHtml(cat.name)} · Live Multiplayer Room · ${limitLabel}</div>
      <h1 style="font-family:var(--font-display);font-size:1.9rem;font-weight:900;">Waiting for Franchise Managers</h1>
      <p style="color:var(--text-secondary);margin-top:6px;">
        ${fmt.name} · ${mode.name} · ${includeAi ? 'Empty slots filled with Smart AI' : 'Human players only (No AI)'}
      </p>

      <div class="room-code-box">
        <div>
          <div style="font-size:0.68rem;text-transform:uppercase;letter-spacing:0.12em;color:var(--text-muted);">Room Code</div>
          <div class="room-code-val">${escapeHtml(room.code)}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
          <button id="btn-copy-code" class="btn-secondary" type="button">Copy Code</button>
          <button id="btn-copy-link" class="btn-secondary" type="button">Copy Link</button>
        </div>
      </div>

      <div class="player-roster-grid">
        ${room.players
          .map((p) => {
            const f = cat.franchises.find((fr) => fr.id === p.franchiseId) || cat.franchises[0];
            const dispName = p.franchiseName || f.name;
            const isMe = p.id === mpClient.playerId;
            return `
              <div class="waiting-player-pill">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  ${renderTeamBadgeHtml(
                    {
                      id: f.id,
                      name: dispName,
                      short: deriveFranchiseShort(dispName, f.short),
                      color: f.color,
                      emblemDex: p.emblemDex,
                    },
                    cat.id,
                    34
                  )}
                  <div style="min-width:0;">
                    <div style="font-weight:800;font-size:0.9rem;">${escapeHtml(p.name)} ${p.isHost ? '👑' : ''}</div>
                    <div style="font-size:0.74rem;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(dispName)}</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                  ${
                    isMe
                      ? `<button id="btn-wait-rename" class="btn-secondary" style="padding:4px 8px;font-size:0.72rem;" type="button" title="Rename your franchise">✏️</button>
                         <button id="btn-wait-emblem" class="btn-secondary" style="padding:4px 8px;font-size:0.72rem;" type="button" title="Random powerful image">🎲</button>`
                      : ''
                  }
                  <span class="badge-muted" style="background:#DCFCE7;color:#15803D;">Ready</span>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>

      ${
        isHost
          ? `<button id="btn-start-mp" class="btn-primary" style="width:100%;" type="button">Launch Auction (${room.players.length} Human${aiFillCount > 0 ? ` + ${aiFillCount} AI` : ' Only'})</button>`
          : `<div class="badge-muted" style="display:inline-block;padding:10px 18px;font-size:0.86rem;">Waiting for host to launch the auction...</div>`
      }
    </div>
  `;

  document.getElementById('btn-copy-code')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      showToast(`Copied room code ${room.code}`, 'success');
    } catch {
      showToast(`Room code: ${room.code}`);
    }
  });

  document.getElementById('btn-copy-link')?.addEventListener('click', async () => {
    const inviteUrl = `${window.location.origin}/?room=${room.code}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      showToast('Invite link copied!', 'success');
    } catch {
      showToast(inviteUrl);
    }
  });

  document.getElementById('btn-wait-rename')?.addEventListener('click', async () => {
    const me = room.players.find((p) => p.id === mpClient.playerId);
    const f = cat.franchises.find((fr) => fr.id === me?.franchiseId) || cat.franchises[0];
    const currentName = me?.franchiseName || f.name;
    const nextName = prompt('Modify your franchise name:', currentName);
    if (nextName === null) return;
    const clean = nextName.trim().slice(0, 28);
    if (!clean) return showToast('Franchise name cannot be empty', 'error');
    try {
      await mpClient.updateFranchise({ franchiseName: clean });
      showToast(`Franchise renamed to ${clean}`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('btn-wait-emblem')?.addEventListener('click', async () => {
    const me = room.players.find((p) => p.id === mpClient.playerId);
    const exclude = new Set(
      room.players
        .map((p) => p.emblemDex)
        .filter((d) => d && d !== 'unknown')
        .map(Number)
    );
    const nextDex = pickRandomPowerfulEmblem(cat.id, exclude);
    if (!nextDex) return showToast('All character icons are already in use!', 'error');
    try {
      await mpClient.updateFranchise({ emblemDex: nextDex });
      showToast('Updated franchise emblem!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('btn-start-mp')?.addEventListener('click', async () => {
    try {
      await mpClient.startAuction();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ================= SOLO AUCTION LOOP =================
function stopSoloLoop() {
  if (appState.soloInterval) {
    clearInterval(appState.soloInterval);
    appState.soloInterval = null;
  }
}

function startSoloLoop() {
  stopSoloLoop();
  appState.soloLastTick = Date.now();
  appState.soloAiCooldown = Date.now() + 950;

  appState.soloInterval = setInterval(() => {
    const st = appState.auction;
    if (!st || st.phase !== 'AUCTION' || !st.currentLot) return;
    if (document.hidden) {
      appState.soloLastTick = Date.now();
      return;
    }
    const lot = st.currentLot;
    if (lot.status !== 'ACTIVE') return;

    const now = Date.now();
    const elapsed = (now - appState.soloLastTick) / 1000;
    appState.soloLastTick = now;

    // AI evaluation (only during active bidding)
    if (lot.status === 'ACTIVE' && now >= appState.soloAiCooldown) {
      const aiMove = pickAiBidder(st);
      if (aiMove) {
        executeLocalBid(aiMove.teamId, aiMove.amount);
        return;
      } else {
        appState.soloAiCooldown = now + 900;
      }
    }

    lot.timeLeft = Math.max(0, Number((lot.timeLeft - elapsed).toFixed(2)));
    updateTimerUI();

    if (lot.timeLeft <= 0) {
      resolveSoloLot();
    }
  }, 320);
}

function pushLocalFeed(type, text) {
  const st = appState.auction;
  if (!st) return;
  st.feed.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    text,
    ts: nowTimeStr(),
  });
  if (st.feed.length > 60) st.feed.length = 60;
}

function executeLocalBid(teamId, amount) {
  const st = appState.auction;
  const lot = st?.currentLot;
  if (!lot || lot.status !== 'ACTIVE') return false;

  const team = st.teams.find((t) => t.id === teamId);
  const check = canTeamBidOnLot(team, lot, st.rules, amount);
  if (!check.ok) {
    if (team?.isHuman) showToast(check.reason, 'error');
    return false;
  }

  lot.currentBid = amount;
  lot.highestBidderId = team.id;
  lot.bidHistory.unshift({
    teamId: team.id,
    ownerName: team.ownerName || team.name,
    teamShort: team.short,
    teamColor: team.color,
    amount,
    ts: nowTimeStr(),
  });
  lot.timeLeft = Math.max(lot.timeLeft, st.rules.timerReset);
  lot.maxTime = Math.max(lot.maxTime, st.rules.timerReset);

  soundEngine.playBid(team.isHuman);
  pushLocalFeed('bid', `🔨 ${team.ownerName || team.name} (${team.short}) bid ${formatMoney(amount)} for ${lot.pokemon.name}`);
  if (!team.isHuman && lot.bidHistory.length >= 4 && Math.random() < 0.25) {
    pushLocalFeed('chat', getAiQuip('war', team, lot));
  }

  appState.soloAiCooldown = Date.now() + 720 + Math.floor(Math.random() * 620);
  renderAuctionFull();
  return true;
}

function clearPersonalWinRate() {
  if (appState.personalWinRateTimer) {
    clearInterval(appState.personalWinRateTimer);
    appState.personalWinRateTimer = null;
  }
  appState.personalWinRate = null;
  if (el.personalWinrateBanner) {
    el.personalWinrateBanner.classList.add('hidden');
    el.personalWinrateBanner.innerHTML = '';
  }
}

function renderPersonalWinRateBanner() {
  const p = appState.personalWinRate;
  if (!el.personalWinrateBanner) return;
  if (!p || Date.now() >= p.expiresAt) {
    clearPersonalWinRate();
    return;
  }
  const st = appState.auction;
  const catId = st?.rules?.categoryId || 'pokemon';
  const myTeam = st?.teams?.find((t) => t.id === appState.myTeamId);
  const secLeft = Math.max(1, Math.ceil((p.expiresAt - Date.now()) / 1000));
  el.personalWinrateBanner.classList.remove('hidden');
  el.personalWinrateBanner.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;min-width:0;">
      ${myTeam ? renderTeamBadgeHtml(myTeam, catId, 24) : ''}
      <span>🎯 <strong>Signed:</strong> <strong>${escapeHtml(p.monName)}</strong> (${formatMoney(p.pricePaid)})</span>
    </div>
    <span class="personal-winrate-timer">${secLeft}s</span>
  `;
}

function triggerPersonalWinRate(lot, st) {
  if (!lot || !st || lot.highestBidderId !== appState.myTeamId) return;
  const rates = computeLiveWinProbabilities(st.teams, st.rules);
  const mine = rates.find((r) => r.team.id === appState.myTeamId);
  if (!mine) return;

  if (appState.personalWinRateTimer) {
    clearInterval(appState.personalWinRateTimer);
  }
  appState.personalWinRate = {
    monName: lot.pokemon.name,
    pricePaid: lot.currentBid,
    winProb: mine.winProb,
    rank: mine.rank,
    expiresAt: Date.now() + 10000,
  };
  renderPersonalWinRateBanner();
  appState.personalWinRateTimer = setInterval(() => {
    renderPersonalWinRateBanner();
  }, 500);
}

function finalizeSoloSale(winner) {
  const st = appState.auction;
  const lot = st?.currentLot;
  if (!lot || !winner) return;

  winner.purse = roundCr(winner.purse - lot.currentBid);
  winner.squad.push({
    ...lot.pokemon,
    pricePaid: lot.currentBid,
    retained: false,
  });
  if (lot.pokemon.isLegendary) winner.legendaryCount += 1;
  lot.highestBidderId = winner.id;
  lot.status = 'SOLD';
  soundEngine.playSold();
  pushLocalFeed('sold', `SOLD! ${lot.pokemon.name} joins ${winner.name} for ${formatMoney(lot.currentBid)}.`);
  if (!winner.isHuman && Math.random() < 0.65) {
    pushLocalFeed('chat', getAiQuip('sold', winner, lot));
  }

  if (winner.id === appState.myTeamId) {
    triggerPersonalWinRate(lot, st);
  }

  st.lotsCompleted += 1;
  renderAuctionFull();
  saveSoloSession();

  setTimeout(() => {
    if (appState.view !== 'AUCTION' || appState.isMultiplayer) return;
    advanceSoloLot();
  }, 450);
}

function resolveSoloLot() {
  const st = appState.auction;
  const lot = st?.currentLot;
  if (!lot || lot.status !== 'ACTIVE') return;

  if (lot.highestBidderId) {
    const winner = st.teams.find((t) => t.id === lot.highestBidderId);
    finalizeSoloSale(winner);
  } else {
    lot.status = 'UNSOLD';
    soundEngine.playUnsold();
    if (!lot.isAccelerated && !st.unsoldPool.some((u) => u.pokemon?.dex === lot.pokemon.dex)) {
      st.unsoldPool.push({
        lotId: lot.lotId,
        potId: lot.potId,
        potName: 'Accelerated Round',
        pokemon: lot.pokemon,
        basePrice: lot.basePrice,
      });
    }
    pushLocalFeed('unsold', `UNSOLD: ${lot.pokemon.name} goes unbid at ${formatMoney(lot.basePrice)}.`);
    st.lotsCompleted += 1;
    renderAuctionFull();
    saveSoloSession();

    setTimeout(() => {
      if (appState.view !== 'AUCTION' || appState.isMultiplayer) return;
      advanceSoloLot();
    }, 450);
  }
}

function advanceSoloLot() {
  const st = appState.auction;
  if (!st) return;

  if (allTeamsFull(st.teams, st.rules)) {
    if (isDuelCategory(st.rules.categoryId) && !st.battle) {
      startSoloBattleArena();
      return;
    }
    finishAuctionToFinale();
    return;
  }

  let nextItem = st.queue.shift() || null;

  const someoneNeedsAndCanAfford = st.teams.some(
    (t) => t.squad.length < st.rules.maxSquad && t.purse >= MIN_BASE_PRICE
  );
  if (!nextItem && !st.acceleratedStarted && st.unsoldPool.length > 0 && someoneNeedsAndCanAfford) {
    st.acceleratedStarted = true;
    const seenUnsold = new Set();
    const accelQueue = [];
    for (const item of st.unsoldPool) {
      const d = item?.pokemon?.dex;
      if (d == null || seenUnsold.has(d)) continue;
      seenUnsold.add(d);
      accelQueue.push({
        ...item,
        basePrice: Math.max(MIN_BASE_PRICE, roundCr((item.basePrice || MIN_BASE_PRICE) * 0.75)),
        isAccelerated: true,
      });
    }
    st.queue = accelQueue;
    st.unsoldPool = [];
    if (st.queue.length > 0) {
      pushLocalFeed('system', `Accelerated Unsold Round begins! ${st.queue.length} unsold characters return at 75% base price.`);
      nextItem = st.queue.shift() || null;
    }
  }

  if (!nextItem) {
    if (isDuelCategory(st.rules.categoryId) && !st.battle && st.teams.every((t) => t.squad.length > 0)) {
      startSoloBattleArena();
      return;
    }
    finishAuctionToFinale();
    return;
  }

  st.currentLot = {
    ...nextItem,
    currentBid: 0,
    highestBidderId: null,
    bidHistory: [],
    passedTeamIds: [],
    timeLeft: st.rules.timerInitial,
    maxTime: st.rules.timerInitial,
    status: 'ACTIVE',
  };
  appState.soloLastTick = Date.now();
  appState.soloAiCooldown = Date.now() + 900;
  saveSoloSession();
  appState.lastTickWholeSec = -1;

  if (st.currentLot.pokemon.shiny) {
    soundEngine.playShiny();
  }
  renderAuctionFull();
  saveSoloSession();
}

function startSoloBattleArena() {
  stopSoloLoop();
  const st = appState.auction;
  if (!st) return;
  st.phase = 'BATTLE';
  st.currentLot = null;
  st.battle = createBattleState(st.teams, st.rules.categoryId);
  switchView('BATTLE');
  renderBattleArena();
}

function triggerSoloAiBattleIfNeeded() {
  const st = appState.auction;
  const battle = st?.battle;
  if (!battle || battle.status !== 'ACTIVE' || appState.isMultiplayer) return;
  const activeTeam = st.teams.find((t) => t.id === battle.turnTeamId);
  if (!activeTeam || activeTeam.isHuman) return;

  setTimeout(() => {
    if (appState.view !== 'BATTLE' || appState.isMultiplayer) return;
    if (battle.status !== 'ACTIVE' || battle.turnTeamId !== activeTeam.id) return;
    const aiMove = pickAiBattleMove(battle, activeTeam.id);
    executeBattleTurn(battle, activeTeam.id, aiMove);
    renderBattleArena();
  }, 700);
}

function renderBattleArena() {
  const st = appState.auction;
  const battle = st?.battle;
  if (!st || !battle || !el.viewBattle) return;
  renderTopbarStatus();

  const mySide = battle.sides.find((s) => s.teamId === appState.myTeamId) || battle.sides[0];
  const oppSide = battle.sides.find((s) => s.teamId !== mySide.teamId) || battle.sides[1];
  const catId = st.rules.categoryId || 'pokemon_battle';

  const myMon = mySide.roster[mySide.activeIdx];
  const oppMon = oppSide.roster[oppSide.activeIdx];
  const isPickLead = battle.status === 'PICK_LEAD';
  const isMyTurn = battle.status === 'ACTIVE' && battle.turnTeamId === mySide.teamId;
  const isPokeDuel = catId === 'pokemon_battle' || catId === 'pokemon';
  const fighterArtStyle = isPokeDuel ? '' : 'style="object-fit:cover;object-position:top center;border-radius:12px;"';
  const slotImgStyle = isPokeDuel ? '' : 'style="object-fit:cover;object-position:top center;border-radius:7px;"';

  const hpPct = (f) => Math.max(0, Math.min(100, Math.round((f.hp / Math.max(1, f.maxHp)) * 100)));
  const hpColor = (pct) => (pct > 50 ? '#16A34A' : pct > 22 ? '#D97706' : '#DC2626');

  const renderRosterBox = (side, isMineBox) => `
    <div class="battle-team-box" style="border-color:${side.color}44;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
        <span style="display:flex;align-items:center;gap:6px;font-weight:800;font-size:0.84rem;">
          ${renderTeamBadgeHtml({ id: side.teamId, name: side.teamName, short: side.short, color: side.color, emblemDex: side.emblemDex }, catId, 22)}
          ${escapeHtml(side.teamName)} ${isMineBox ? '(You)' : ''}
        </span>
        <span class="badge-muted">${side.roster.filter((f) => !f.fainted).length}/${side.roster.length} Alive</span>
      </div>
      <div class="battle-team-pills">
        ${side.roster
          .map((f, idx) => {
            const isActive = idx === side.activeIdx && !f.fainted;
            const canPick = isMineBox && !f.fainted && (isPickLead || (isMyTurn && idx !== side.activeIdx));
            return `
              <button
                type="button"
                class="battle-slot-btn ${isActive ? 'active' : ''} ${f.fainted ? 'fainted' : ''}"
                ${canPick ? `data-battle-pick="${idx}"` : 'disabled'}
              >
                <img ${slotImgStyle} ${buildImgAttrs(f, catId)} alt="${escapeHtml(f.name)}" />
                <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;">${escapeHtml(f.name)}</span>
                <span style="font-family:var(--font-mono);font-size:0.63rem;color:${f.fainted ? '#DC2626' : '#15803D'};">
                  ${f.fainted ? (f.faintReason || 'KO') : `HP ${f.hp} · ${f.powerPct}%`}
                </span>
              </button>
            `;
          })
          .join('')}
      </div>
    </div>
  `;

  const renderFighterCard = (side, mon, isMineCard) => {
    const hPct = hpPct(mon);
    const isCardTurn = battle.status === 'ACTIVE' && battle.turnTeamId === side.teamId;
    return `
      <div class="fighter-card ${isCardTurn ? 'is-turn' : ''}">
        <div class="fighter-head">
          <div>
            <div style="font-size:0.68rem;font-weight:700;color:${side.color};text-transform:uppercase;">${escapeHtml(side.teamName)} ${isMineCard ? '(You)' : ''}</div>
            <h3 style="font-size:1.1rem;font-weight:800;">${escapeHtml(mon.name)}</h3>
            <div class="type-row" style="margin-top:3px;">
              ${mon.types
                .map((t) => {
                  const tc = BADGE_COLORS[t] || BADGE_COLORS.Normal;
                  return `<span class="type-pill" style="background:${tc.bg};color:${tc.text}">${t}</span>`;
                })
                .join('')}
            </div>
          </div>
          <span class="badge-muted" style="${isCardTurn ? 'background:#DCFCE7;color:#15803D;' : ''}">
            ${isPickLead ? (side.leadPicked ? 'Lead Ready' : 'Picking Lead...') : (isCardTurn ? 'ATTACKING' : 'DEFENDING')}
          </span>
        </div>

        <img class="fighter-art" ${fighterArtStyle} ${buildImgAttrs(mon, catId)} alt="${escapeHtml(mon.name)}" />

        <div class="fighter-meter">
          <div class="fighter-meter-top"><span>Health (HP)</span><span style="font-family:var(--font-mono);">${mon.hp} / ${mon.maxHp}</span></div>
          <div class="fighter-bar-track"><div class="fighter-bar-fill" style="width:${hPct}%;background:${hpColor(hPct)};"></div></div>
        </div>
        <div class="fighter-meter">
          <div class="fighter-meter-top"><span>Attack Power</span><span style="font-family:var(--font-mono);">${mon.powerPct}%</span></div>
          <div class="fighter-bar-track"><div class="fighter-bar-fill" style="width:${mon.powerPct}%;background:#2563EB;"></div></div>
        </div>
        <div class="fighter-meter">
          <div class="fighter-meter-top"><span>Defense Power</span><span style="font-family:var(--font-mono);">${mon.defPct}%</span></div>
          <div class="fighter-bar-track"><div class="fighter-bar-fill" style="width:${mon.defPct}%;background:#7C3AED;"></div></div>
        </div>
      </div>
    `;
  };

  el.viewBattle.innerHTML = `
    <div class="battle-banner">
      <div>
        <div style="font-size:0.7rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--text-muted);font-weight:700;">⚔️ ${escapeHtml(battle.title || '1v1 Battle Arena')}</div>
        <div style="font-size:1.05rem;font-weight:800;">
          ${
            battle.status === 'FINISHED'
              ? `🏆 ${escapeHtml(battle.sides.find((s) => s.teamId === battle.winnerTeamId)?.teamName || '')} Wins!`
              : isPickLead
                ? (!mySide.leadPicked ? `Select your starting ${escapeHtml(battle.unitNoun || 'Pokémon')} below!` : `Waiting for ${escapeHtml(oppSide.teamName)} to pick lead...`)
                : isMyTurn
                  ? `Your Turn — Choose an Attack for ${escapeHtml(myMon.name)}!`
                  : `${escapeHtml(oppSide.teamName)}'s Turn — Defending...`
          }
        </div>
      </div>
      ${
        battle.status === 'FINISHED' && (!appState.isMultiplayer || appState.room?.hostId === mpClient.playerId)
          ? `<button id="btn-battle-results" class="btn-primary" type="button">View Final Results</button>`
          : battle.status === 'FINISHED'
            ? `<span class="badge-muted">Battle Complete</span>`
            : ''
      }
    </div>

    <div class="battle-roster-strip">
      ${renderRosterBox(mySide, true)}
      ${renderRosterBox(oppSide, false)}
    </div>

    <div class="battle-arena-grid">
      ${renderFighterCard(mySide, myMon, true)}
      ${renderFighterCard(oppSide, oppMon, false)}
    </div>

    <div class="battle-moves-card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:0.86rem;">${escapeHtml(myMon.name)} Attacks</strong>
        <span style="font-size:0.73rem;color:var(--text-muted);">Moves reach 0 when depleted · Tap bench Pokémon above to switch</span>
      </div>
      <div class="battle-moves-grid">
        ${myMon.moves
          .map((mv, idx) => {
            const tc = BADGE_COLORS[mv.type] || BADGE_COLORS.Normal;
            const disabled = !isMyTurn || mv.usesLeft <= 0 || battle.status !== 'ACTIVE';
            const mult = getDuelMoveMultiplier(mv.type, oppMon.types);
            const effTag = mult >= 2 ? ' · 2x Super!' : mult <= 0.5 ? ' · 0.5x' : '';
            return `
              <button type="button" class="move-btn" data-battle-move="${idx}" ${disabled ? 'disabled' : ''}>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;width:100%;">
                  <strong style="font-size:0.85rem;">${escapeHtml(mv.name)}</strong>
                  <span class="type-pill" style="background:${tc.bg};color:${tc.text};font-size:0.62rem;">${mv.type}${effTag}</span>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:0.71rem;color:var(--text-secondary);">
                  <span>DMG ${mv.baseDmg} · -${mv.powerCost}% PWR</span>
                  <strong style="font-family:var(--font-mono);color:${mv.usesLeft === 0 ? 'var(--red)' : 'var(--text-main)'};">${mv.usesLeft}/${mv.maxUses} left</strong>
                </div>
              </button>
            `;
          })
          .join('')}
      </div>
    </div>

    <div class="battle-log-card">
      <div style="font-size:0.68rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--text-muted);font-weight:700;margin-bottom:5px;">Battle Feed</div>
      <div style="display:flex;flex-direction:column;gap:4px;font-size:0.78rem;">
        ${battle.log.slice(0, 6).map((line) => `<div>• ${escapeHtml(line)}</div>`).join('')}
      </div>
    </div>
  `;

  el.viewBattle.querySelectorAll('[data-battle-pick]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idx = Number(btn.dataset.battlePick);
      if (appState.isMultiplayer) {
        try {
          if (battle.status === 'PICK_LEAD') {
            await mpClient.sendBattlePick(idx);
          } else {
            await mpClient.sendBattleMove({ switchIndex: idx });
          }
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }
      selectLeadPokemon(battle, mySide.teamId, idx);
      renderBattleArena();
      triggerSoloAiBattleIfNeeded();
    });
  });

  el.viewBattle.querySelectorAll('[data-battle-move]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idx = Number(btn.dataset.battleMove);
      if (appState.isMultiplayer) {
        try {
          await mpClient.sendBattleMove({ moveIndex: idx });
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }
      const res = executeBattleTurn(battle, mySide.teamId, { moveIndex: idx });
      if (!res.ok) return showToast(res.reason, 'error');
      renderBattleArena();
      if (battle.status !== 'FINISHED') {
        triggerSoloAiBattleIfNeeded();
      }
    });
  });

  document.getElementById('btn-battle-results')?.addEventListener('click', async () => {
    if (appState.isMultiplayer) {
      try {
        await mpClient.finishEarly();
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }
    finishAuctionToFinale();
  });

  if (!appState.isMultiplayer && battle.status === 'ACTIVE' && battle.turnTeamId !== mySide.teamId) {
    triggerSoloAiBattleIfNeeded();
  }
}

function finishAuctionToFinale() {
  stopSoloLoop();
  const st = appState.auction;
  if (st && isDuelCategory(st.rules?.categoryId) && !st.battle && st.teams.every((t) => t.squad.length > 0)) {
    startSoloBattleArena();
    return;
  }
  if (st) {
    st.phase = 'FINISHED';
    st.currentLot = null;
  }
  clearSoloSession();
  switchView('FINALE');
  renderFinale();
  launchConfetti('#FACC15');
}

// ================= AUCTION UI RENDERERS =================
function resetRenderTracking() {
  appState.lastRenderedLotId = null;
  appState.lastRenderedStatus = null;
  appState.lastRenderedBidCount = -1;
  appState.lastTickWholeSec = -1;
}

function updateTimerUI() {
  const lot = appState.auction?.currentLot;
  if (!lot) return;

  const secEl = document.getElementById('timer-sec-val');
  const ringEl = document.getElementById('timer-ring-progress');
  const linEl = document.getElementById('timer-linear-fill');
  if (!secEl || !ringEl) return;

  const isRunning = lot.status === 'ACTIVE';
  let effectiveTimeLeft = lot.timeLeft;
  if (appState.isMultiplayer && isRunning && appState.mpTimerAnchor?.lotId === lot.lotId && appState.mpTimerAnchor?.status === lot.status) {
    const elapsedSinceSync = (performance.now() - appState.mpTimerAnchor.atPerf) / 1000;
    effectiveTimeLeft = Math.max(0, appState.mpTimerAnchor.timeLeft - elapsedSinceSync);
  }

  const displaySec = Math.max(0, Math.ceil(effectiveTimeLeft));
  const ratio = Math.max(0, Math.min(1, effectiveTimeLeft / Math.max(1, lot.maxTime)));
  const pct2 = Math.round(ratio * 50) * 2;
  const isUrgent = effectiveTimeLeft <= 3.2 && isRunning;
  const isWarn = effectiveTimeLeft <= 6 && !isUrgent && isRunning;
  const stateKey = `${lot.lotId}:${displaySec}:${pct2}:${isUrgent ? 2 : isWarn ? 1 : 0}`;
  if (appState.lastTimerRenderKey === stateKey) return;
  appState.lastTimerRenderKey = stateKey;

  secEl.textContent = `${displaySec}s`;

  const circumference = 2 * Math.PI * 54;
  ringEl.style.strokeDasharray = `${circumference}`;
  ringEl.style.strokeDashoffset = `${circumference * (1 - ratio)}`;

  ringEl.classList.toggle('urgent', isUrgent);
  ringEl.classList.toggle('warn', isWarn);
  secEl.classList.toggle('urgent', isUrgent);

  if (linEl) {
    linEl.style.width = `${Math.round(ratio * 100)}%`;
    linEl.classList.toggle('urgent', isUrgent);
    linEl.classList.toggle('warn', isWarn);
  }

  if (isRunning && displaySec !== appState.lastTickWholeSec && displaySec > 0 && displaySec <= 5) {
    appState.lastTickWholeSec = displaySec;
    soundEngine.playTick(displaySec <= 3);
  }
}

function renderAuctionFull() {
  const st = appState.auction;
  if (!st) return;
  const lot = st.currentLot;
  renderTopbarStatus();

  // 1. Left Rail: Franchise Purse & Squad Tracker (No tier caps or public ratings)
  el.leagueCapPill.textContent = `${st.rules.minSquad}–${st.rules.maxSquad} Slots · Open Draft`;
  el.franchiseStandings.innerHTML = st.teams
    .map((team) => {
      const isLeading = lot?.highestBidderId === team.id;
      const isMine = team.id === appState.myTeamId;
      const isPassed = lot?.passedTeamIds?.includes(team.id);
      const meetsMin = team.squad.length >= st.rules.minSquad;
      const onBid = isLeading && lot?.status === 'ACTIVE' ? (lot.currentBid || 0) : 0;
      const afterBidPurse = Math.max(0, roundCr(team.purse - onBid));
      const pursePct = Math.max(0, Math.min(100, Math.round((team.purse / team.startingPurse) * 100)));
      const purseClass = pursePct <= 20 ? 'critical' : pursePct <= 40 ? 'low' : '';

      return `
        <div class="team-row ${isLeading ? 'is-leading' : ''} ${isMine ? 'is-mine' : ''} ${isPassed ? 'is-passed' : ''}" data-view-team="${team.id}" style="cursor:pointer;" title="Tap to view ${escapeHtml(team.ownerName || team.name)}'s bought characters">
          <div class="team-row-top">
            <div class="team-id-wrap">
              ${renderTeamBadgeHtml(team, st.rules.categoryId || 'pokemon', 30)}
              <div style="min-width:0;">
                <div class="team-name">
                  ${escapeHtml(team.name)} ${isMine ? '(You)' : ''}
                </div>
                <div class="team-owner">${escapeHtml(team.ownerName)} · View Squad →</div>
              </div>
            </div>
            <div class="team-purse">${formatMoney(team.purse)}</div>
          </div>
          <div class="purse-bar-track"><div class="purse-bar-fill ${purseClass}" style="width:${pursePct}%"></div></div>
          <div class="team-row-bottom">
            <span>Squad: <strong style="color:${meetsMin ? 'var(--primary)' : 'var(--text-main)'}">${team.squad.length}/${st.rules.maxSquad}</strong> · Purse Ready</span>
            ${onBid > 0 ? `<span class="tag-lead">On Bid -${formatMoney(onBid)} → ${formatMoney(afterBidPurse)}</span>` : `<span>On Bid: ₹0</span>`}
          </div>
        </div>
      `;
    })
    .join('');

  el.franchiseStandings.querySelectorAll('[data-view-team]').forEach((rowEl) => {
    rowEl.addEventListener('click', () => {
      appState.selectedInspectTeamId = rowEl.dataset.viewTeam;
      appState.activeRightTab = 'teams';
      renderRightPanel();
    });
  });

  if (!lot) return;

  // 2. Pot Header (Upcoming preview shown strictly to Yash/Ash only)
  el.potHeader.innerHTML = `
    <div class="pot-badge">
      <span>${lot.isAccelerated ? '⚡ Accelerated Round' : escapeHtml(lot.potName)}</span>
      <span style="opacity:0.75;">· Base ${formatMoney(lot.basePrice)}</span>
    </div>
    ${
      isYashAdmin()
        ? `<div class="up-next-strip">
      <button id="btn-view-upcoming" class="btn-pot-pill" type="button">⏳ Upcoming (${st.queue.length})</button>
    </div>`
        : ''
    }
  `;

  document.getElementById('btn-view-upcoming')?.addEventListener('click', () => openPoolModal('upcoming'));
  document.getElementById('btn-view-rates')?.addEventListener('click', () => openPoolModal('rates'));

  // 3. Center Stage Spotlight Card + Telemetry
  const mon = lot.pokemon;
  const viewerTeam = st.teams.find((t) => t.id === appState.myTeamId);
  const needsRoleFit = viewerTeam && !viewerTeam.squad.some((m) => m.role === mon.role);
  const isBargainFit = (lot.basePrice || 0) <= 1.25;
  const highestTeam = st.teams.find((t) => t.id === lot.highestBidderId);
  const sLabels = st.rules.statLabels || ['HP', 'ATK', 'DEF', 'SPA', 'SPD', 'SPE'];
  const mLabels = st.rules.metaLabels || ['Ability', 'Signature Move'];
  const statEntries = [
    [sLabels[0], mon.stats.hp, '#4ADE80'],
    [sLabels[1], mon.stats.atk, '#FB7185'],
    [sLabels[2], mon.stats.def, '#FBBF24'],
    [sLabels[3], mon.stats.spa, '#38BDF8'],
    [sLabels[4], mon.stats.spd, '#A78BFA'],
    [sLabels[5], mon.stats.spe, '#F472B6'],
  ];

  const circumference = 2 * Math.PI * 54;
  const ratio = Math.max(0, Math.min(1, lot.timeLeft / Math.max(1, lot.maxTime)));

  el.spotlightStage.innerHTML = `
    <div class="mon-spotlight-card">
      <div class="mon-card-top">
        <div>
          <div class="mon-dex">#${String(mon.dex).padStart(4, '0')} · ${escapeHtml(mon.region)}</div>
          <div class="mon-name-row">
            <h2 class="mon-name">${escapeHtml(mon.name)}</h2>
            ${mon.shiny ? '<span class="shiny-pill">✨ RARE</span>' : ''}
            ${mon.isLegendary ? `<span class="legend-pill">★ ${escapeHtml((st.rules.capLabel || 'LEGEND').toUpperCase())}</span>` : ''}
          </div>
          <div class="type-row">
            ${mon.types
              .map((t) => {
                const tc = BADGE_COLORS[t] || BADGE_COLORS.Normal;
                return `<span class="type-pill" style="background:${tc.bg};color:${tc.text}">${t}</span>`;
              })
              .join('')}
            <span class="role-pill">${escapeHtml(mon.role)}</span>
            ${needsRoleFit ? `<span class="role-pill" style="border-color:rgba(52,211,153,0.45);color:#34D399;">🧩 Open ${escapeHtml(mon.role)} Slot</span>` : ''}
            ${isBargainFit ? '<span class="role-pill" style="border-color:rgba(245,196,81,0.45);color:#F5C451;">💎 Bargain Depth</span>' : ''}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;">
          <div class="mon-card-actions">
            <button id="btn-mon-details" class="btn-details-pill" style="margin-top:0;" type="button">Full Details</button>
            <div class="react-anchor">
              <button id="btn-react-toggle" class="btn-react-mini" type="button" title="Quick Reaction">😊</button>
              <div id="react-popover" class="react-popover ${appState.reactMenuOpen ? '' : 'hidden'}">
                ${['🔥', '👏', '😂', '😱', '💎'].map((em) => `<button type="button" class="react-emoji-btn" data-react-emoji="${em}">${em}</button>`).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="mon-art-wrap">
        <img
          class="mon-art-img"
          ${buildImgAttrs(mon, st.rules.categoryId || 'pokemon')}
          alt="${escapeHtml(mon.name)}"
        />
      </div>

      <div class="mon-meta-strip">
        <div class="mon-meta-box">
          <span>${escapeHtml(mLabels[0])}</span>
          <strong>${escapeHtml(mon.ability)}</strong>
        </div>
        <div class="mon-meta-box">
          <span>${escapeHtml(mLabels[1])}</span>
          <strong>${escapeHtml(mon.signatureMove)}</strong>
        </div>
      </div>
    </div>

    <div class="telemetry-card">
      <div class="timer-ring-wrap">
        <svg class="timer-svg" viewBox="0 0 120 120">
          <circle class="timer-track" cx="60" cy="60" r="54"></circle>
          <circle
            id="timer-ring-progress"
            class="timer-progress"
            cx="60" cy="60" r="54"
            style="stroke-dasharray:${circumference};stroke-dashoffset:${circumference * (1 - ratio)}"
          ></circle>
        </svg>
        <div class="timer-center">
          <div id="timer-sec-val" class="timer-sec">${Math.max(0, Math.ceil(lot.timeLeft))}s</div>
          <div class="timer-lbl">Clock</div>
        </div>
      </div>

      <div class="current-bid-box">
        <div class="bid-label">${lot.currentBid > 0 ? 'Current Highest Bid' : 'Opening Base Price'}</div>
        <div class="bid-amount">${formatMoney(lot.currentBid > 0 ? lot.currentBid : lot.basePrice)}</div>
        <div class="bidder-pill" style="${highestTeam ? `border:1.5px solid ${highestTeam.color};color:${highestTeam.color}` : ''}">
          ${
            highestTeam
              ? `${renderTeamBadgeHtml(highestTeam, st.rules.categoryId || 'pokemon', 22)} ${escapeHtml(highestTeam.ownerName || highestTeam.name)} (${escapeHtml(highestTeam.short)})`
              : 'Awaiting Opening Bid'
          }
        </div>
        <div class="timer-linear-track">
          <div id="timer-linear-fill" class="timer-linear-fill" style="width:${Math.round(ratio * 100)}%"></div>
        </div>
      </div>

      <div>
        <div style="font-size:0.68rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--text-muted);margin-bottom:6px;">Recent Bids</div>
        <div class="bid-history-mini">
          ${
            lot.bidHistory.length > 0
              ? lot.bidHistory
                  .slice(0, 6)
                  .map(
                    (b) => `
                <div class="bid-hist-item">
                  <span><strong style="color:${b.teamColor}">${escapeHtml(b.ownerName || b.teamShort)}</strong> (${escapeHtml(b.teamShort)}) bid</span>
                  <strong style="font-family:var(--font-mono)">${formatMoney(b.amount)}</strong>
                </div>
              `
                  )
                  .join('')
              : `<div style="font-size:0.76rem;color:var(--text-muted);text-align:center;padding:8px;">No bids placed yet</div>`
          }
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-mon-details')?.addEventListener('click', () => {
    openDetailsModal(mon, st.rules.categoryId || 'pokemon', {
      statusLabel: lot.currentBid > 0 ? `Current Bid: ${formatMoney(lot.currentBid)}` : `Base Price: ${formatMoney(lot.basePrice)}`,
      rules: st.rules,
    });
  });

  document.getElementById('btn-react-toggle')?.addEventListener('click', (e) => {
    e.stopPropagation();
    appState.reactMenuOpen = !appState.reactMenuOpen;
    document.getElementById('react-popover')?.classList.toggle('hidden', !appState.reactMenuOpen);
  });

  el.spotlightStage.querySelectorAll('[data-react-emoji]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const emoji = btn.dataset.reactEmoji;
      appState.reactMenuOpen = false;
      document.getElementById('react-popover')?.classList.add('hidden');
      const myTeam = st.teams.find((t) => t.id === appState.myTeamId);
      const sender = appState.isMultiplayer
        ? (appState.room?.players?.find((p) => p.id === mpClient.playerId)?.name || appState.lobby.playerName || 'You')
        : (appState.lobby.playerName || 'You');
      appState.lastLocalReactionAt = Date.now();
      spawnFloatingReaction(emoji, sender, myTeam?.color || '#2563EB');
      if (appState.isMultiplayer) {
        try {
          await mpClient.sendReaction(emoji);
        } catch {}
      }
    });
  });

  updateTimerUI();

  // Gently prefetch ONLY the immediate next lot image once per URL
  const nextUp = st.queue[0];
  if (nextUp) {
    prefetchArtOnce(getItemArtwork(nextUp.pokemon, st.rules.categoryId || 'pokemon', nextUp.pokemon.shiny));
  }

  // 4. Bid Action Bar
  const myTeam = st.teams.find((t) => t.id === appState.myTeamId);
  const nextBid = getRequiredNextBid(lot);
  const jump50L = roundCr(nextBid + 0.5);
  const jump1Cr = roundCr(nextBid + 1.0);

  const canMain = lot.status === 'ACTIVE' && canTeamBidOnLot(myTeam, lot, st.rules, nextBid);
  const canJump50L = lot.status === 'ACTIVE' && canTeamBidOnLot(myTeam, lot, st.rules, jump50L);
  const canJump1Cr = lot.status === 'ACTIVE' && canTeamBidOnLot(myTeam, lot, st.rules, jump1Cr);
  const myPassed = lot.passedTeamIds?.includes(myTeam?.id);
  const myPurse = myTeam?.purse || 0;
  const myOnBid = lot.status === 'ACTIVE' && lot.highestBidderId === myTeam?.id ? (lot.currentBid || 0) : 0;
  const afterWinPurse = Math.max(0, roundCr(myPurse - myOnBid));
  const afterNextPurse = Math.max(0, roundCr(myPurse - nextBid));

  el.bidControls.innerHTML = `
    <div class="bid-controls-main">
      <button id="btn-bid-main" class="btn-primary btn-bid-main" type="button" ${!canMain.ok ? 'disabled' : ''}>
        ${
          lot.highestBidderId === myTeam?.id
            ? `✓ Leading at ${formatMoney(lot.currentBid)}`
            : `🔨 ${lot.currentBid > 0 ? 'BID' : 'OPEN BID'} ${formatMoney(nextBid)}`
        }
      </button>
      <button id="btn-jump-50l" class="btn-jump" type="button" ${!canJump50L.ok ? 'disabled' : ''}>
        +50L (${formatMoney(jump50L)})
      </button>
      <button id="btn-jump-1cr" class="btn-jump" type="button" ${!canJump1Cr.ok ? 'disabled' : ''}>
        +1Cr (${formatMoney(jump1Cr)})
      </button>
      <button id="btn-pass-lot" class="btn-pass" type="button" ${lot.status !== 'ACTIVE' || myPassed || lot.highestBidderId === myTeam?.id ? 'disabled' : ''}>
        ${myPassed ? 'Passed' : 'Pass'}
      </button>
    </div>
    <div class="bid-controls-foot">
      <span>
        Your Purse: <strong style="color:var(--primary)">${formatMoney(myPurse)}</strong> ·
        ${
          myOnBid > 0
            ? `Active Bid: <strong style="color:var(--amber)">-${formatMoney(myOnBid)}</strong> · After Win: <strong style="color:var(--blue)">${formatMoney(afterWinPurse)}</strong>`
            : `Active Bid: <strong>₹0</strong>${canMain.ok ? ` · If Bid: <strong style="color:var(--blue)">${formatMoney(afterNextPurse)}</strong> left` : ''}`
        }
        ${!canMain.ok && lot.status === 'ACTIVE' ? ` · <span style="color:var(--red)">${escapeHtml(canMain.reason)}</span>` : ''}
      </span>
    </div>
  `;

  document.getElementById('btn-bid-main')?.addEventListener('click', () => handleHumanBid(nextBid));
  document.getElementById('btn-jump-50l')?.addEventListener('click', () => handleHumanBid(jump50L));
  document.getElementById('btn-jump-1cr')?.addEventListener('click', () => handleHumanBid(jump1Cr));
  document.getElementById('btn-pass-lot')?.addEventListener('click', handleHumanPass);

  // 5. Right Panel
  renderRightPanel();

  // 6. Hidden Yash Analytics Drawer (renders nothing for other players)
  renderYashAnalyticsDrawer();
}

async function handleHumanBid(amount) {
  if (appState.isMultiplayer) {
    try {
      await mpClient.placeBid(amount);
    } catch (err) {
      showToast(err.message, 'error');
    }
  } else {
    // Unpass if human decides to jump back in
    const lot = appState.auction?.currentLot;
    if (lot?.passedTeamIds) {
      lot.passedTeamIds = lot.passedTeamIds.filter((id) => id !== appState.myTeamId);
    }
    executeLocalBid(appState.myTeamId, amount);
  }
}

async function handleHumanPass() {
  if (appState.isMultiplayer) {
    try {
      await mpClient.passLot();
    } catch (err) {
      showToast(err.message, 'error');
    }
    return;
  }

  const st = appState.auction;
  const lot = st?.currentLot;
  if (!lot || lot.status !== 'ACTIVE') return;
  if (lot.highestBidderId === appState.myTeamId) return;

  if (!lot.passedTeamIds.includes(appState.myTeamId)) {
    lot.passedTeamIds.push(appState.myTeamId);
  }
  pushLocalFeed('system', `You passed on ${lot.pokemon.name}.`);

  // If no AI wants to bid, resolve rapidly so player doesn't wait!
  if (!pickAiBidder(st)) {
    lot.timeLeft = Math.min(lot.timeLeft, 0.9);
  }
  renderAuctionFull();
}

// ================= RIGHT PANEL RENDERER =================
function renderRightPanel() {
  const st = appState.auction;
  if (!st) return;

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === appState.activeRightTab);
  });

  if (appState.activeRightTab === 'squad') {
    const myTeam = st.teams.find((t) => t.id === appState.myTeamId) || st.teams[0];
    const analysis = analyzeSquad(myTeam, st.rules);
    const rolesList = st.rules.roles || [];
    const safeRoles = [...new Set([...rolesList, ...myTeam.squad.map((m) => m.role).filter(Boolean)])];
    if (!safeRoles.length) safeRoles.push('Squad');

    const totalMax = Number(st.rules.maxSquad) || 10;
    const baseRoles = rolesList.length ? rolesList : safeRoles;
    const baseEach = Math.floor(totalMax / baseRoles.length);
    const rem = totalMax % baseRoles.length;
    const nomCapMap = new Map();
    safeRoles.forEach((r, idx) => {
      nomCapMap.set(r, idx < baseRoles.length ? baseEach + (idx < rem ? 1 : 0) : 0);
    });

    const roleBuckets = new Map(safeRoles.map((r) => [r, []]));
    myTeam.squad.forEach((mon) => {
      const r = mon.role || safeRoles[0];
      if (!roleBuckets.has(r)) roleBuckets.set(r, []);
      roleBuckets.get(r).push(mon);
    });

    let freeLeft = Math.max(0, totalMax - myTeam.squad.length);
    const roleSectionsHtml = safeRoles
      .map((roleName) => {
        const inRole = roleBuckets.get(roleName) || [];
        const nomCap = nomCapMap.get(roleName) || 0;
        const wantedEmpty = Math.max(0, nomCap - inRole.length);
        const activeBlank = Math.min(wantedEmpty, freeLeft);
        freeLeft -= activeBlank;
        const disabledSlots = wantedEmpty - activeBlank;
        const extraCount = nomCap > 0 ? Math.max(0, inRole.length - nomCap) : 0;
        const showZeroCapBlank = nomCap === 0 && inRole.length === 0;
        const remainingTotal = Math.max(0, totalMax - myTeam.squad.length);

        const signedRowsHtml = inRole
          .map((mon, idx) => {
            const refund = roundCr(Math.max(0.1, (mon.pricePaid || mon.basePrice || 0.5) * 0.5));
            const isOverflow = nomCap > 0 && idx >= nomCap;
            return `
              <div class="squad-mon-row" data-inspect-dex="${mon.dex}" style="cursor:pointer;">
                <div class="squad-mon-left">
                  <img class="squad-mon-thumb" ${buildImgAttrs(mon, st.rules.categoryId || 'pokemon')} alt="${escapeHtml(mon.name)}" />
                  <div>
                    <div class="squad-mon-name">${escapeHtml(mon.name)} ${mon.shiny ? '✨' : ''} ${mon.isLegendary ? '★' : ''} ${isOverflow ? '<span class="squad-extra-pill">+Extra</span>' : ''}</div>
                    <div class="squad-mon-sub">${mon.types.join('/')} · ${escapeHtml(mon.role || roleName)}</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                  <div class="squad-mon-price">${formatMoney(mon.pricePaid)}${mon.retained ? ' (R)' : ''}</div>
                  ${
                    st.phase === 'AUCTION'
                      ? `<button type="button" class="btn-sell-mon" data-sell-dex="${mon.dex}" title="Sell back to pool for +${formatMoney(refund)}">💸 Sell</button>`
                      : ''
                  }
                </div>
              </div>
            `;
          })
          .join('');

        const blankRowsHtml = Array.from({ length: activeBlank }, () =>
          `<div class="squad-slot-blank">Open ${escapeHtml(roleName)} Slot</div>`
        ).join('');

        const disabledRowsHtml = Array.from({ length: disabledSlots }, () =>
          `<div class="squad-slot-disabled">Slot Disabled (Used by Extra Signing)</div>`
        ).join('');

        const zeroCapHtml = showZeroCapBlank
          ? remainingTotal > 0
            ? `<div class="squad-slot-blank">Open ${escapeHtml(roleName)} Slot</div>`
            : `<div class="squad-slot-disabled">Slot Disabled (Squad Cap Full)</div>`
          : '';

        const countLabel = extraCount > 0
          ? `${inRole.length}/${nomCap} (+${extraCount} Extra)`
          : nomCap > 0
            ? `${inRole.length}/${nomCap}`
            : `${inRole.length}`;

        return `
          <div class="squad-role-group">
            <div class="squad-role-header">
              <span>${escapeHtml(roleName)}</span>
              <span class="squad-role-count ${extraCount > 0 ? 'overflow' : ''}">${countLabel}</span>
            </div>
            <div class="squad-role-slots">
              ${signedRowsHtml}
              ${blankRowsHtml}
              ${disabledRowsHtml}
              ${zeroCapHtml}
            </div>
          </div>
        `;
      })
      .join('');

    el.rightPanelBody.innerHTML = `
      <div class="synergy-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;gap:8px;">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            ${renderTeamBadgeHtml(myTeam, st.rules.categoryId || 'pokemon', 26)}
            <strong style="font-size:0.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(myTeam.name)} Squad</strong>
          </div>
          ${analysis.balancedRoster ? '<span class="balanced-badge">⚖️ Balanced Bonus</span>' : ''}
        </div>
        <div class="synergy-metrics">
          <div class="metric-mini"><strong>${myTeam.squad.length}</strong><span>Signed</span></div>
          <div class="metric-mini"><strong>${analysis.offensiveCoverageCount}/18</strong><span>Synergy</span></div>
          <div class="metric-mini"><strong>${myTeam.squad.length}/${st.rules.maxSquad}</strong><span>Squad Cap</span></div>
        </div>
        <div style="font-size:0.68rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px;">Role Coverage</div>
        <div class="role-checklist">
          ${rolesList.map((r) => `<span class="role-chip ${analysis.rolesCovered.includes(r) ? 'covered' : ''}">${escapeHtml(r)}</span>`).join('')}
        </div>
        ${
          analysis.sharedWeaknesses.length > 0
            ? `<div style="margin-top:9px;font-size:0.74rem;color:var(--red);">⚠ Shared weakness: ${analysis.sharedWeaknesses.map((w) => w.type).join(', ')}</div>`
            : ''
        }
      </div>

      <div class="squad-mini-list">
        ${roleSectionsHtml}
      </div>
    `;
    el.rightPanelBody.querySelectorAll('[data-sell-dex]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleSellCharacter(Number(btn.dataset.sellDex));
      });
    });
    el.rightPanelBody.querySelectorAll('[data-inspect-dex]').forEach((row) => {
      row.addEventListener('click', () => {
        const mon = myTeam.squad.find((m) => m.dex === Number(row.dataset.inspectDex));
        if (mon) openDetailsModal(mon, st.rules.categoryId || 'pokemon', { statusLabel: `Signed for ${formatMoney(mon.pricePaid)}`, rules: st.rules });
      });
    });
    return;
  }

  if (appState.activeRightTab === 'teams') {
    const inspectId = appState.selectedInspectTeamId || '__ALL__';
    const isAllPlayers = inspectId === '__ALL__';
    const target = isAllPlayers ? st.teams[0] : (st.teams.find((t) => t.id === inspectId) || st.teams[0]);
    const renderSquadRows = (teamObj) =>
      teamObj.squad.length > 0
        ? teamObj.squad
            .map(
              (mon) => `
          <div class="squad-mon-row">
            <div class="squad-mon-left">
              <img class="squad-mon-thumb" ${buildImgAttrs(mon, st.rules.categoryId || 'pokemon')} alt="${escapeHtml(mon.name)}" />
              <div>
                <div class="squad-mon-name">${escapeHtml(mon.name)} ${mon.shiny ? '✨' : ''}</div>
                <div class="squad-mon-sub">${mon.types.join('/')} · ${mon.role}</div>
              </div>
            </div>
            <div class="squad-mon-price">${formatMoney(mon.pricePaid)}</div>
          </div>
        `
            )
            .join('')
        : `<div style="text-align:center;color:var(--text-muted);font-size:0.78rem;padding:12px;">No signings yet</div>`;

    el.rightPanelBody.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;">
        <button type="button" class="pool-filter-btn ${isAllPlayers ? 'active' : ''}" data-pick-inspect="__ALL__" style="padding:4px 8px;font-size:0.7rem;">👥 All Players</button>
        ${st.teams
          .map(
            (t) => `<button type="button" class="pool-filter-btn ${!isAllPlayers && t.id === target.id ? 'active' : ''}" data-pick-inspect="${t.id}" style="padding:4px 8px;font-size:0.7rem;">${escapeHtml(t.ownerName || t.name)} (${t.squad.length})</button>`
          )
          .join('')}
      </div>
      <select id="sel-inspect-team" class="select-input">
        <option value="__ALL__" ${isAllPlayers ? 'selected' : ''}>👥 All Players — Who Bought Whom</option>
        ${st.teams
          .map(
            (t) => `<option value="${t.id}" ${!isAllPlayers && t.id === target.id ? 'selected' : ''}>${escapeHtml(t.ownerName || t.name)} · ${escapeHtml(t.name)} (${t.squad.length} bought · ${formatMoney(t.purse)})</option>`
          )
          .join('')}
      </select>
      ${
        isAllPlayers
          ? `<div class="squad-mini-list" style="margin-top:8px;">
              ${st.teams
                .map(
                  (tm) => `
                <div class="synergy-card" style="padding:9px 10px;margin-bottom:8px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.8rem;gap:6px;margin-bottom:6px;">
                    <span style="display:flex;align-items:center;gap:6px;">
                      ${renderTeamBadgeHtml(tm, st.rules.categoryId || 'pokemon', 22)}
                      <strong>${escapeHtml(tm.ownerName || tm.name)}</strong>
                      <span style="color:var(--text-muted);font-size:0.72rem;">(${escapeHtml(tm.name)})</span>
                    </span>
                    <span style="font-family:var(--font-mono);font-size:0.74rem;color:var(--primary);">${tm.squad.length} bought · ${formatMoney(tm.purse)}</span>
                  </div>
                  ${renderSquadRows(tm)}
                </div>
              `
                )
                .join('')}
            </div>`
          : `<div class="synergy-card">
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.84rem;gap:8px;">
                <span style="display:flex;align-items:center;gap:7px;">
                  ${renderTeamBadgeHtml(target, st.rules.categoryId || 'pokemon', 24)}
                  <span>Player: <strong>${escapeHtml(target.ownerName || target.name)}</strong> (${escapeHtml(target.name)})</span>
                </span>
                <span>Signed: <strong>${target.squad.length}</strong></span>
              </div>
            </div>
            <div class="squad-mini-list">
              ${renderSquadRows(target)}
            </div>`
      }
    `;

    document.getElementById('sel-inspect-team')?.addEventListener('change', (e) => {
      appState.selectedInspectTeamId = e.target.value;
      renderRightPanel();
    });
    el.rightPanelBody.querySelectorAll('[data-pick-inspect]').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.selectedInspectTeamId = btn.dataset.pickInspect;
        renderRightPanel();
      });
    });
    return;
  }

  // Feed & Chat
  const existingChatInput = document.getElementById('inp-chat');
  const prevDraft = existingChatInput ? existingChatInput.value : '';

  el.rightPanelBody.innerHTML = `
    <div class="feed-list">
      ${st.feed
        .map(
          (f) => `
        <div class="feed-item ${f.type}">
          <div>${escapeHtml(f.text)}</div>
          <span class="feed-ts">${escapeHtml(f.ts)}</span>
        </div>
      `
        )
        .join('')}
    </div>
    <form id="chat-form" class="chat-form">
      <input id="inp-chat" class="input-text" maxlength="140" placeholder="Send chat or trash talk..." value="${escapeHtml(prevDraft)}" />
      <button class="btn-secondary" type="submit">Send</button>
    </form>
  `;

  document.getElementById('chat-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const inp = document.getElementById('inp-chat');
    const text = inp?.value.trim();
    if (!text) return;
    inp.value = '';
    if (appState.isMultiplayer) {
      try {
        await mpClient.sendChat(text);
      } catch (err) {
        showToast(err.message, 'error');
      }
    } else {
      const me = st.teams.find((t) => t.id === appState.myTeamId);
      pushLocalFeed('chat', `${me?.ownerName || 'You'}: "${text}"`);
      renderRightPanel();
    }
  });
}

// ================= FINALE RENDERER =================
function recordSeasonHistory(st, topWin) {
  if (!topWin || topWin.winProb <= 0) return;
  try {
    const key = 'pokeauction_season_history';
    const prev = JSON.parse(localStorage.getItem(key) || '{}');
    const catId = st.rules.categoryId || 'pokemon';
    prev[catId] = {
      categoryId: catId,
      categoryName: st.rules.categoryName || 'Pokémon',
      winnerName: topWin.team.name,
      ownerName: topWin.team.ownerName,
      color: topWin.team.color,
      winProb: topWin.winProb,
      powerScore: topWin.analysis.powerScore,
      soldCount: topWin.count,
    };
    localStorage.setItem(key, JSON.stringify(prev));
  } catch {}
}

function getSeasonHistory() {
  try {
    return Object.values(JSON.parse(localStorage.getItem('pokeauction_season_history') || '{}'));
  } catch {
    return [];
  }
}

function renderFinale() {
  const st = appState.auction;
  if (!st) return;
  clearPersonalWinRate();
  const result = simulateChampionship(st.teams, st.rules);
  const winRates = computeLiveWinProbabilities(st.teams, st.rules);
  const roleCategories = computeRoleCategoryWinRates(st.teams, st.rules);
  const winMap = new Map(winRates.map((w) => [w.team.id, w]));
  const catId = st.rules.categoryId || 'pokemon';
  const cat = getCategoryConfig(catId);
  const maxPoolOvr = Math.max(...cat.pool.map((p) => p.ovr || 90), 85);

  const battleWinner = st.battle?.winnerTeamId ? st.teams.find((t) => t.id === st.battle.winnerTeamId) : null;
  const topWin = winRates[0] || null;
  const runnerUp = winRates[1] || null;
  const champ = battleWinner || (topWin && topWin.winProb > 0 ? topWin.team : result.champion);
  const champEntry = champ ? winMap.get(champ.id) : topWin;
  const champRate = battleWinner ? (champEntry?.winProb || 100) : (topWin ? topWin.winProb : 0);

  let marginBadge = 'Final Draft Winner';
  let winReasonText = 'Finished #1 in overall team strength, realistic character tiers, and squad role balance.';
  if (battleWinner && st.battle?.sides?.length === 2) {
    const winSide = st.battle.sides.find((s) => s.teamId === battleWinner.id);
    const loseSide = st.battle.sides.find((s) => s.teamId !== battleWinner.id);
    const aliveLeft = winSide ? winSide.roster.filter((f) => f.hp > 0).length : 0;
    marginBadge = `Won 1v1 Battle (${aliveLeft}/${winSide?.roster?.length || 3} fighters standing)`;
    winReasonText = `${battleWinner.name} knocked out ${loseSide?.teamName || 'the opponent'} in turn-based 1v1 combat using realistic character durability & attack choices.`;
  } else if (topWin && runnerUp && topWin.team.id === champ?.id) {
    const rateMargin = Math.max(0, topWin.winProb - runnerUp.winProb);
    const scoreMargin = Math.max(0, Math.round((topWin.analysis.powerScore - runnerUp.analysis.powerScore) * 10) / 10);
    marginBadge = rateMargin > 0
      ? `Won by +${rateMargin}% Win Odds (+${scoreMargin} Power ahead of #2 ${runnerUp.team.short})`
      : `+${scoreMargin} Power ahead of #2 ${runnerUp.team.short}`;
    const cStars = [...(champ?.squad || [])].sort((a, b) => (b.ovr || 0) - (a.ovr || 0));
    const cTopStar = cStars[0];
    const rTopStar = [...(runnerUp.team.squad || [])].sort((a, b) => (b.ovr || 0) - (a.ovr || 0))[0];
    winReasonText = `${champ.name} beat #2 ${runnerUp.team.name} because they built a stronger squad (${topWin.analysis.powerScore} vs ${runnerUp.analysis.powerScore} Power)${cTopStar ? `, mainly led by match-winner ${cTopStar.name}` : ''}${rTopStar ? ` outscoring ${rTopStar.name}` : ''}.`;
  }

  const mvpHeroes = [...(champ?.squad || [])].sort((a, b) => (b.ovr || 0) - (a.ovr || 0)).slice(0, 3);
  recordSeasonHistory(st, topWin);
  const seasonList = getSeasonHistory();

  el.viewFinale.innerHTML = `
    <div class="finale-banner finale-banner-clean">
      <div class="finale-hero-top">
        <div class="lobby-kicker">🏆 Official Winner — ${escapeHtml(st.rules.categoryName || 'Auction')}</div>
        <button id="btn-new-auction" class="btn-primary" style="padding:9px 18px;font-size:0.86rem;" type="button">🔄 Play Again</button>
      </div>
      ${champ ? `<div style="display:flex;justify-content:center;margin:10px 0 8px;">${renderTeamBadgeHtml(champ, catId, 66)}</div>` : ''}
      <h1 style="color:${champ?.color || '#FFFFFF'}">${escapeHtml(champ?.name || 'League Champion')} ${champRate > 0 ? `(${champRate}% Win Odds)` : ''}</h1>
      <div class="finale-margin-pill">${escapeHtml(marginBadge)}</div>
      <p class="finale-reason-copy">${escapeHtml(winReasonText)}</p>
      ${
        mvpHeroes.length > 0
          ? `<div style="margin-top:12px;">
              <div style="font-size:0.74rem;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#93C5FD;">🌟 Main Characters Who Won This Auction</div>
              <div class="finale-mvp-strip">
                ${mvpHeroes
                  .map(
                    (h, idx) => `<div class="finale-mvp-chip">
                  <img ${buildImgAttrs(h, catId)} alt="${escapeHtml(h.name)}" />
                  <div style="text-align:left;">
                    <div style="font-size:0.82rem;font-weight:800;color:#FFFFFF;">${idx === 0 ? '👑 MVP · ' : ''}${escapeHtml(h.name)}</div>
                    <div style="font-size:0.71rem;color:#CBD5E1;">${escapeHtml(h.role)} · ${computeCharacterPowerRate(h, maxPoolOvr)}% Power</div>
                  </div>
                </div>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }
      <p style="color:var(--text-muted);font-size:0.82rem;margin-top:8px;">
        Manager: <strong>${escapeHtml(champ?.ownerName || '')}</strong> · ${champ?.squad.length || 0} characters signed · Purse Left: ${formatMoney(champ?.purse || 0)}
      </p>

      <div class="finale-explain-strip">
        <div class="finale-explain-pill"><strong>1. Top Star Core (High Priority)</strong><span>${mvpHeroes[0] ? `${escapeHtml(mvpHeroes[0].name)} (${computeCharacterPowerRate(mvpHeroes[0], maxPoolOvr)}%)` : 'Big stars'} lead the top core rating</span></div>
        <div class="finale-explain-pill"><strong>2. Balance &amp; Support Chemistry</strong><span>Role balance (${champEntry?.analysis?.rolesCovered?.length || 0} roles) + affordable depth strengthen the squad</span></div>
        <div class="finale-explain-pill"><strong>3. Why #1 Beat #2</strong><span>${runnerUp ? `${escapeHtml(champ?.short || '')} scored ${champEntry?.analysis?.powerScore || 0} vs ${runnerUp.team.short} ${runnerUp.analysis.powerScore}` : 'Clear points lead'}</span></div>
      </div>
    </div>

    ${
      winRates.length >= 2 && runnerUp
        ? `<div class="lobby-card finale-compare-card" style="margin-bottom:18px;">
            <div class="section-title">
              <span>Head-to-Head Breakdown (#1 Winner vs #2 Runner-Up)</span>
              <span class="badge-muted">Easy Comparison</span>
            </div>
            <div class="finale-vs-grid">
              ${[winRates[0], runnerUp]
                .map((entry, i) => {
                  const topChar = [...entry.team.squad].sort((a, b) => (b.ovr || 0) - (a.ovr || 0))[0];
                  return `
                <div class="finale-vs-side ${i === 0 ? 'is-winner' : ''}" style="border-color:${entry.team.color}55;">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
                    <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                      ${renderTeamBadgeHtml(entry.team, catId, 34)}
                      <div style="min-width:0;">
                        <div style="font-weight:800;font-size:0.95rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">#${i + 1} ${escapeHtml(entry.team.name)}</div>
                        <div style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(entry.team.ownerName)}</div>
                      </div>
                    </div>
                    <strong style="font-family:var(--font-mono);font-size:1.15rem;color:${i === 0 ? '#15803D' : 'var(--text-secondary)'};">${entry.winProb}%</strong>
                  </div>
                  <div class="finale-vs-metrics">
                    <div><span>Total Power</span><strong>${entry.analysis.powerScore}</strong></div>
                    <div><span>Avg OVR</span><strong>${entry.analysis.avgOvr || '--'}</strong></div>
                    <div><span>Role Synergy</span><strong>${entry.analysis.synergyBonus}</strong></div>
                    <div><span>Best Star</span><strong>${topChar ? `${escapeHtml(topChar.name)} (${computeCharacterPowerRate(topChar, maxPoolOvr)}%)` : '—'}</strong></div>
                  </div>
                </div>
              `;
                })
                .join('')}
            </div>
          </div>`
        : ''
    }

    <div class="lobby-card" style="margin-bottom:18px;">
      <div class="section-title">
        <span>Final Standings &amp; Squads (Ranked #1 to #${winRates.length})</span>
        <span class="badge-muted">Bought Characters</span>
      </div>
      <div class="squad-mini-list">
        ${winRates
          .map((w) => {
            const leaderScore = winRates[0]?.analysis?.powerScore || 0;
            const gapPts = Math.round((w.analysis.powerScore - leaderScore) * 10) / 10;
            const gapLabel = w.rank === 1 ? 'Champion' : `${gapPts} pts vs #1`;
            const sortedSquad = [...w.team.squad].sort((a, b) => (b.ovr || 0) - (a.ovr || 0));
            return `
          <div class="odds-row ${w.rank === 1 && w.winProb > 0 ? 'is-fav' : ''}">
            <div class="odds-row-head">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                <div class="team-badge" style="width:26px;height:26px;font-size:0.68rem;background:${w.team.color}">#${w.rank}</div>
                ${renderTeamBadgeHtml(w.team, catId, 32)}
                <div style="min-width:0;">
                  <div style="font-weight:800;font-size:0.9rem;">${escapeHtml(w.team.name)} ${w.team.id === appState.myTeamId ? '(You)' : ''}</div>
                  <div style="font-size:0.73rem;color:var(--text-muted);">${w.count} signed · Power ${w.analysis.powerScore} · Avg OVR ${w.analysis.avgOvr || '--'} · <strong>${gapLabel}</strong></div>
                </div>
              </div>
              <strong style="font-family:var(--font-mono);font-size:1.05rem;color:${w.winProb > 0 && w.rank === 1 ? '#15803D' : 'var(--text-main)'}">${w.winProb}%</strong>
            </div>
            <div class="odds-bar-track" style="margin-bottom:8px;">
              <div class="odds-bar-fill" style="width:${w.winProb}%;background:${w.team.color}"></div>
            </div>
            <div class="finale-squad-pills">
              ${
                sortedSquad.length > 0
                  ? sortedSquad
                      .map((m) => {
                        const rate = computeCharacterPowerRate(m, maxPoolOvr);
                        return `<span class="finale-char-pill">${escapeHtml(m.name)} <strong>${rate}%</strong></span>`;
                      })
                      .join('')
                  : '<span style="font-size:0.74rem;color:var(--text-muted);">No characters signed</span>'
              }
            </div>
          </div>
        `;
          })
          .join('')}
      </div>
    </div>

    <div class="awards-grid">
      <div class="award-card">
        <div class="award-kicker">🏆 Highest Bid Signing</div>
        ${
          result.awards.goldenGavel
            ? `<div style="font-weight:800;font-size:1.05rem;">${escapeHtml(result.awards.goldenGavel.name)} — ${formatMoney(result.awards.goldenGavel.pricePaid)}</div>
               <div style="color:var(--text-secondary);font-size:0.8rem;margin-top:4px;">Signed by ${escapeHtml(result.awards.goldenGavel.teamName)} (OVR ${result.awards.goldenGavel.ovr})</div>`
            : '<div>—</div>'
        }
      </div>
      <div class="award-card">
        <div class="award-kicker">💎 Best Bargain Buy</div>
        ${
          result.awards.moneyballSteal
            ? `<div style="font-weight:800;font-size:1.05rem;">${escapeHtml(result.awards.moneyballSteal.name)} — ${formatMoney(result.awards.moneyballSteal.pricePaid)}</div>
               <div style="color:var(--text-secondary);font-size:0.8rem;margin-top:4px;">OVR ${result.awards.moneyballSteal.ovr} value steal for ${escapeHtml(result.awards.moneyballSteal.teamName)}</div>`
            : '<div>—</div>'
        }
      </div>
      <div class="award-card">
        <div class="award-kicker">🧬 Best Balanced Team</div>
        ${
          result.awards.bestSynergy
            ? `<div style="font-weight:800;font-size:1.05rem;">${escapeHtml(result.awards.bestSynergy.name)}</div>
               <div style="color:var(--text-secondary);font-size:0.8rem;margin-top:4px;">Strongest Attack, Tank &amp; Support mix</div>`
            : '<div>—</div>'
        }
      </div>
    </div>

    <div class="finale-grid">
      <div class="lobby-card">
        <div class="section-title">
          <span>Best Team by Role</span>
          <span class="badge-muted">Role Leaders</span>
        </div>
        <div class="cat-winrate-grid" style="grid-template-columns:1fr;">
          ${roleCategories
            .map(
              (rc) => `
            <div class="cat-winrate-card">
              <div class="cat-winrate-head">
                <span>${escapeHtml(rc.role)}</span>
                <span class="badge-muted" style="${rc.winner ? `background:#DCFCE7;color:#15803D;` : ''}">
                  ${rc.winner ? `${escapeHtml(rc.winner.name)} (${rc.winnerProb}%)` : 'No Buys'}
                </span>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="lobby-card">
        <div class="section-title"><span>Playoff Simulation Matches</span></div>
        ${
          result.matches.length > 0
            ? result.matches
                .map(
                  (m) => `
                <div class="match-card">
                  <div class="match-head">
                    <span>${escapeHtml(m.stage)}</span>
                    <span>Winner: ${escapeHtml(m.winner.short)} (${winMap.get(m.winner.id)?.winProb ?? 0}% odds)</span>
                  </div>
                  <div class="match-teams">
                    <span style="color:${m.winner.id === m.teamA.id ? '#15803D' : 'var(--text-secondary)'}">${escapeHtml(m.teamA.name)} (${m.scoreA})</span>
                    <span style="font-size:0.8rem;color:var(--text-muted);">vs</span>
                    <span style="color:${m.winner.id === m.teamB.id ? '#15803D' : 'var(--text-secondary)'}">${escapeHtml(m.teamB.name)} (${m.scoreB})</span>
                  </div>
                  <div class="match-highlights">
                    ${m.highlights.map((h) => `<div>• ${escapeHtml(h)}</div>`).join('')}
                  </div>
                </div>
              `
                )
                .join('')
            : `<div style="color:var(--text-muted);font-size:0.85rem;padding:16px 0;">Single franchise draft completed.</div>`
        }
      </div>
    </div>

    ${
      seasonList.length > 0
        ? `<div class="lobby-card" style="margin-top:18px;">
            <div class="section-title">
              <span>Past Seasons — Category Winners</span>
              <button id="btn-reset-season" class="btn-secondary" style="padding:5px 10px;font-size:0.74rem;" type="button">Reset History</button>
            </div>
            <div class="cat-winrate-grid">
              ${seasonList
                .map(
                  (s) => `
                <div class="cat-winrate-card">
                  <div class="cat-winrate-head">
                    <span>${escapeHtml(s.categoryName)}</span>
                    <strong style="color:var(--primary);font-family:var(--font-mono);">${s.winProb}%</strong>
                  </div>
                  <div style="font-weight:700;font-size:0.86rem;color:${s.color}">${escapeHtml(s.winnerName)}</div>
                  <div style="font-size:0.72rem;color:var(--text-muted);">Manager: ${escapeHtml(s.ownerName)} · Power ${s.powerScore}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>`
        : ''
    }
  `;

  document.getElementById('btn-new-auction')?.addEventListener('click', exitToLobby);
  document.getElementById('btn-reset-season')?.addEventListener('click', () => {
    try {
      localStorage.removeItem('pokeauction_season_history');
    } catch {}
    renderFinale();
  });
}

// ================= CHARACTER DETAILS & ALL CHARACTERS POOL MODALS =================
const STAT_FULL_NAMES = {
  HP: 'Health (HP)',
  ATK: 'Attack',
  DEF: 'Defense',
  SPA: 'Special Attack',
  SPE: 'Speed',
  DUR: 'Durability',
  STR: 'Strength',
  INT: 'Intelligence',
  NRG: 'Energy',
  BOX: 'Box Office',
  ACT: 'Acting',
  FAN: 'Fan Base',
  CRFT: 'Craft',
  MUS: 'Music',
  HYP: 'Hype',
  DIR: 'Direction',
  REW: 'Rewatch',
};

function getFullStatLabel(code, catId) {
  if (code === 'SPD') {
    return catId === 'pokemon' || catId === 'pokemon_battle' ? 'Special Defense' : 'Speed';
  }
  return STAT_FULL_NAMES[code] || code;
}

function openDetailsModal(mon, categoryId = 'pokemon', opts = {}) {
  const cat = getCategoryConfig(categoryId);
  const rules = opts.rules || { statLabels: cat.statLabels, metaLabels: cat.metaLabels, capLabel: cat.capLabel };
  const sLabels = rules.statLabels || cat.statLabels;
  const mLabels = rules.metaLabels || cat.metaLabels;
  const statEntries = [
    [getFullStatLabel(sLabels[0], cat.id), mon.stats.hp, '#4ADE80'],
    [getFullStatLabel(sLabels[1], cat.id), mon.stats.atk, '#FB7185'],
    [getFullStatLabel(sLabels[2], cat.id), mon.stats.def, '#FBBF24'],
    [getFullStatLabel(sLabels[3], cat.id), mon.stats.spa, '#38BDF8'],
    [getFullStatLabel(sLabels[4], cat.id), mon.stats.spd, '#A78BFA'],
    [getFullStatLabel(sLabels[5], cat.id), mon.stats.spe, '#F472B6'],
  ];

  el.detailsModalTitle.textContent = `${mon.name} — Complete Details`;
  el.detailsModalBody.innerHTML = `
    <div class="details-hero">
      <img
        class="details-art"
        ${buildImgAttrs(mon, categoryId)}
        alt="${escapeHtml(mon.name)}"
      />
      <div>
        <div class="mon-dex">#${String(mon.dex).padStart(4, '0')} · ${escapeHtml(mon.region)} · ${escapeHtml(cat.name)}</div>
        <h3 style="font-size:1.35rem;font-weight:800;margin:3px 0 6px;">${escapeHtml(mon.name)} ${mon.shiny ? '✨' : ''}</h3>
        <div class="type-row" style="margin-bottom:10px;">
          ${mon.types
            .map((t) => {
              const tc = BADGE_COLORS[t] || BADGE_COLORS.Normal;
              return `<span class="type-pill" style="background:${tc.bg};color:${tc.text}">${t}</span>`;
            })
            .join('')}
          <span class="role-pill">${escapeHtml(mon.role)}</span>
          ${mon.isLegendary ? `<span class="legend-pill">★ ${escapeHtml((rules.capLabel || 'LEGEND').toUpperCase())}</span>` : ''}
        </div>
        <div style="font-size:0.84rem;color:var(--text-secondary);">
          Base: <strong>${formatMoney(mon.basePrice)}</strong>
          ${opts.statusLabel ? ` · <span style="color:var(--blue);font-weight:700;">${escapeHtml(opts.statusLabel)}</span>` : ''}
        </div>
      </div>
    </div>

    <div class="mon-meta-strip">
      <div class="mon-meta-box"><span>${escapeHtml(mLabels[0])}</span><strong>${escapeHtml(mon.ability)}</strong></div>
      <div class="mon-meta-box"><span>${escapeHtml(mLabels[1])}</span><strong>${escapeHtml(mon.signatureMove)}</strong></div>
    </div>

    <div class="stat-bars">
      ${statEntries
        .map(
          ([lbl, val, color]) => `
        <div class="stat-row">
          <span class="stat-lbl">${lbl}</span>
          <div class="stat-track"><div class="stat-fill" style="width:${Math.min(100, Math.round((val / 160) * 100))}%;background:${color}"></div></div>
          <span class="stat-val">${val}</span>
        </div>
      `
        )
        .join('')}
    </div>
  `;
  el.detailsModal.classList.remove('hidden');
}

function buildPoolCatalog() {
  const st = appState.auction;
  if (st && appState.view === 'AUCTION') {
    const catId = st.rules.categoryId || 'pokemon';
    const cat = getCategoryConfig(catId);
    const maxOvr = Math.max(...cat.pool.map((p) => p.ovr || 90), 85);
    const items = [];
    const upcomingItems = [];
    const seen = new Set();

    if (st.currentLot) {
      seen.add(st.currentLot.pokemon.dex);
      items.push({
        mon: st.currentLot.pokemon,
        status: 'live',
        label: 'Live Now',
        basePrice: st.currentLot.basePrice,
        powerRate: computeCharacterPowerRate(st.currentLot.pokemon, maxOvr),
      });
    }
    st.queue.forEach((q, idx) => {
      const rate = computeCharacterPowerRate(q.pokemon, maxOvr);
      upcomingItems.push({
        mon: q.pokemon,
        status: 'upcoming',
        queuePos: idx + 1,
        label: `Up Next #${idx + 1} · ${q.isAccelerated ? 'Accelerated' : q.potName} · ${formatMoney(q.basePrice)}`,
        basePrice: q.basePrice,
        powerRate: rate,
      });
      if (!seen.has(q.pokemon.dex)) {
        seen.add(q.pokemon.dex);
        items.push({
          mon: q.pokemon,
          status: 'avail',
          label: `Upcoming #${idx + 1} · ${formatMoney(q.basePrice)}`,
          basePrice: q.basePrice,
          powerRate: rate,
        });
      }
    });
    for (const u of st.unsoldPool || []) {
      const rate = computeCharacterPowerRate(u.pokemon, maxOvr);
      if (!seen.has(u.pokemon.dex)) {
        seen.add(u.pokemon.dex);
        items.push({ mon: u.pokemon, status: 'unsold', label: 'Unsold (Returning)', basePrice: u.basePrice, powerRate: rate });
      }
    }
    for (const t of st.teams) {
      for (const m of t.squad) {
        if (!seen.has(m.dex)) {
          seen.add(m.dex);
          items.push({
            mon: m,
            status: 'sold',
            label: `${t.short} · ${formatMoney(m.pricePaid)}`,
            basePrice: m.basePrice,
            powerRate: computeCharacterPowerRate(m, maxOvr),
          });
        }
      }
    }
    for (const p of cat.pool) {
      if (!seen.has(p.dex)) {
        seen.add(p.dex);
        items.push({
          mon: p,
          status: 'avail',
          label: `Reserve Pool · ${formatMoney(p.basePrice)}`,
          basePrice: p.basePrice,
          powerRate: computeCharacterPowerRate(p, maxOvr),
        });
      }
    }
    return { cat, items, upcomingItems, maxOvr, inAuction: true };
  }

  const activeCatId = appState.playMode === 'join' ? (appState.lobby.joinCategoryId || appState.lobby.categoryId) : appState.lobby.categoryId;
  const cat = getCategoryConfig(activeCatId);
  const maxOvr = Math.max(...cat.pool.map((p) => p.ovr || 90), 85);
  const items = cat.pool.map((p) => ({
    mon: p,
    status: 'avail',
    label: `Base ${formatMoney(p.basePrice)}`,
    basePrice: p.basePrice,
    powerRate: computeCharacterPowerRate(p, maxOvr),
  }));
  return { cat, items, upcomingItems: [], maxOvr, inAuction: false };
}

function renderPoolModalBody() {
  const { cat, items, upcomingItems, inAuction } = buildPoolCatalog();
  const showUpcoming = isYashAdmin();
  if (!showUpcoming && appState.poolFilter === 'upcoming') {
    appState.poolFilter = 'all';
  }
  if (appState.poolFilter === 'rates') {
    appState.poolFilter = 'all';
  }
  const q = appState.poolSearch.trim().toLowerCase();
  const isUpcomingMode = showUpcoming && appState.poolFilter === 'upcoming' && inAuction;

  const sourceList = isUpcomingMode ? upcomingItems : items;
  let filtered = sourceList.filter((entry) => {
    if (!isUpcomingMode && appState.poolFilter !== 'all' && entry.status !== appState.poolFilter) return false;
    if (q) {
      const hay = `${entry.mon.name} ${entry.mon.role} ${entry.mon.types.join(' ')} ${entry.mon.region}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  el.poolModalTitle.textContent = isUpcomingMode
    ? `${cat.icon} Upcoming Auction Queue (${filtered.length} Waiting)`
    : `${cat.icon} ${cat.name} — All Characters (${filtered.length})`;

  el.poolModalBody.innerHTML = `
    <div class="pool-toolbar">
      <input id="inp-pool-search" class="input-text" placeholder="Search name, role, trait, region..." value="${escapeHtml(appState.poolSearch)}" />
      <div class="pool-filters">
        <button class="pool-filter-btn ${appState.poolFilter === 'all' ? 'active' : ''}" data-pfilter="all" type="button">All (${items.length})</button>
        ${showUpcoming && inAuction ? `<button class="pool-filter-btn ${appState.poolFilter === 'upcoming' ? 'active' : ''}" data-pfilter="upcoming" type="button">⏳ Upcoming (${upcomingItems.length})</button>` : ''}
        <button class="pool-filter-btn ${appState.poolFilter === 'avail' ? 'active' : ''}" data-pfilter="avail" type="button">Available</button>
        ${inAuction ? `<button class="pool-filter-btn ${appState.poolFilter === 'sold' ? 'active' : ''}" data-pfilter="sold" type="button">Sold</button>` : ''}
        ${inAuction ? `<button class="pool-filter-btn ${appState.poolFilter === 'unsold' ? 'active' : ''}" data-pfilter="unsold" type="button">Unsold</button>` : ''}
      </div>
    </div>
    <div class="pool-grid">
      ${
        filtered.length > 0
          ? filtered
              .map(
                (entry) => `
        <button type="button" class="pool-card" data-pool-dex="${entry.mon.dex}">
          <img
            class="pool-thumb"
            ${buildImgAttrs(entry.mon, cat.id)}
            alt="${escapeHtml(entry.mon.name)}"
          />
          <div style="min-width:0;width:100%;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
              <span style="font-weight:700;font-size:0.84rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(entry.mon.name)} ${entry.mon.isLegendary ? '★' : ''}</span>
            </div>
            <div style="font-size:0.71rem;color:var(--text-muted);">${escapeHtml(entry.mon.role)} · ${formatMoney(entry.mon.basePrice)}</div>
            <span class="status-tag ${entry.status}">${escapeHtml(entry.label)}</span>
          </div>
        </button>
      `
              )
              .join('')
          : `<div style="grid-column:1/-1;text-align:center;padding:24px;color:var(--text-muted);font-size:0.85rem;">No characters match this filter yet.</div>`
      }
    </div>
  `;

  const inp = document.getElementById('inp-pool-search');
  inp?.addEventListener('input', (e) => {
    const pos = e.target.selectionStart;
    appState.poolSearch = e.target.value;
    renderPoolModalBody();
    const reInp = document.getElementById('inp-pool-search');
    if (reInp) {
      reInp.focus();
      reInp.setSelectionRange(pos, pos);
    }
  });

  el.poolModalBody.querySelectorAll('[data-pfilter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.poolFilter = btn.dataset.pfilter;
      renderPoolModalBody();
    });
  });

  el.poolModalBody.querySelectorAll('[data-pool-dex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = sourceList.find((it) => it.mon.dex === Number(btn.dataset.poolDex));
      if (target) openDetailsModal(target.mon, cat.id, { statusLabel: target.label });
    });
  });
}

function openPoolModal(initialFilter = 'all') {
  appState.poolFilter = typeof initialFilter === 'string' ? initialFilter : 'all';
  appState.poolSearch = '';
  renderPoolModalBody();
  el.poolModal.classList.remove('hidden');
}

// ================= GLOBAL EVENTS & KEYBOARD =================
function stopSoloQuizLoop() {
  if (appState.soloQuizInterval) {
    clearInterval(appState.soloQuizInterval);
    appState.soloQuizInterval = null;
  }
}

function startSoloQuizLoop() {
  stopSoloQuizLoop();
  appState.soloQuizLastTick = Date.now();
  appState.soloQuizAiCooldown = Date.now() + 1800;
  let lastQuizRenderKey = '';
  appState.soloQuizInterval = setInterval(() => {
    const qz = appState.quiz;
    if (!qz || appState.view !== 'QUIZ' || appState.isMultiplayer) return;
    if (document.hidden) {
      appState.soloQuizLastTick = Date.now();
      return;
    }
    const now = Date.now();
    const dt = Math.min(0.5, (now - appState.soloQuizLastTick) / 1000);
    appState.soloQuizLastTick = now;

    if (qz.status === 'ROUND_OVER') {
      qz.roundPauseLeft = Math.max(0, (qz.roundPauseLeft || 0) - dt);
      if (qz.roundPauseLeft <= 0) {
        advanceQuizQuestion(qz);
        appState.soloQuizAiCooldown = now + 1500;
        renderQuizArena();
        saveSoloSession();
        if (qz.status === 'FINISHED') {
          stopSoloQuizLoop();
          clearSoloSession();
          launchConfetti('#FACC15');
        }
      }
      return;
    }

    if (qz.status === 'ACTIVE') {
      qz.timeLeft = Math.max(0, qz.timeLeft - dt);
      if (now >= appState.soloQuizAiCooldown) {
        appState.soloQuizAiCooldown = now + 900;
        const aiBuzz = pickAiQuizBuzz(qz);
        if (aiBuzz) {
          const res = submitQuizAnswer(qz, aiBuzz.playerId, aiBuzz.optionIdx);
          if (res.ok) {
            renderQuizArena();
            saveSoloSession();
            return;
          }
        }
      }
      if (qz.timeLeft <= 0) {
        qz.status = 'ROUND_OVER';
        qz.roundPauseLeft = 1.8;
        qz.winnerPlayerId = null;
        qz.winnerName = null;
        const cq = qz.currentQuestion;
        qz.log.unshift(`⏱ Q${cq.qNum}: Time Up! Answer: ${cq.options[cq.correctIdx]}`);
        renderQuizArena();
        saveSoloSession();
      } else {
        const sec = Math.max(0, Math.ceil(qz.timeLeft));
        const pct = Math.max(0, Math.round((qz.timeLeft / qz.maxTime) * 50) * 2);
        const k = `${sec}:${pct}`;
        if (lastQuizRenderKey !== k) {
          lastQuizRenderKey = k;
          const timerBar = document.getElementById('quiz-timer-fill');
          const timerTxt = document.getElementById('quiz-timer-sec');
          if (timerBar) timerBar.style.width = `${pct}%`;
          if (timerTxt) timerTxt.textContent = `${sec}s`;
        }
      }
    }
  }, 320);
}

async function handleQuizOptionClick(optionIdx) {
  const qz = appState.quiz;
  if (!qz || qz.status !== 'ACTIVE') return;
  if (appState.isMultiplayer) {
    try {
      await mpClient.sendQuizAnswer(optionIdx);
    } catch (err) {
      showToast(err.message, 'error');
    }
    return;
  }
  const myPlayer = qz.players.find((p) => p.isHuman) || qz.players[0];
  const res = submitQuizAnswer(qz, myPlayer.id, optionIdx);
  if (!res.ok) return showToast(res.reason, 'error');
  if (res.correct) soundEngine.playSold();
  renderQuizArena();
}

function renderQuizArena() {
  const qz = appState.quiz;
  if (!qz || !el.viewQuiz) return;
  renderTopbarStatus();
  const myId = appState.isMultiplayer ? mpClient.playerId : (qz.players.find((p) => p.isHuman)?.id || qz.players[0]?.id);
  const sorted = [...qz.players].sort((a, b) => b.score - a.score || b.fastestWins - a.fastestWins);
  const topScore = sorted[0]?.score || 0;

  if (qz.status === 'FINISHED') {
    const champ = sorted[0];
    el.viewQuiz.innerHTML = `
      <div class="quiz-card" style="text-align:center;">
        <div class="lobby-kicker">🧠 Marvel Quiz Final Result</div>
        <h1 style="font-size:1.9rem;font-weight:900;margin:8px 0;">🏆 Winner: ${escapeHtml(champ?.name || 'Champion')}</h1>
        <p style="font-size:1rem;font-weight:700;color:#15803D;margin-bottom:14px;">Score: ${champ?.score || 0} / ${qz.totalQuestions} Marks</p>
        <div class="quiz-scoreboard" style="justify-content:center;margin-bottom:16px;">
          ${sorted.map((p, i) => `
            <div class="quiz-score-pill ${i === 0 ? 'is-leader' : ''}">
              <strong>#${i + 1} ${escapeHtml(p.name)}</strong>
              <span style="font-family:var(--font-mono);color:var(--blue);">${p.score} pts</span>
            </div>
          `).join('')}
        </div>
        <button id="btn-quiz-play-again" class="btn-primary" type="button">🔄 Play Again</button>
      </div>
    `;
    document.getElementById('btn-quiz-play-again')?.addEventListener('click', exitToLobby);
    return;
  }

  const q = qz.currentQuestion;
  const iGuessedWrong = qz.answeredWrongIds.includes(myId);
  const timerPct = Math.max(0, Math.round((qz.timeLeft / Math.max(1, qz.maxTime)) * 100));

  el.viewQuiz.innerHTML = `
    <div class="quiz-card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <span class="badge-muted" style="background:#EFF6FF;color:#1D4ED8;">🧠 Marvel Quiz · Question ${q.qNum} / ${qz.totalQuestions}</span>
        <strong id="quiz-timer-sec" style="font-family:var(--font-mono);font-size:0.95rem;color:${qz.timeLeft <= 4 ? 'var(--red)' : 'var(--text-main)'};">${Math.max(0, Math.ceil(qz.timeLeft))}s</strong>
      </div>
      <div class="odds-bar-track" style="height:6px;margin-bottom:12px;">
        <div id="quiz-timer-fill" class="odds-bar-fill" style="width:${timerPct}%;background:#2563EB;"></div>
      </div>

      <div class="quiz-scoreboard" style="margin-bottom:14px;">
        ${sorted.map((p) => `
          <div class="quiz-score-pill ${p.score > 0 && p.score === topScore ? 'is-leader' : ''}" style="border-color:${p.color}55;">
            <span>${escapeHtml(p.name)}${p.id === myId ? ' (You)' : ''}</span>
            <strong style="font-family:var(--font-mono);color:${p.color};">${p.score}</strong>
          </div>
        `).join('')}
      </div>

      <h2 style="font-size:1.18rem;font-weight:800;line-height:1.4;color:var(--text-main);">${escapeHtml(q.prompt)}</h2>

      ${
        qz.status === 'ROUND_OVER'
          ? `<div style="margin-top:10px;padding:9px 12px;border-radius:12px;background:${qz.winnerName ? 'rgba(34,197,94,0.22)' : 'rgba(251,191,36,0.22)'};border:1px solid rgba(255,255,255,0.28);color:#FFFFFF;font-weight:700;font-size:0.86rem;">
              ${qz.winnerName ? `⚡ ${escapeHtml(qz.winnerName)} clicked first &amp; scored +1 Mark!` : `⏱ Time Up! Answer: ${escapeHtml(q.options[q.correctIdx])}`}
            </div>`
          : iGuessedWrong
            ? `<div style="margin-top:10px;padding:8px 12px;border-radius:8px;background:#FEF2F2;color:#DC2626;font-weight:700;font-size:0.82rem;">❌ Wrong answer! Locked out for this question while others race.</div>`
            : `<div style="margin-top:6px;font-size:0.76rem;color:var(--text-muted);">First player to click the right option wins +1 Mark!</div>`
      }

      <div class="quiz-options-grid">
        ${q.options
          .map((opt, idx) => {
            const letter = ['A', 'B', 'C', 'D'][idx];
            const showRight = qz.status === 'ROUND_OVER' && idx === q.correctIdx;
            return `
          <button
            type="button"
            class="quiz-opt-btn ${showRight ? 'is-correct' : iGuessedWrong && qz.status === 'ACTIVE' ? 'is-wrong' : ''}"
            data-quiz-opt="${idx}"
            ${qz.status !== 'ACTIVE' || iGuessedWrong ? 'disabled' : ''}
          >
            <span class="quiz-opt-key">${letter}</span>
            <span>${escapeHtml(opt)}</span>
          </button>`;
          })
          .join('')}
      </div>
    </div>

    <div class="quiz-card" style="padding:14px 16px;">
      <div style="font-size:0.74rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:6px;">Live Quiz Feed</div>
      <div style="display:flex;flex-direction:column;gap:4px;font-size:0.8rem;color:var(--text-secondary);">
        ${(qz.log || []).slice(0, 5).map((line) => `<div>${escapeHtml(line)}</div>`).join('')}
      </div>
    </div>
  `;

  el.viewQuiz.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
    btn.addEventListener('click', () => handleQuizOptionClick(Number(btn.dataset.quizOpt)));
  });
}

async function handleSellCharacter(dex) {
  const st = appState.auction;
  if (!st || st.phase !== 'AUCTION') return;
  if (appState.isMultiplayer) {
    try {
      const res = await mpClient.sellPlayer(dex);
      showToast(`Sold back for +${formatMoney(res.refund)}!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
    return;
  }
  const myTeam = st.teams.find((t) => t.id === appState.myTeamId);
  if (!myTeam) return;
  const idx = myTeam.squad.findIndex((m) => m.dex === Number(dex));
  if (idx < 0) return;
  const [soldMon] = myTeam.squad.splice(idx, 1);
  if (soldMon.isLegendary) myTeam.legendaryCount = Math.max(0, (myTeam.legendaryCount || 1) - 1);
  const refund = roundCr(Math.max(0.1, (soldMon.pricePaid || soldMon.basePrice || 0.5) * 0.5));
  myTeam.purse = roundCr(myTeam.purse + refund);
  const soldEntry = {
    lotId: `resale-${Date.now()}-${soldMon.dex}`,
    potId: soldMon.pot || 'resale',
    potName: 'Released Resale Pool',
    pokemon: { ...soldMon, pricePaid: undefined, retained: false },
    basePrice: Math.max(MIN_BASE_PRICE, soldMon.basePrice || MIN_BASE_PRICE),
  };
  if (!st.acceleratedStarted) {
    if (!st.unsoldPool.some((u) => u.pokemon?.dex === soldMon.dex)) {
      st.unsoldPool.push(soldEntry);
    }
  } else if (!st.queue.some((q) => q.pokemon?.dex === soldMon.dex)) {
    st.queue.push({ ...soldEntry, isAccelerated: true });
  }
  pushLocalFeed('system', `💸 ${myTeam.ownerName || myTeam.name} sold ${soldMon.name} back to pool (+${formatMoney(refund)} refund)!`);
  showToast(`Sold ${soldMon.name} for +${formatMoney(refund)}`, 'success');
  renderAuctionFull();
  saveSoloSession();
}

function exitToLobby() {
  stopSoloLoop();
  stopSoloQuizLoop();
  stopMpTimerLoop();
  clearPersonalWinRate();
  mpClient.disconnect();
  clearMpSession();
  clearSoloSession();
  appState.isMultiplayer = false;
  appState.room = null;
  appState.auction = null;
  appState.quiz = null;
  switchView('LOBBY');
  renderLobby();
}

el.btnExit.addEventListener('click', exitToLobby);

el.btnFinishEarly.addEventListener('click', async () => {
  const st = appState.auction;
  if (!st) return;
  if (!allTeamsMeetMinimum(st.teams, st.rules)) {
    const proceed = confirm('Some franchises have not reached the minimum squad size yet. Simulate Championship anyway?');
    if (!proceed) return;
  }
  if (appState.isMultiplayer) {
    try {
      await mpClient.finishEarly();
    } catch (err) {
      showToast(err.message, 'error');
    }
  } else {
    finishAuctionToFinale();
  }
});

el.btnSound.addEventListener('click', () => {
  const muted = soundEngine.toggleMute();
  el.soundIcon.textContent = muted ? '🔇' : '🔊';
  el.soundLabel.textContent = muted ? 'Muted' : 'Sound';
});

el.btnPool?.addEventListener('click', () => openPoolModal('all'));
el.btnClosePool?.addEventListener('click', () => el.poolModal?.classList.add('hidden'));
el.poolModal?.addEventListener('click', (e) => {
  if (e.target === el.poolModal) el.poolModal.classList.add('hidden');
});

el.btnCloseDetails?.addEventListener('click', () => el.detailsModal?.classList.add('hidden'));
el.detailsModal?.addEventListener('click', (e) => {
  if (e.target === el.detailsModal) el.detailsModal.classList.add('hidden');
});

el.btnRules?.addEventListener('click', () => el.rulesModal?.classList.remove('hidden'));
el.btnCloseRules?.addEventListener('click', () => el.rulesModal?.classList.add('hidden'));
el.rulesModal?.addEventListener('click', (e) => {
  if (e.target === el.rulesModal) el.rulesModal.classList.add('hidden');
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    appState.activeRightTab = btn.dataset.tab;
    renderRightPanel();
  });
});

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if (e.key === 'm' || e.key === 'M') {
    el.btnSound.click();
    return;
  }
  if (e.shiftKey && (e.key === 'a' || e.key === 'A') && appState.view === 'AUCTION' && isYashAdmin()) {
    e.preventDefault();
    appState.adminDrawerOpen = !appState.adminDrawerOpen;
    renderYashAnalyticsDrawer();
    return;
  }
  if (appState.view !== 'AUCTION') return;
  const lot = appState.auction?.currentLot;
  if (!lot || lot.status !== 'ACTIVE') return;

  if (e.code === 'Space') {
    e.preventDefault();
    const nextBid = getRequiredNextBid(lot);
    handleHumanBid(nextBid);
  } else if (e.key === 'p' || e.key === 'P') {
    e.preventDefault();
    handleHumanPass();
  }
});

// Boot (supports ?room=CODE invite links and session reconnect)
async function boot() {
  window.addEventListener('pagehide', () => {
    saveSoloSession();
    saveMpSession();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveSoloSession();
      saveMpSession();
    }
  });

  const params = new URLSearchParams(window.location.search);
  const urlRoom = params.get('room');
  if (urlRoom) {
    appState.playMode = 'join';
    appState.lobby.playerName = '';
    appState.lobby.joinCode = urlRoom.toUpperCase();
    switchView('LOBBY');
    renderLobby();
    await refreshOpenRooms();
    await inspectAndSelectRoom(urlRoom, { askNameIfMissing: true });
    return;
  }

  try {
    const savedRaw = localStorage.getItem('pokeauction_mp') || sessionStorage.getItem('pokeauction_mp');
    if (savedRaw) {
      const saved = JSON.parse(savedRaw);
      if (saved?.code && saved?.playerId) {
        const room = await mpClient.fetchRoom(saved.code);
        if (room.players.some((p) => p.id === saved.playerId)) {
          mpClient.code = saved.code;
          mpClient.playerId = saved.playerId;
          appState.isMultiplayer = true;
          appState.myTeamId = saved.teamId;
          if (saved.playerName) appState.lobby.playerName = saved.playerName;
          appState.room = room;
          saveMpSession();
          bindMultiplayerHandlers();
          mpClient.connectStream();
          if (room.status === 'WAITING' || room.status === 'LOBBY') {
            switchView('WAITING');
            renderWaitingRoom();
            return;
          }
          if (room.status === 'QUIZ' && room.quiz) {
            appState.quiz = room.quiz;
            switchView('QUIZ');
            renderQuizArena();
            return;
          }
          if (room.status === 'BATTLE' && room.auction?.battle) {
            appState.auction = room.auction;
            switchView('BATTLE');
            renderBattleArena();
            return;
          }
          if (room.status === 'FINISHED' && room.quiz) {
            appState.quiz = room.quiz;
            switchView('QUIZ');
            renderQuizArena();
            return;
          }
          if (room.status === 'FINISHED' && room.auction) {
            appState.auction = room.auction;
            switchView('FINALE');
            renderFinale();
            return;
          }
          if (room.status === 'AUCTION' && room.auction) {
            appState.auction = room.auction;
            const curLot = room.auction.currentLot;
            if (curLot) {
              appState.mpTimerAnchor = {
                lotId: curLot.lotId,
                status: curLot.status,
                timeLeft: curLot.timeLeft,
                atPerf: performance.now(),
              };
            }
            switchView('AUCTION');
            startMpTimerLoop();
            renderAuctionFull();
            return;
          }
        } else {
          clearMpSession();
        }
      }
    }
  } catch (err) {
    if (err && /not found/i.test(String(err.message || ''))) {
      clearMpSession();
    }
  }

  try {
    const soloRaw = localStorage.getItem('pokeauction_solo');
    if (soloRaw) {
      const solo = JSON.parse(soloRaw);
      if (solo?.savedAt && Date.now() - solo.savedAt < 86400000) {
        appState.isMultiplayer = false;
        if (solo.playerName) appState.lobby.playerName = solo.playerName;
        if (solo.categoryId) appState.lobby.categoryId = solo.categoryId;
        if (solo.myTeamId) appState.myTeamId = solo.myTeamId;
        if (solo.view === 'AUCTION' && solo.auction) {
          appState.auction = solo.auction;
          resetRenderTracking();
          switchView('AUCTION');
          startSoloLoop();
          renderAuctionFull();
          return;
        }
        if (solo.view === 'BATTLE' && solo.auction?.battle) {
          appState.auction = solo.auction;
          switchView('BATTLE');
          renderBattleArena();
          return;
        }
        if (solo.view === 'QUIZ' && solo.quiz) {
          appState.quiz = solo.quiz;
          switchView('QUIZ');
          startSoloQuizLoop();
          renderQuizArena();
          return;
        }
      }
    }
  } catch {}

  switchView('LOBBY');
  renderLobby();
}

// Discreet mobile + desktop trigger (2 or 3 quick taps or 550ms hold on top-left logo) — silent for non-Yash users
(() => {
  const brandEl = document.querySelector('.brand');
  if (!brandEl) return;
  let tapCount = 0;
  let settleTimer = null;
  let holdTimer = null;

  const toggleAnalytics = () => {
    if (appState.view !== 'AUCTION' || !isYashAdmin()) return;
    appState.adminDrawerOpen = !appState.adminDrawerOpen;
    renderYashAnalyticsDrawer();
  };

  brandEl.addEventListener('click', () => {
    if (appState.view !== 'AUCTION' || !isYashAdmin()) return;
    toggleAnalytics();
  });

  document.addEventListener('click', (e) => {
    if (appState.reactMenuOpen && !e.target.closest?.('.react-anchor')) {
      appState.reactMenuOpen = false;
      document.getElementById('react-popover')?.classList.add('hidden');
    }
  });
})();

boot();
