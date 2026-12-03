import { currentRules } from '../config/balanceStore.js';
import { MSG, TAGGER_ANIMAL } from '../shared/protocol.js';
import { Lobby } from './Lobby.js';
import { Match } from './Match.js';
import { HostMigration } from './HostMigration.js';
import { msg as say } from '../shared/i18n/strings.js';

// 방장 PC 의 서버. 연결(Link)들을 받아 로비 → 경기 → 결과 → 로비를 돈다.
// 어떤 통신 수단으로 들어온 Link 인지는 모른다 (DIP).

export class GameServer {
  // savedDrawings(): 이 PC 에 저장된 사람 술래 그림 (AI 술래가 같이 씀 — 클라이언트 DrawingStore 를 main.js 가 넣어 준다)
  // restore: 계산 PC 를 옮겨 받은 새 호스트 — 예전 호스트의 로비 상태(Lobby.snapshot). 모두 다시 오면 바로 경기 시작
  constructor({ balance, judge, paletteLength, createMap, solo = false, now = () => performance.now(), savedDrawings = () => [], restore = null }) {
    this.b = balance;
    this.judge = judge;
    this.paletteLength = paletteLength;
    this.createMap = createMap;
    this.solo = solo;
    this.now = now;
    this.savedDrawings = savedDrawings;
    this.links = new Map();
    this.lobby = restore ? Lobby.fromSnapshot(restore) : new Lobby();
    this.match = null;
    this.seq = 0;
    this._loop = null;
    this._ping = setInterval(() => this.broadcast({ t: MSG.PING, at: this.now() }), 2000);
    // 계산 PC 옮기기 (2026-11-30): 손님 주소(핑 재기용), 내 PC 의 클라이언트 id, 옮겨 간 새 주소(있으면 새로 오는 사람을 넘김)
    this.addrs = new Map();
    this.localId = null;
    this.movedTo = null;
    this.migration = new HostMigration(this);
    if (restore) {
      this.autoStart = !restore.handoff; // 방장 넘겨받음(handoff)은 로비 그대로, 계산 PC 옮기기는 모두 오면 바로 경기
      this._rejoin = setTimeout(() => this.rejoinDone(), this.b.net.host?.rejoinMs ?? 8000);
    }
  }

  // local: 이 PC 의 클라이언트(메모리 연결) — 계산 PC 옮기기에서 "지금 호스트"
  attach(link, { local = false } = {}) {
    const id = 'c' + ++this.seq;
    if (local) this.localId = id;
    this.links.set(id, link);
    link.onMessage((msg) => this.onMessage(id, msg));
    link.onClose(() => this.onLeave(id));
    return id;
  }

  send(id, msg) {
    this.links.get(id)?.send(msg);
  }

  broadcast(msg) {
    for (const l of this.links.values()) l.send(msg);
  }

  broadcastLobby() {
    // rules: 방장이 옵션 창에서 바꾼 밸런스 — 들어온 사람도 같은 값으로 (balanceStore)
    this.broadcast({ t: MSG.LOBBY, ...this.lobby.view(), solo: this.solo, rules: currentRules(this.b) });
  }

  error(id, message) {
    this.send(id, { t: MSG.ERROR, message });
  }

