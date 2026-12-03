import { MSG } from '../shared/protocol.js';
import { pickHost } from '../shared/hostElection.js';

// 계산 PC(호스트) 옮기기 — 경기 시작 때 한 번 (2026-11-30 사용자 "방장 = 핑 좋은 사람").
// GameServer 가 시작 요청을 받으면 여기에 맡긴다 (SRP — 경기·로비 규칙은 모른다):
//   1) 손님마다 다른 손님까지 핑을 재 달라고(PROBE) → 결과(PROBE_RESULT). 호스트↔손님 핑은 평소 PING/PONG 값
//   2) shared/hostElection.pickHost 로 고르기 → 그대로면 바로 시작
//   3) 바뀌면 새 호스트에 로비 상태(MIGRATE) → 새 주소로 방을 열었다는 알림(MIGRATE_READY)
//      → 모두에게 새 주소(MIGRATE_GO) — 각자 다시 접속하고, 새 호스트가 모두 오면 바로 경기 시작
//   시간이 넘거나 실패하면 지금 호스트가 그냥 시작한다 (지금까지와 같음).
// 통신 수단과 무관 — 주소(addr)는 network 구현이 정한 문자열 (PeerJS: 방 코드·Peer id, Steam: 로비/Steam ID).

export class HostMigration {
  constructor(server) {
    this.s = server;
    this.phase = null; // null | 'probe' | 'migrate' | 'moved'
    this.timer = null;
  }

  get cfg() {
    return this.s.b.net.host || {};
  }

  get busy() {
    return this.phase === 'probe' || this.phase === 'migrate';
  }

  // 시작 요청을 맡을까? 사람 3명 이상이어야 의미가 있다 (2명이면 서로 핑이 같아 옮겨도 그대로)
  begin(starterId) {
    const s = this.s;
    if (!this.cfg.auto || s.solo || this.phase || s.localId == null) return false;
    const humans = [...s.lobby.members.keys()];
    const clients = humans.filter((id) => id !== s.localId && s.addrs.get(id));
    if (humans.length < 3 || clients.length < 2) return false;
    this.starter = starterId;
    this.humans = humans;
    this.clients = clients;
    this.results = new Map();
    this.phase = 'probe';
    for (const id of clients) {
      const targets = clients.filter((o) => o !== id).map((o) => ({ id: o, addr: s.addrs.get(o) }));
      s.send(id, { t: MSG.PROBE, targets });
    }
    this.timer = setTimeout(() => this.decide(), this.cfg.probeMs ?? 2500);
    return true;
  }

  onMessage(id, msg) {
    if (msg.t === MSG.PROBE_RESULT && this.phase === 'probe') {
      this.results.set(id, msg.rtt || {});
      if (this.clients.every((c) => this.results.has(c))) this.decide();
      return true;
    }
    if (msg.t === MSG.MIGRATE_READY && this.phase === 'migrate' && id === this.target) {
      this.go(String(msg.addr || ''));
      return true;
    }
    return false;
  }

  // a 에서 b 까지 핑: 호스트가 낀 쌍은 PING/PONG, 손님끼리는 잰 값
  rtt(a, b) {
    const s = this.s;
    if (a === s.localId) return s.lobby.members.get(b)?.ping ?? null;
    if (b === s.localId) return s.lobby.members.get(a)?.ping ?? null;
    const v = this.results.get(a)?.[b];
    return Number.isFinite(v) ? v : null;
  }

  decide() {
    clearTimeout(this.timer);
    if (this.phase !== 'probe') return;
    const s = this.s;
    const humans = this.humans.filter((id) => s.lobby.members.has(id)); // 재는 동안 나간 사람 빼기
    const pick = pickHost(humans, (a, b) => this.rtt(a, b), s.localId, this.cfg.minGainMs ?? 0);
    this.last = pick;
    if (!pick.move || !s.addrs.get(pick.id)) return this.fallback();
    this.phase = 'migrate';
    this.target = pick.id;
    s.send(pick.id, { t: MSG.MIGRATE, snapshot: s.lobby.snapshot() });
    this.timer = setTimeout(() => this.fallback(), this.cfg.readyMs ?? 6000);
  }

  go(addr) {
    clearTimeout(this.timer);
    const s = this.s;
    if (!addr) return this.fallback();
    this.phase = 'moved';
    s.movedTo = addr;
    const name = s.lobby.members.get(this.target)?.name || '';
    const go = { t: MSG.MIGRATE_GO, addr, host: this.target, name, handoff: !!this.handoff };
    if (this.handoff) for (const id of s.links.keys()) id !== s.localId && s.send(id, go); // 나가는 방장은 따라가지 않는다
    else s.broadcast(go);
    if (this.handoff) {
      const done = this.handoff;
      this.handoff = null;
      done(true);
    }
  }

  // 옮기지 않음(또는 실패) → 지금 호스트가 시작 (방장 넘기기였으면 실패를 알린다)
  fallback() {
    clearTimeout(this.timer);
    this.phase = null;
    if (this.handoff) {
      const done = this.handoff;
      this.handoff = null;
      return done(false);
    }
    this.s.startMatch(this.starter);
  }

  // 방장이 나감 (2026-12-03 사용자 "다음에 들어온 사람이 방장"): 남은 첫 사람(target)에게 로비를 넘겨 새 방을 열게 하고
  //  모두 그리로 옮긴다. 같은 MIGRATE → MIGRATE_READY → MIGRATE_GO 흐름 (경기는 시작하지 않는다). → Promise<boolean>
  handOff(target) {
    const s = this.s;
    clearTimeout(this.timer);
    if (!target || !s.addrs.get(target)) return Promise.resolve(false);
    this.phase = 'migrate';
    this.target = target;
    s.send(target, { t: MSG.MIGRATE, snapshot: { ...s.lobby.snapshot(), handoff: true } });
    return new Promise((resolve) => {
      this.handoff = resolve;
      this.timer = setTimeout(() => this.fallback(), this.cfg.readyMs ?? 6000);
    });
  }

  close() {
    clearTimeout(this.timer);
  }
}
