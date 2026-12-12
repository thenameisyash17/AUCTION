import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import {
  MIN_BASE_PRICE,
  allTeamsFull,
  canTeamBidOnLot,
  createInitialAuctionState,
  findEligibleRtmTeam,
  formatMoney,
  roundCr,
} from './public/js/engine/auction.js';
import { getAiQuip, pickAiBidder, shouldAiUseRtm } from './public/js/engine/ai.js';
import { getCategoryConfig, isDuelCategory, pickRandomPowerfulEmblem } from './public/js/data/categories.js';
import { createBattleState, executeBattleTurn, pickAiBattleMove, selectLeadPokemon } from './public/js/engine/duel.js';

function resolvePlayerFranchise(categoryId, franchiseId, rawName, rawEmblemDex, excludeDexSet = null) {
  const cat = getCategoryConfig(categoryId);
  const base = cat.franchises.find((f) => f.id === franchiseId) || cat.franchises[0];
  const franchiseName = String(rawName || '').trim().slice(0, 28) || base.name;
  const parsedDex = Number(rawEmblemDex);
  const validDex = Number.isFinite(parsedDex) && cat.pool.some((p) => p.dex === parsedDex)
    ? parsedDex
    : pickRandomPowerfulEmblem(categoryId, excludeDexSet);
  return { franchiseName, emblemDex: validDex };
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 4000);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const ROOMS_FILE = path.join(os.tmpdir(), 'pokeauction-rooms.json');
const IMG_CACHE_DIR = path.join(os.tmpdir(), 'pokeauction-img-cache');
const IMG_MEM_CACHE = new Map();
const MAX_IMG_MEM_ITEMS = 220;
const rooms = new Map();

function setImgMemCache(key, value) {
  if (IMG_MEM_CACHE.size >= MAX_IMG_MEM_ITEMS) {
    const oldestKey = IMG_MEM_CACHE.keys().next().value;
    if (oldestKey) IMG_MEM_CACHE.delete(oldestKey);
  }
  IMG_MEM_CACHE.set(key, value);
}

try {
  fs.mkdirSync(IMG_CACHE_DIR, { recursive: true });
} catch {}

const ALLOWED_IMG_HOSTS = new Set([
  'static.wikia.nocookie.net',
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
  'raw.githubusercontent.com',
]);

async function handleImageProxy(reqUrl, res) {
  const target = reqUrl.searchParams.get('url');
  if (!target) {
    res.writeHead(400);
    return res.end('Missing url');
  }
  let parsed;
  try {
    parsed = new URL(target);
  } catch {
    res.writeHead(400);
    return res.end('Invalid url');
  }
  if (!ALLOWED_IMG_HOSTS.has(parsed.hostname)) {
    res.writeHead(403);
    return res.end('Host not allowed');
  }

  const key = crypto.createHash('sha1').update(target).digest('hex');
  if (IMG_MEM_CACHE.has(key)) {
    const cached = IMG_MEM_CACHE.get(key);
    res.writeHead(200, { 'Content-Type': cached.ct, 'Cache-Control': 'public, max-age=86400' });
    return res.end(cached.buf);
  }

  const diskPath = path.join(IMG_CACHE_DIR, key);
  const metaPath = `${diskPath}.ct`;
  if (fs.existsSync(diskPath) && fs.existsSync(metaPath)) {
    const ct = fs.readFileSync(metaPath, 'utf8');
    const buf = fs.readFileSync(diskPath);
    setImgMemCache(key, { ct, buf });
    res.writeHead(200, { 'Content-Type': ct, 'Cache-Control': 'public, max-age=86400' });
    return res.end(buf);
  }

  try {
    const upstream = await fetch(target, {
      headers: {
        'User-Agent': 'PokeAuctionGameBot/1.0 (https://github.com/thenameisyash17/AUCTION; auction-game-proxy)',
        Accept: 'image/*,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!upstream.ok) {
      res.writeHead(upstream.status);
      return res.end('Upstream error');
    }
    const ct = upstream.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await upstream.arrayBuffer());
    setImgMemCache(key, { ct, buf });
    try {
      fs.writeFileSync(diskPath, buf);
      fs.writeFileSync(metaPath, ct);
    } catch {}
    res.writeHead(200, { 'Content-Type': ct, 'Cache-Control': 'public, max-age=86400' });
    return res.end(buf);
  } catch {
    res.writeHead(502);
    return res.end('Image fetch failed');
  }
}

function saveRooms() {
  try {
    const list = [];
    for (const r of rooms.values()) {
      list.push({
        code: r.code,
        status: r.status,
        hostId: r.hostId,
        config: r.config,
        players: r.players,
        auction: r.auction,
        createdAt: r.createdAt || Date.now(),
      });
    }
    fs.writeFileSync(ROOMS_FILE, JSON.stringify(list));
  } catch {
    // Ignore persistence write errors
  }
}

function loadRooms() {
  try {
    if (!fs.existsSync(ROOMS_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(ROOMS_FILE, 'utf8'));
    const cutoff = Date.now() - 6 * 60 * 60 * 1000;
    for (const item of raw || []) {
      if ((item.createdAt || 0) < cutoff) continue;
      if (rooms.has(item.code)) continue;
      rooms.set(item.code, {
        ...item,
        clients: new Set(),
        lastTickAt: Date.now(),
        lastBroadcastAt: 0,
        aiCooldownUntil: 0,
      });
    }
  } catch {
    // Ignore corrupted cache
  }
}

loadRooms();

// SSE heartbeat (15s) keeps Render/proxy connections alive + cleans up stale idle rooms
setInterval(() => {
  const staleCutoff = Date.now() - 6 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    for (const res of room.clients) {
      try {
        res.write(': ping\n\n');
      } catch {
        room.clients.delete(res);
      }
    }
    if ((room.createdAt || 0) < staleCutoff && room.clients.size === 0) {
      rooms.delete(code);
    }
  }
}, 15000);

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function nowTimeStr() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function pushFeed(auctionState, type, text) {
  auctionState.feed.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    text,
    ts: nowTimeStr(),
  });
  if (auctionState.feed.length > 60) {
    auctionState.feed.length = 60;
  }
}