  onMessage(id, msg) {
    if (!msg || typeof msg.t !== 'string') return;
    const lobbyOnly = (fn) => {
      if (this.match) return;
      const err = fn();
      if (err) this.error(id, err);
      this.broadcastLobby();
    };
    switch (msg.t) {
      case MSG.HELLO:
        if (this.movedTo) return this.send(id, { t: MSG.REDIRECT, addr: this.movedTo }); // 계산 PC 가 옮겨 감 → 새 주소로
        if (this.match) return this.error(id, say('err.inMatch'));
        if (!this.lobby.claim(id, msg.name, msg.resume) && !this.lobby.join(id, msg.name)) return this.error(id, say('err.roomFull'));
        if (msg.addr) this.addrs.set(id, String(msg.addr));
        this.send(id, { t: MSG.WELCOME, id });
        this.broadcastLobby();
        if (this._rejoin && !this.lobby.reserved?.size) this.rejoinDone(); // 옮겨 받은 방: 모두 다시 왔으면 (계산 PC 옮기기면 바로 시작)
        return;
      case MSG.PONG: {
        const m = this.lobby.members.get(id);
        if (m) m.ping = Math.round(this.now() - Number(msg.at || 0));
        if (!this.match) this.broadcastLobby();
        return;
      }
      case MSG.PICK_ROLE:
        return lobbyOnly(() => this.lobby.pickRole(id, msg.role));
      case MSG.PICK_ANIMAL:
        return lobbyOnly(() => this.lobby.pickAnimal(id, msg.animal));
      case MSG.READY:
        return lobbyOnly(() => this.lobby.setReady(id, msg.ready));
      case MSG.SETTINGS:
        return lobbyOnly(() => this.lobby.setSettings(id, msg));
      case MSG.ROOM_INFO:
        return this.lobby.setRoom(id, msg);
      case MSG.KICK: {
        // 강퇴 (2026-12-02 사용자): 방장만, 로비에서만. 알린 뒤 잠깐 있다 연결을 끊는다 (끊기면 onLeave 가 로비에서 뺀다)
        if (this.match) return;
        if (id !== this.lobby.ownerId) return this.error(id, say('err.hostOnlyKick'));
        const target = String(msg.id || '');
        if (target === id || !this.lobby.members.has(target) || target === this.localId) return;
        this.error(target, say('err.kicked'));
        setTimeout(() => this.links.get(target)?.close(), 200);
        return;
      }
      case MSG.START:
        if (this.match || this.migration.busy || this.movedTo) return;
        if (id !== this.lobby.ownerId) return this.error(id, say('err.hostOnlyStart'));
        if (!this.lobby.allReady()) return this.error(id, say('err.notAllReady')); // 모두 READY 여야 시작 (12-03 사용자)
        if (this.migration.begin(id)) return; // 핑 재고 계산 PC 고르기 → 그대로면 HostMigration 이 startMatch
        return this.startMatch(id);
      default:
        if (this.migration.onMessage(id, msg)) return;
        if (this.match) this.match.handle(id, msg);
    }
  }

  // 옮겨 받은 방: 다시 오기를 기다리는 시간이 끝났거나 모두 왔다 → 온 사람끼리 바로 경기 시작
  //  방장 넘겨받은 방(autoStart 아님)은 안 온 사람 자리만 비운다
  rejoinDone() {
    clearTimeout(this._rejoin);
    this._rejoin = null;
    const start = this.autoStart;
    this.autoStart = false;
    this.lobby.dropReserved();
    this.broadcastLobby();
    if (start && this.lobby.ownerId && !this.match) this.startMatch(this.lobby.ownerId);
  }

  startMatch(id) {
    if (this.match) return;
    let roster;
    if (this.solo) {
      const me = this.lobby.members.get(id);
      roster = { taggerId: id, taggerName: me.name, taggerAnimal: TAGGER_ANIMAL, players: [{ id, name: me.name, animal: me.animal }] };
    } else {
      roster = this.lobby.resolveRoster();
      if (roster.error) return this.error(id, roster.error);
    }
    const map = this.createMap(this.lobby.settings.mapId);
    this.match = new Match({
      balance: this.b,
      map,
      judge: this.judge,
      paletteLength: this.paletteLength,
      roster,
      solo: this.solo,
      settings: this.lobby.settings,
      savedDrawings: roster.ai ? this.savedDrawings() : [],
      out: { emit: (msg) => this.broadcast(msg), sendTo: (cid, msg) => this.send(cid, msg) },
    });
    for (const cid of this.links.keys()) {
      const isTagger = cid === roster.taggerId;
      const isPlayer = roster.players.some((p) => p.id === cid);
      this.send(cid, {
        t: MSG.MATCH_START,
        you: cid,
        role: this.solo ? 'both' : isTagger ? 'tagger' : isPlayer ? 'player' : 'spectator',
        roster,
        mapId: map.id,
        duration: this.lobby.settings.matchSeconds,
        solo: this.solo,
        playerCount: roster.players.length,
        rules: currentRules(this.b),
      });
    }
    this.startLoop();
  }

