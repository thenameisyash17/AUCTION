import { MARVEL_QUIZ_BANK } from '../data/marvelQuiz.js';
import { getCategoryConfig } from '../data/categories.js';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildQuizQuestions(count = 20) {
  const targetCount = Math.min(MARVEL_QUIZ_BANK.length, Math.max(5, Math.floor(Number(count) || 20)));
  const picked = shuffle(MARVEL_QUIZ_BANK).slice(0, targetCount);

  return picked.map((entry, idx) => {
    const [prompt, correct, w1, w2, w3] = entry;
    const rawOpts = [
      { text: correct, isCorrect: true },
      { text: w1, isCorrect: false },
      { text: w2, isCorrect: false },
      { text: w3, isCorrect: false },
    ];
    const shuffledOpts = shuffle(rawOpts);
    const correctIdx = shuffledOpts.findIndex((o) => o.isCorrect);

    return {
      qNum: idx + 1,
      prompt,
      options: shuffledOpts.map((o) => o.text),
      correctIdx,
    };
  });
}

export function createQuizState({
  categoryId = 'marvel_quiz',
  franchiseCount = 4,
  includeAi = true,
  questionCount = 20,
  humanFranchiseId = 'avengers',
  humanName = 'Player',
  multiplayerPlayers = null,
}) {
  const cat = getCategoryConfig(categoryId);
  const franchises = cat.franchises;
  const players = [];

  if (Array.isArray(multiplayerPlayers) && multiplayerPlayers.length > 0) {
    multiplayerPlayers.forEach((mp, idx) => {
      const f = franchises.find((fr) => fr.id === mp.franchiseId) || franchises[idx % franchises.length];
      players.push({
        id: mp.id || mp.teamId || `p-${idx + 1}`,
        name: String(mp.name || `Player ${idx + 1}`).trim().slice(0, 20),
        short: f.short,
        color: f.color,
        isHuman: true,
        score: 0,
        fastestWins: 0,
      });
    });
    if (includeAi && players.length < Math.max(2, Number(franchiseCount) || players.length)) {
      const target = Number(franchiseCount) > 0 ? Math.max(players.length, Number(franchiseCount)) : Math.max(players.length, 4);
      let aiIdx = 1;
      while (players.length < target) {
        const f = franchises[(players.length) % franchises.length];
        players.push({
          id: `ai-${aiIdx}`,
          name: `${f.aiManager} (AI)`,
          short: f.short,
          color: f.color,
          isHuman: false,
          score: 0,
          fastestWins: 0,
        });
        aiIdx += 1;
      }
    }
  } else {
    const humanBase = franchises.find((f) => f.id === humanFranchiseId) || franchises[0];
    players.push({
      id: humanBase.id,
      name: String(humanName || 'You').trim().slice(0, 20) || 'You',
      short: humanBase.short,
      color: humanBase.color,
      isHuman: true,
      score: 0,
      fastestWins: 0,
    });
    if (includeAi) {
      const total = Math.max(2, Number(franchiseCount) || 4);
      const others = franchises.filter((f) => f.id !== humanBase.id);
      let aiIdx = 1;
      while (players.length < total) {
        const f = others.shift() || franchises[players.length % franchises.length];
        players.push({
          id: `ai-${aiIdx++}`,
          name: `${f.aiManager} (AI)`,
          short: f.short,
          color: f.color,
          isHuman: false,
          score: 0,
          fastestWins: 0,
        });
      }
    }
  }

  const questions = buildQuizQuestions(questionCount);
  const firstQ = questions[0];

  return {
    categoryId: cat.id,
    categoryName: cat.name,
    totalBankSize: MARVEL_QUIZ_BANK.length,
    totalQuestions: questions.length,
    currentIdx: 0,
    status: 'ACTIVE', // ACTIVE | ROUND_OVER | FINISHED
    timeLeft: 12,
    maxTime: 12,
    roundPauseLeft: 0,
    questions,
    currentQuestion: firstQ,
    winnerPlayerId: null,
    winnerName: null,
    answeredWrongIds: [],
    players,
    log: [
      `🧠 Marvel Quiz started! ${players.length} players competing across ${questions.length} random questions (${MARVEL_QUIZ_BANK.length}+ bank). First right click wins +1 mark!`,
    ],
  };
}

