export class MultiplayerClient {
  constructor() {
    this.code = null;
    this.playerId = null;
    this.eventSource = null;
    this.onUpdate = null;
    this.onError = null;
  }

  async createRoom({ hostName, franchiseId, franchiseName, emblemDex, categoryId, formatId, squadSize, customPurse, modeId, franchiseCount, includeAi }) {
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hostName, franchiseId, franchiseName, emblemDex, categoryId, formatId, squadSize, customPurse, modeId, franchiseCount, includeAi }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create room');
    this.code = data.code;
    this.playerId = data.playerId;
    this.connectStream();
    return data;
  }

  async joinRoom({ code, playerName, franchiseId, franchiseName, emblemDex }) {
    const cleanCode = String(code || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const res = await fetch(`/api/rooms/${cleanCode}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerName, franchiseId, franchiseName, emblemDex }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to join room');
    this.code = data.code;
    this.playerId = data.playerId;
    this.connectStream();
    return data;
  }

  async listRooms() {
    const res = await fetch('/api/rooms');
    const data = await res.json();
    if (!res.ok) return [];
    return data.rooms || [];
  }

  async fetchRoom(code) {
    const cleanCode = String(code || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
    if (!cleanCode) throw new Error('Please enter a room code');
    const res = await fetch(`/api/rooms/${cleanCode}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Room not found');
    return data;
  }

  connectStream() {
    this.disconnect();
    if (!this.code) return;
    let errorCount = 0;
    this._lastMessageAt = Date.now();
    this.eventSource = new EventSource(`/api/rooms/${this.code}/stream`);
    this.eventSource.onopen = () => {
      errorCount = 0;
      this._lastMessageAt = Date.now();
    };
    this.eventSource.onmessage = (evt) => {
      errorCount = 0;
      this._lastMessageAt = Date.now();
      try {
        const room = JSON.parse(evt.data);
        if (this.onUpdate) this.onUpdate(room);
      } catch (err) {
        console.error('SSE parse error', err);
      }
    };
    this.eventSource.onerror = () => {
      errorCount += 1;
      if (errorCount === 3 && this.onError) {
        this.onError('Connection hiccup — reconnecting...');
      }
    };

    // Battery-friendly stall-recovery check (skips when tab hidden)
    this._stallPoll = setInterval(async () => {
      if (!this.code || !this.playerId || document.hidden) return;
      if (Date.now() - (this._lastMessageAt || 0) > 4800) {
        try {
          const room = await this.fetchRoom(this.code);
          this._lastMessageAt = Date.now();
          if (this.onUpdate) this.onUpdate(room);
        } catch {}
      }
    }, 5000);

    if (!this._visibilityBound && typeof document !== 'undefined') {
      this._visibilityBound = true;
      document.addEventListener('visibilitychange', async () => {
        if (document.visibilityState === 'visible' && this.code && this.playerId) {
          if (!this.eventSource || this.eventSource.readyState === 2) {
            this.connectStream();
          }
          try {
            const room = await this.fetchRoom(this.code);
            this._lastMessageAt = Date.now();
            if (this.onUpdate) this.onUpdate(room);
          } catch {}
        }
      });
    }
  }

  disconnect() {
    if (this._stallPoll) {
      clearInterval(this._stallPoll);
      this._stallPoll = null;
    }
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  }

  async updateFranchise({ franchiseName, emblemDex }) {
    return this._post('/franchise', { playerId: this.playerId, franchiseName, emblemDex });
  }

  async startAuction() {
    return this._post('/start', { playerId: this.playerId });
  }

  async placeBid(amount) {
    return this._post('/bid', { playerId: this.playerId, amount });
  }

  async passLot() {
    return this._post('/pass', { playerId: this.playerId });
  }

  async sellPlayer(dex) {
    return this._post('/sell', { playerId: this.playerId, dex });
  }

  async sendChat(text) {
    return this._post('/chat', { playerId: this.playerId, text });
  }

  async sendReaction(emoji) {
    return this._post('/react', { playerId: this.playerId, emoji });
  }

  async sendBattlePick(slotIndex) {
    return this._post('/battle-pick', { playerId: this.playerId, slotIndex });
  }

  async sendBattleMove({ moveIndex, switchIndex }) {
    return this._post('/battle-move', { playerId: this.playerId, moveIndex, switchIndex });
  }

  async sendQuizAnswer(optionIdx) {
    return this._post('/quiz-answer', { playerId: this.playerId, optionIdx });
  }

  async finishEarly() {
    return this._post('/finish', { playerId: this.playerId });
  }

  async _post(sub, payload) {
    const res = await fetch(`/api/rooms/${this.code}${sub}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Action failed');
    return data;
  }
}