  startLoop() {
    this.stopLoop();
    let last = this.now();
    let snapAcc = 0;
    const step = 1 / this.b.net.tickHz;
    const snapStep = 1 / this.b.net.snapHz;
    this._loop = setInterval(() => {
      const t = this.now();
      let dt = Math.min(1, (t - last) / 1000); // 탭이 느려져도 시간은 맞게 (작은 단계로 나눠 계산)
      last = t;
      const m = this.match;
      if (!m) return;
      while (dt > 0 && !m.result) {
        const d = Math.min(step, dt);
        m.tick(d);
        dt -= d;
        snapAcc += d;
      }
      if (snapAcc >= snapStep || m.result) {
        snapAcc = 0;
        this.broadcast(m.snapshot());
      }
      if (m.result) this.endMatch();
    }, 1000 / this.b.net.tickHz);
  }

  stopLoop() {
    if (this._loop) clearInterval(this._loop);
    this._loop = null;
  }

  endMatch() {
    const res = this.match.result;
    this.stopLoop();
    this.match = null;
    this.broadcast({ t: MSG.GAME_OVER, ...res });
    this.broadcastLobby();
  }

  onLeave(id) {
    this.links.delete(id);
    this.addrs.delete(id);
    // 새 호스트로 옮겨 간 뒤(movedTo)엔 이 로비는 끝났다 — 방장을 다시 정해 알리면 아직 옮기는 중인 사람이
    //  자기가 방장인 줄 안다 (2026-12-03 방장 넘기기 실제 시험에서 B 가 방 목록을 자기 이름으로 올림)
    if (this.movedTo) return;
    this.lobby.leave(id);
    if (this.match) {
      this.match.leave(id);
      if (this.match.result) this.endMatch();
    }
    this.broadcastLobby();
  }

  // 이 PC(서버) 사람이 나갈 때: 경기 중이면 결과를 먼저 보낸다(술래였다면 플레이어 승리)
  endForHostLeave(hostClientId) {
    if (this.match && !this.match.result) {
      this.match.leave(hostClientId);
      if (!this.match.result) this.match.finish(null, say('reason.hostLeft'));
      this.endMatch();
    }
  }

  // 방장(이 PC)이 나감 → 판을 끝내고 남은 사람 중 먼저 들어온 사람에게 방을 넘긴다 (2026-12-03 사용자).
  //  true = 넘김(모두 새 방장에게 옮겨 감 — 부른 쪽이 잠깐 뒤 닫는다), false = 넘길 사람이 없거나 실패(그냥 닫는다)
  async handOff() {
    const me = this.localId;
    if (this.solo || me == null || this.movedTo || this.migration.busy) return false;
    this.endForHostLeave(me);
    this.lobby.leave(me); // 방장 자리는 다음에 들어온 사람에게 (Lobby.leave)
    this.broadcastLobby();
    return this.migration.handOff(this.lobby.ownerId);
  }

  // 방장이 나갈 때(넘기지 못함): 경기 중이면 결과를 먼저 보내고 잠시 뒤 연결을 닫는다.
  shutdown(hostClientId) {
    this.endForHostLeave(hostClientId);
    this.stopLoop();
    clearInterval(this._ping);
    this.migration.close();
    clearTimeout(this._rejoin);
    return new Promise((resolve) =>
      setTimeout(() => {
        for (const l of this.links.values()) l.close();
        resolve();
      }, 400),
    );
  }

  close() {
    this.stopLoop();
    clearInterval(this._ping);
    this.migration.close();
    clearTimeout(this._rejoin);
    for (const l of this.links.values()) l.close();
  }
}