function serializeRoom(room) {
  return {
    code: room.code,
    status: room.status, // LOBBY | AUCTION | FINISHED | BATTLE
    hostId: room.hostId,
    config: room.config,
    players: room.players,
    auction: room.auction,
    serverNow: Date.now(),
    lastReaction: room.lastReaction && Date.now() - room.lastReaction.ts < 5000 ? room.lastReaction : null,
  };
}

function broadcastRoom(room) {
  const payload = `data: ${JSON.stringify(serializeRoom(room))}\n\n`;
  for (const res of room.clients) {
    try {
      res.write(payload);
    } catch {
      room.clients.delete(res);
    }
  }
}

function advanceToNextLot(room) {
  const st = room.auction;
  if (!st) return;

  if (allTeamsFull(st.teams, st.rules)) {
    if (isDuelCategory(st.rules.categoryId)) {
      st.phase = 'BATTLE';
      st.currentLot = null;
      st.battle = createBattleState(st.teams, st.rules.categoryId);
      room.status = 'BATTLE';
      pushFeed(st, 'system', '3v3 Draft Complete! Entering 1v1 Turn Battle Arena!');
      saveRooms();
      broadcastRoom(room);
      return;
    }
    st.phase = 'FINISHED';
    st.currentLot = null;
    room.status = 'FINISHED';
    pushFeed(st, 'system', 'All franchise squads are full! Entering Championship Finale.');
    broadcastRoom(room);
    return;
  }

  let nextItem = st.queue.shift() || null;

  if (!nextItem && !st.acceleratedStarted && st.unsoldPool.length > 0) {
    st.acceleratedStarted = true;
    st.queue = st.unsoldPool.map((item) => ({
      ...item,
      basePrice: Math.max(MIN_BASE_PRICE, roundCr(item.basePrice * 0.75)),
      isAccelerated: true,
    }));
    st.unsoldPool = [];
    pushFeed(st, 'system', `Accelerated Unsold Round begins! ${st.queue.length} Pokémon return at 75% base price.`);
    nextItem = st.queue.shift() || null;
  }

  if (!nextItem) {
    if (isDuelCategory(st.rules.categoryId) && st.teams.every((t) => t.squad.length > 0)) {
      st.phase = 'BATTLE';
      st.currentLot = null;
      st.battle = createBattleState(st.teams, st.rules.categoryId);
      room.status = 'BATTLE';
      saveRooms();
      broadcastRoom(room);
      return;
    }
    st.phase = 'FINISHED';
    st.currentLot = null;
    room.status = 'FINISHED';
    pushFeed(st, 'system', 'Auction pool complete! Proceeding to Championship Simulation.');
    broadcastRoom(room);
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
  room.lotDeadlineMs = Date.now() + st.rules.timerInitial * 1000;
  room.aiCooldownUntil = Date.now() + 950;
  broadcastRoom(room);
}

function finalizeSale(room, winner) {
  const st = room.auction;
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
  pushFeed(st, 'sold', `SOLD! ${lot.pokemon.name} joins ${winner.name} for ${formatMoney(lot.currentBid)}.`);
  if (!winner.isHuman && Math.random() < 0.6) {
    pushFeed(st, 'chat', getAiQuip('sold', winner, lot));
  }

  st.lotsCompleted += 1;
  saveRooms();
  broadcastRoom(room);

  setTimeout(() => {
    if (rooms.has(room.code) && room.status === 'AUCTION') {
      advanceToNextLot(room);
    }
  }, 450);
}

function resolveCurrentLot(room) {
  const st = room.auction;
  const lot = st?.currentLot;
  if (!lot) return;

  if (lot.status === 'RTM_OFFER') {
    const originalWinner = st.teams.find((t) => t.id === lot.highestBidderId);
    finalizeSale(room, originalWinner);
    return;
  }

  if (lot.status !== 'ACTIVE') return;

  if (lot.highestBidderId) {
    const winner = st.teams.find((t) => t.id === lot.highestBidderId);
    const rtmTeam = findEligibleRtmTeam(st, lot, winner.id);

    if (rtmTeam) {
      if (rtmTeam.isHuman) {
        lot.status = 'RTM_OFFER';
        lot.rtmTeamId = rtmTeam.id;
        lot.timeLeft = 6;
        lot.maxTime = 6;
        pushFeed(st, 'system', `RTM ALERT! ${rtmTeam.name} can match ${formatMoney(lot.currentBid)} for ${lot.pokemon.name}!`);
        broadcastRoom(room);
        return;
      }
      if (shouldAiUseRtm(rtmTeam, lot, st)) {
        rtmTeam.rtmCards -= 1;
        pushFeed(st, 'bid', `⚡ RTM USED! ${rtmTeam.name} matches ${formatMoney(lot.currentBid)} to reclaim ${lot.pokemon.name}!`);
        finalizeSale(room, rtmTeam);
        return;
      }
    }

    finalizeSale(room, winner);
  } else {
    lot.status = 'UNSOLD';
    if (!lot.isAccelerated) {
      st.unsoldPool.push({
        lotId: lot.lotId,
        potId: lot.potId,
        potName: 'Accelerated Round',
        pokemon: lot.pokemon,
        basePrice: lot.basePrice,
      });
    }
    pushFeed(st, 'unsold', `UNSOLD: ${lot.pokemon.name} goes unbid at ${formatMoney(lot.basePrice)}.`);
    st.lotsCompleted += 1;
    broadcastRoom(room);

    setTimeout(() => {
      if (rooms.has(room.code) && room.status === 'AUCTION') {
        advanceToNextLot(room);
      }
    }, 450);
  }
}

function placeRoomBid(room, teamId, amount) {
  const st = room.auction;
  const lot = st?.currentLot;
  if (!lot || lot.status !== 'ACTIVE') return { ok: false, reason: 'No active lot' };

  const team = st.teams.find((t) => t.id === teamId);
  const check = canTeamBidOnLot(team, lot, st.rules, amount);
  if (!check.ok) return check;

  lot.currentBid = amount;
  lot.highestBidderId = team.id;
  lot.bidHistory.unshift({
    teamId: team.id,
    teamShort: team.short,
    teamColor: team.color,
    amount,
    ts: nowTimeStr(),
  });
  lot.timeLeft = Math.max(lot.timeLeft, st.rules.timerReset);
  lot.maxTime = Math.max(lot.maxTime, st.rules.timerReset);
  room.lotDeadlineMs = Date.now() + lot.timeLeft * 1000;

  pushFeed(st, 'bid', `${team.name} bid ${formatMoney(amount)} for ${lot.pokemon.name}`);
  if (!team.isHuman && lot.bidHistory.length >= 4 && Math.random() < 0.25) {
    pushFeed(st, 'chat', getAiQuip('war', team, lot));
  }

  room.aiCooldownUntil = Date.now() + 750 + Math.floor(Math.random() * 650);
  broadcastRoom(room);
  return { ok: true };
}

// Global 250ms tick loop for active multiplayer rooms
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    if (room.status !== 'AUCTION' || !room.auction?.currentLot) continue;
    const lot = room.auction.currentLot;
    if (lot.status !== 'ACTIVE' && lot.status !== 'RTM_OFFER') continue;

    // AI bidding evaluation (only during ACTIVE)
    if (lot.status === 'ACTIVE' && now >= (room.aiCooldownUntil || 0)) {
      const aiMove = pickAiBidder(room.auction);
      if (aiMove) {
        placeRoomBid(room, aiMove.teamId, aiMove.amount);
        continue;
      } else {
        room.aiCooldownUntil = now + 900;
      }
    }

    // Authoritative wall-clock countdown keeps all mobile devices synchronized
    if (!room.lotDeadlineMs || room.lotDeadlineLotId !== lot.lotId || room.lotDeadlineStatus !== lot.status) {
      room.lotDeadlineLotId = lot.lotId;
      room.lotDeadlineStatus = lot.status;
      room.lotDeadlineMs = now + lot.timeLeft * 1000;
    }
    lot.timeLeft = Math.max(0, Number(((room.lotDeadlineMs - now) / 1000).toFixed(2)));
    room.lastTickAt = now;

    if (lot.timeLeft <= 0) {
      resolveCurrentLot(room);
    } else {
      // Broadcast timer ticks smoothly every ~350ms
      if (now - (room.lastBroadcastAt || 0) >= 350) {
        room.lastBroadcastAt = now;
        broadcastRoom(room);
      }
    }
  }
}, 250);

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const host = req.headers.host || 'localhost';
  const url = new URL(req.url || '/', `http://${host}`);
  const pathname = url.pathname;

  if (req.method === 'GET' && (pathname === '/healthz' || pathname === '/api/health')) {
    return sendJson(res, 200, { ok: true, rooms: rooms.size, uptime: Math.round(process.uptime()) });
  }

  // API Routes
  if (pathname.startsWith('/api/')) {
    try {
      if (req.method === 'GET' && pathname === '/api/img') {
        return await handleImageProxy(url, res);
      }

      if (req.method === 'GET' && pathname === '/api/rooms') {
        loadRooms();
        const openRooms = [];
        for (const r of rooms.values()) {
          if (r.status === 'LOBBY') {
            openRooms.push({
              code: r.code,
              categoryId: r.config.categoryId || 'pokemon',
              formatId: r.config.formatId,
              modeId: r.config.modeId,
              includeAi: r.config.includeAi !== false,
              playerCount: r.players.length,
              maxPlayers: r.config.franchiseCount > 0 ? r.config.franchiseCount : null,
              hostName: r.players.find((p) => p.isHost)?.name || 'Host',
              takenFranchiseIds: r.players.map((p) => p.teamId || p.franchiseId),
            });
          }
        }
        return sendJson(res, 200, { rooms: openRooms });
      }

      if (req.method === 'POST' && pathname === '/api/rooms') {
        const body = await readJsonBody(req);
        const code = generateRoomCode();
        const playerId = crypto.randomUUID();
        const hostName = String(body.hostName || 'Host').trim().slice(0, 20) || 'Host';
        const franchiseId = String(body.franchiseId || 'kanto');
        const rawCount = body.franchiseCount === 0 || body.franchiseCount === '0' ? 0 : Number(body.franchiseCount ?? 0);
        const categoryId = String(body.categoryId || 'pokemon');
        const config = {
          categoryId,
          formatId: body.formatId || 'quick',
          modeId: body.modeId || 'mega',
          franchiseCount: isDuelCategory(categoryId) ? 2 : (rawCount <= 0 ? 0 : Math.max(2, Math.floor(rawCount))),
          includeAi: body.includeAi !== false,
        };
        const { franchiseName, emblemDex } = resolvePlayerFranchise(
          config.categoryId,
          franchiseId,
          body.franchiseName,
          body.emblemDex
        );
        const teamId = franchiseId;
        const room = {
          code,
          status: 'LOBBY',
          hostId: playerId,
          config,
          players: [{ id: playerId, name: hostName, franchiseId, teamId, franchiseName, emblemDex, isHost: true }],
          auction: null,
          clients: new Set(),
          lastTickAt: Date.now(),
          lastBroadcastAt: 0,
          aiCooldownUntil: 0,
          createdAt: Date.now(),
        };
        rooms.set(code, room);
        saveRooms();
        return sendJson(res, 201, { code, playerId, teamId, room: serializeRoom(room) });
      }

      const matchRoom = pathname.match(/^\/api\/rooms\/([^/]+)(\/.*)?$/i);
      if (matchRoom) {
        const code = decodeURIComponent(matchRoom[1]).replace(/[^A-Z0-9]/gi, '').toUpperCase();
        const sub = matchRoom[2] || '';
        if (!rooms.has(code)) loadRooms();
        const room = rooms.get(code);
        if (!room) return sendJson(res, 404, { error: 'Room not found' });

        if (req.method === 'GET' && sub === '') {
          return sendJson(res, 200, serializeRoom(room));
        }

        if (req.method === 'GET' && sub === '/stream') {
          req.socket?.setTimeout?.(0);
          res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache, no-transform',
            Connection: 'keep-alive',
            'X-Accel-Buffering': 'no',
          });
          res.flushHeaders?.();
          room.clients.add(res);
          res.write(`data: ${JSON.stringify(serializeRoom(room))}\n\n`);
          req.on('close', () => {
            room.clients.delete(res);
          });
          return;
        }

        const body = await readJsonBody(req);

        if (req.method === 'POST' && sub === '/join') {
          if (room.status !== 'LOBBY') {
            return sendJson(res, 400, { error: 'Auction already started' });
          }
          if (room.config.franchiseCount > 0 && room.players.length >= room.config.franchiseCount) {
            return sendJson(
              res,
              400,
              {
                error:
                  isDuelCategory(room.config.categoryId)
                    ? '1v1 Battle mode allows 2 players only (Room full)'
                    : 'Room is full',
              }
            );
          }
          const playerName = String(body.playerName || 'Player').trim().slice(0, 20) || 'Player';
          if (
            playerName.toLowerCase() === 'yash' &&
            room.players.some((p) => String(p.name || '').trim().toLowerCase() === 'yash')
          ) {
            return sendJson(res, 400, { error: 'Manager name Yash is already in use' });
          }
          const franchiseId = String(body.franchiseId || 'johto');
          const usedTeamIds = new Set(room.players.map((p) => p.teamId || p.franchiseId));
          let teamId = franchiseId;
          let slotSeq = 2;
          while (usedTeamIds.has(teamId)) {
            teamId = `${franchiseId}-${slotSeq++}`;
          }
          const playerId = crypto.randomUUID();
          const usedDex = new Set(room.players.map((p) => p.emblemDex).filter(Boolean));
          let { franchiseName, emblemDex } = resolvePlayerFranchise(
            room.config.categoryId,
            franchiseId,
            body.franchiseName,
            body.emblemDex,
            usedDex
          );
          if (usedTeamIds.has(franchiseId) && !String(body.franchiseName || '').trim()) {
            franchiseName = `${franchiseName} #${slotSeq - 1}`.slice(0, 28);
          }
          room.players.push({ id: playerId, name: playerName, franchiseId, teamId, franchiseName, emblemDex, isHost: false });
          saveRooms();
          broadcastRoom(room);
          return sendJson(res, 200, { code, playerId, teamId, room: serializeRoom(room) });
        }

        if (req.method === 'POST' && sub === '/franchise') {
          if (room.status !== 'LOBBY') {
            return sendJson(res, 400, { error: 'Auction already started' });
          }
          const player = room.players.find((p) => p.id === body.playerId);
          if (!player) return sendJson(res, 403, { error: 'Player not found in room' });
          const usedDex = new Set(room.players.filter((p) => p.id !== player.id).map((p) => p.emblemDex).filter(Boolean));
          const { franchiseName, emblemDex } = resolvePlayerFranchise(
            room.config.categoryId,
            player.franchiseId,
            body.franchiseName !== undefined ? body.franchiseName : player.franchiseName,
            body.emblemDex !== undefined ? body.emblemDex : player.emblemDex,
            usedDex
          );
          player.franchiseName = franchiseName;
          player.emblemDex = emblemDex;
          saveRooms();
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room) });
        }

        if (req.method === 'POST' && sub === '/start') {
          if (body.playerId !== room.hostId) {
            return sendJson(res, 403, { error: 'Only host can start auction' });
          }
          room.auction = createInitialAuctionState({
            ...room.config,
            multiplayerPlayers: room.players,
          });
          room.status = 'AUCTION';
          room.lastTickAt = Date.now();
          room.aiCooldownUntil = Date.now() + 1200;
          saveRooms();
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true });
        }

        if (req.method === 'POST' && sub === '/bid') {
          if (room.status !== 'AUCTION') return sendJson(res, 400, { error: 'Not in auction' });
          const team = room.auction.teams.find((t) => t.playerId === body.playerId);
          if (!team) return sendJson(res, 403, { error: 'Player team not found' });
          const result = placeRoomBid(room, team.id, Number(body.amount));
          if (!result.ok) return sendJson(res, 400, { error: result.reason });
          return sendJson(res, 200, { ok: true });
        }

        if (req.method === 'POST' && sub === '/rtm') {
          if (room.status !== 'AUCTION' || room.auction?.currentLot?.status !== 'RTM_OFFER') {
            return sendJson(res, 400, { error: 'No active RTM offer' });
          }
          const lot = room.auction.currentLot;
          const rtmTeam = room.auction.teams.find((t) => t.playerId === body.playerId);
          if (!rtmTeam || rtmTeam.id !== lot.rtmTeamId) {
            return sendJson(res, 403, { error: 'Not authorized for this RTM' });
          }
          if (body.decision === 'use') {
            rtmTeam.rtmCards = Math.max(0, (rtmTeam.rtmCards || 0) - 1);
            pushFeed(room.auction, 'bid', `⚡ RTM USED! ${rtmTeam.name} matches ${formatMoney(lot.currentBid)} for ${lot.pokemon.name}!`);
            finalizeSale(room, rtmTeam);
          } else {
            const origWinner = room.auction.teams.find((t) => t.id === lot.highestBidderId);
            pushFeed(room.auction, 'system', `${rtmTeam.name} declined RTM on ${lot.pokemon.name}.`);
            finalizeSale(room, origWinner);
          }
          return sendJson(res, 200, { ok: true });
        }

        if (req.method === 'POST' && sub === '/pass') {
          if (room.status !== 'AUCTION' || !room.auction?.currentLot) {
            return sendJson(res, 400, { error: 'No active lot' });
          }
          const team = room.auction.teams.find((t) => t.playerId === body.playerId);
          if (!team) return sendJson(res, 403, { error: 'Player team not found' });
          const lot = room.auction.currentLot;
          if (!lot.passedTeamIds.includes(team.id)) {
            lot.passedTeamIds.push(team.id);
          }
          const humanTeams = room.auction.teams.filter((t) => t.isHuman);
          const allHumansPassed = humanTeams.every(
            (t) => lot.passedTeamIds.includes(t.id) || lot.highestBidderId === t.id
          );
          if (allHumansPassed && !pickAiBidder(room.auction)) {
            lot.timeLeft = Math.min(lot.timeLeft, 1.2);
          }
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true });
        }

        if (req.method === 'POST' && sub === '/chat') {
          if (!room.auction) return sendJson(res, 400, { error: 'Auction not started' });
          const player = room.players.find((p) => p.id === body.playerId);
          const text = String(body.text || '').trim().slice(0, 140);
          if (player && text) {
            pushFeed(room.auction, 'chat', `${player.name}: "${text}"`);
            broadcastRoom(room);
          }
          return sendJson(res, 200, { ok: true });
        }

        if (req.method === 'POST' && sub === '/react') {
          const allowed = new Set(['🔥', '👏', '😂', '😱', '💎']);
          const emoji = String(body.emoji || '').trim();
          const player = room.players.find((p) => p.id === body.playerId);
          if (!player || !allowed.has(emoji)) {
            return sendJson(res, 400, { error: 'Invalid reaction' });
          }
          const team = room.auction?.teams?.find((t) => t.playerId === player.id);
          room.lastReaction = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            emoji,
            playerName: player.name,
            teamColor: team?.color || '#2563EB',
            ts: Date.now(),
          };
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true });
        }

        if (req.method === 'POST' && sub === '/battle-pick') {
          if (room.status !== 'BATTLE' || !room.auction?.battle) {
            return sendJson(res, 400, { error: 'Battle not active' });
          }
          const team = room.auction.teams.find((t) => t.playerId === body.playerId);
          if (!team) return sendJson(res, 403, { error: 'Team not found' });
          const result = selectLeadPokemon(room.auction.battle, team.id, body.slotIndex);
          if (!result.ok) return sendJson(res, 400, { error: result.reason });
          saveRooms();
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true });
        }

        if (req.method === 'POST' && sub === '/battle-move') {
          if (room.status !== 'BATTLE' || !room.auction?.battle) {
            return sendJson(res, 400, { error: 'Battle not active' });
          }
          const team = room.auction.teams.find((t) => t.playerId === body.playerId);
          if (!team) return sendJson(res, 403, { error: 'Team not found' });
          const result = executeBattleTurn(room.auction.battle, team.id, {
            moveIndex: body.moveIndex,
            switchIndex: body.switchIndex,
          });
          if (!result.ok) return sendJson(res, 400, { error: result.reason });

          if (room.auction.battle.status === 'FINISHED') {
            room.auction.phase = 'FINISHED';
            room.status = 'FINISHED';
          } else {
            // If opponent is an AI team and it's AI's turn, respond automatically after 700ms
            const oppTeam = room.auction.teams.find((t) => t.id === room.auction.battle.turnTeamId);
            if (oppTeam && !oppTeam.isHuman) {
              setTimeout(() => {
                if (!rooms.has(room.code) || room.status !== 'BATTLE' || !room.auction?.battle) return;
                if (room.auction.battle.turnTeamId !== oppTeam.id || room.auction.battle.status !== 'ACTIVE') return;
                const aiMove = pickAiBattleMove(room.auction.battle, oppTeam.id);
                executeBattleTurn(room.auction.battle, oppTeam.id, aiMove);
                if (room.auction.battle.status === 'FINISHED') {
                  room.auction.phase = 'FINISHED';
                  room.status = 'FINISHED';
                }
                saveRooms();
                broadcastRoom(room);
              }, 700);
            }
          }
          saveRooms();
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true });
        }

        if (req.method === 'POST' && sub === '/finish') {
          if (body.playerId !== room.hostId) {
            return sendJson(res, 403, { error: 'Only host can finish' });
          }
          if (
            room.status === 'AUCTION' &&
            isDuelCategory(room.auction?.rules?.categoryId) &&
            room.auction.teams.every((t) => t.squad.length > 0)
          ) {
            room.auction.phase = 'BATTLE';
            room.auction.currentLot = null;
            room.auction.battle = createBattleState(room.auction.teams, room.auction.rules.categoryId);
            room.status = 'BATTLE';
            saveRooms();
            broadcastRoom(room);
            return sendJson(res, 200, { ok: true });
          }
          if (room.auction) {
            room.auction.phase = 'FINISHED';
            room.auction.currentLot = null;
          }
          room.status = 'FINISHED';
          saveRooms();
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true });
        }
      }

      return sendJson(res, 404, { error: 'API endpoint not found' });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || 'Bad request' });
    }
  }

  // Static file serving
  let relPath = pathname === '/' ? '/index.html' : pathname;
  relPath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(PUBLIC_DIR, relPath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not Found');
    }
    const ext = path.extname(filePath);
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(content);
  });
});

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(`\nPort ${PORT} is already in use — the PokéAuction server may already be running!`);
    console.error(`Try opening http://localhost:${PORT} in your browser, or run with another port (e.g. set PORT=4001&& npm start).\n`);
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`PokéAuction server running locally: http://127.0.0.1:${PORT}`);
  const nets = os.networkInterfaces();
  for (const iface of Object.values(nets)) {
    for (const addr of iface || []) {
      if (addr.family === 'IPv4' && !addr.internal) {
        console.log(`Open on Mobile & PC (same Wi-Fi): http://${addr.address}:${PORT}`);
      }
    }
  }
});