export function submitQuizAnswer(quiz, playerId, optionIdx) {
  if (!quiz || quiz.status !== 'ACTIVE') {
    return { ok: false, reason: 'Question already closed' };
  }
  const player = quiz.players.find((p) => p.id === playerId);
  if (!player) return { ok: false, reason: 'Player not in quiz' };

  if (quiz.answeredWrongIds.includes(playerId)) {
    return { ok: false, reason: 'You already used your guess for this question!' };
  }

  const q = quiz.currentQuestion;
  const idx = Number(optionIdx);
  if (!q || idx < 0 || idx >= q.options.length) {
    return { ok: false, reason: 'Invalid option' };
  }

  if (idx === q.correctIdx) {
    player.score += 1;
    player.fastestWins += 1;
    quiz.status = 'ROUND_OVER';
    quiz.roundPauseLeft = 1.8;
    quiz.winnerPlayerId = player.id;
    quiz.winnerName = player.name;
    quiz.log.unshift(`✅ Q${q.qNum}: ${player.name} clicked "${q.options[idx]}" FIRST! (+1 Mark · Total ${player.score})`);
    if (quiz.log.length > 20) quiz.log.length = 20;
    return { ok: true, correct: true, winnerName: player.name };
  }

  quiz.answeredWrongIds.push(playerId);
  quiz.log.unshift(`❌ Q${q.qNum}: ${player.name} guessed wrong and is locked out this round.`);
  if (quiz.log.length > 20) quiz.log.length = 20;

  if (quiz.answeredWrongIds.length >= quiz.players.length) {
    quiz.status = 'ROUND_OVER';
    quiz.roundPauseLeft = 1.8;
    quiz.winnerPlayerId = null;
    quiz.winnerName = null;
    quiz.log.unshift(`⏱ Q${q.qNum}: Nobody got it! Correct answer: ${q.options[q.correctIdx]}`);
  }
  return { ok: true, correct: false };
}

export function advanceQuizQuestion(quiz) {
  if (!quiz) return;
  const nextIdx = quiz.currentIdx + 1;
  if (nextIdx >= quiz.questions.length) {
    quiz.status = 'FINISHED';
    quiz.timeLeft = 0;
    const sorted = [...quiz.players].sort((a, b) => b.score - a.score || b.fastestWins - a.fastestWins);
    const champ = sorted[0];
    if (champ) {
      quiz.winnerPlayerId = champ.id;
      quiz.winnerName = champ.name;
      quiz.log.unshift(`🏆 QUIZ CHAMPION: ${champ.name} with ${champ.score}/${quiz.questions.length} marks!`);
    }
    return;
  }

  quiz.currentIdx = nextIdx;
  quiz.currentQuestion = quiz.questions[nextIdx];
  quiz.status = 'ACTIVE';
  quiz.timeLeft = quiz.maxTime;
  quiz.roundPauseLeft = 0;
  quiz.winnerPlayerId = null;
  quiz.winnerName = null;
  quiz.answeredWrongIds = [];
}

export function pickAiQuizBuzz(quiz) {
  if (!quiz || quiz.status !== 'ACTIVE') return null;
  // AI reacts realistically after at least ~3.5s so human players can race cleanly
  const elapsed = quiz.maxTime - quiz.timeLeft;
  if (elapsed < 3.6) return null;
  const aiPlayers = quiz.players.filter((p) => !p.isHuman && !quiz.answeredWrongIds.includes(p.id));
  if (aiPlayers.length === 0) return null;
  if (Math.random() > 0.22) return null;

  const picker = aiPlayers[Math.floor(Math.random() * aiPlayers.length)];
  const q = quiz.currentQuestion;
  const isRight = Math.random() < 0.72;
  let optIdx = q.correctIdx;
  if (!isRight) {
    const wrongIdxs = [0, 1, 2, 3].filter((i) => i !== q.correctIdx);
    optIdx = wrongIdxs[Math.floor(Math.random() * wrongIdxs.length)];
  }
  return { playerId: picker.id, optionIdx: optIdx };
}
