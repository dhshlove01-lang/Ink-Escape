import { ROLE, PLAYER_ANIMALS, TAGGER_ANIMAL } from '../shared/protocol.js';
import { PLAYABLE_MAP_IDS } from '../shared/map/maps.js';
import { msg } from '../shared/i18n/strings.js';
import { BALANCE } from '../config/balance.js';
import { AI_TAGGER_ID, AI_LEVELS } from './ai/AiTagger.js';
import { BOT_ID } from './ai/BotPlayers.js';

// 로비: 참가자, 역할(먼저 누른 사람 우선), 동물, 설정. 경기 로직은 모른다 (SRP).

const MAX_MEMBERS = 5;
const MAX_PLAYERS = 4;

export class Lobby {
  // rng: 들어온 사람의 토끼 색(번호)을 고르는 무작위 (시험에서 고정)
  constructor({ rng = Math.random } = {}) {
    this.rng = rng;
    this.members = new Map(); // id → { id, name, role, animal, ping }
    this.ownerId = null;
    this.room = null; // 방 목록에 올린 정보 { name, priv, code, listId } — 방장이 바뀌면 새 방장이 이어 올린다 (2026-12-03)
    this.settings = { matchSeconds: 600, mapId: 'palace', aiLevel: 'normal', bots: 0, prepSeconds: BALANCE.match.prepSec }; // mapId: 로비 배경·경기 맵 (로비 맵 고르기에서 바뀜), aiLevel: AI 술래 난이도
  }

  get full() {
    return this.members.size + (this.reserved?.size || 0) >= MAX_MEMBERS;
  }

  join(id, name) {
    if (this.full) return false;
    const animal = this.freeAnimal(null);
    this.members.set(id, { id, name: cleanName(name), role: ROLE.RANDOM, animal, ready: false, ping: 0 });
    if (!this.ownerId && !this.ownerKey) this.ownerId = id;
    return true;
  }

  // ── 계산 PC(호스트) 옮기기 (2026-11-30, server/HostMigration.js) ──
  // 새 호스트로 넘길 로비 상태: 사람마다 예전 id(key)·이름·역할·동물·준비 + 방 주인 + 설정
  snapshot() {
    return {
      members: [...this.members.values()].map((m) => ({ key: m.id, name: m.name, role: m.role, animal: m.animal, ready: m.ready })),
      ownerKey: this.ownerId,
      settings: { ...this.settings },
      room: this.room,
    };
  }

  // 방 목록 정보 (방장만). 글자 길이는 목록 저장소 규칙(firestore.rules)과 같게 자른다
  setRoom(id, r) {
    if (id !== this.ownerId || !r || typeof r !== 'object') return;
    this.room = { name: String(r.name || '').slice(0, 40), priv: !!r.priv, code: String(r.code || '').slice(0, 8), listId: String(r.listId || '').slice(0, 40) };
  }

  // 새 호스트의 로비: 사람 자리는 비워 두고(reserved) 다시 접속하면(HELLO resume = 예전 id) 그 자리로
  static fromSnapshot(snap) {
    const l = new Lobby();
    Object.assign(l.settings, snap.settings || {});
    l.reserved = new Map((snap.members || []).map((m) => [m.key, m]));
    l.ownerKey = snap.ownerKey ?? null;
    l.room = snap.room || null;
    return l;
  }

  // 예전 자리 되찾기. 자리가 있으면 true (역할·동물·준비·방 주인 그대로)
  claim(id, name, key) {
    const r = key != null && this.reserved?.get(key);
    if (!r) return false;
    this.reserved.delete(key);
    this.members.set(id, { id, name: cleanName(name || r.name), role: r.role, animal: r.animal, ready: r.ready, ping: 0 });
    if (key === this.ownerKey) {
      this.ownerId = id;
      this.ownerKey = null;
    }
    return true;
  }

  // 다시 오지 않은 자리를 비운다 (기다리는 시간이 끝났을 때). 방 주인이 안 왔으면 첫 사람이 방 주인
  dropReserved() {
    this.reserved?.clear();
    this.ownerKey = null;
    if (!this.ownerId || !this.members.has(this.ownerId)) this.ownerId = this.members.keys().next().value || null;
  }

  leave(id) {
    this.members.delete(id);
    if (this.ownerId === id) this.ownerId = this.members.keys().next().value || null;
  }

  pickRole(id, role) {
    const m = this.members.get(id);
    if (!m || !Object.values(ROLE).includes(role)) return msg('err.badRole');
    if (role === ROLE.TAGGER) {
      const taken = [...this.members.values()].some((o) => o.id !== id && o.role === ROLE.TAGGER);
      if (taken) return msg('err.taggerTaken');
    }
    if (role === ROLE.PLAYER) {
      const n = [...this.members.values()].filter((o) => o.id !== id && o.role === ROLE.PLAYER).length;
      if (n >= MAX_PLAYERS) return msg('err.playersFull');
    }
    m.role = role;
    // 술래였다가 다른 역할로 돌아왔는데 그동안 남이 내 동물을 골랐으면 빈 동물로
    if (role !== ROLE.TAGGER && this.animalTaken(id, m.animal)) m.animal = this.freeAnimal(id);
    return null;
  }

  // 술래는 악마 고정 → 플레이어 동물(PLAYER_ANIMALS)만 고를 수 있다
  pickAnimal(id, animal) {
    const m = this.members.get(id);
    if (!m || !PLAYER_ANIMALS.includes(animal)) return msg('err.badAnimal');
    if (this.animalTaken(id, animal)) return msg('err.animalTaken');
    m.animal = animal;
    return null;
  }

  // 화면에 보이는 캐릭터: 술래를 고른 사람은 악마, 나머지는 고른 동물
  shownAnimal(m) {
    return m.role === ROLE.TAGGER ? TAGGER_ANIMAL : m.animal;
  }

  animalTaken(id, animal) {
    return [...this.members.values()].some((o) => o.id !== id && this.shownAnimal(o) === animal);
  }

  // 2026-12-01 사용자: 고르지 않고, 들어올 때 빈 번호(토끼 색) 중 무작위 — 방에 있는 동안 그대로
  freeAnimal(id) {
    const free = PLAYER_ANIMALS.filter((a) => !this.animalTaken(id, a));
    return free.length ? free[Math.floor(this.rng() * free.length)] : PLAYER_ANIMALS[0];
  }

  setReady(id, ready) {
    const m = this.members.get(id);
    if (!m) return msg('err.noMember');
    m.ready = !!ready;
    return null;
  }

  // 방장을 뺀 모든 참가자가 READY 인가 — 아니면 시작 못 함 (2026-12-03 사용자 "모든 플레이어가 준비를 눌러야 시작", GameServer MSG.START)
  allReady() {
    return [...this.members.values()].every((m) => m.id === this.ownerId || m.ready);
  }

  setSettings(id, s) {
    if (id !== this.ownerId) return msg('err.hostOnlySettings');
    const sec = Number(s.matchSeconds);
    if ([180, 300, 600].includes(sec)) this.settings.matchSeconds = sec;
    if (s.mapId && PLAYABLE_MAP_IDS.includes(s.mapId)) this.settings.mapId = s.mapId;
    if (s.aiLevel && AI_LEVELS.includes(s.aiLevel)) this.settings.aiLevel = s.aiLevel;
    if (s.bots !== undefined && [0, 1, 2, 3].includes(Number(s.bots))) this.settings.bots = Number(s.bots); // 봇 플레이어 수
    if (s.prepSeconds !== undefined && BALANCE.match.prepChoices.includes(Number(s.prepSeconds))) this.settings.prepSeconds = Number(s.prepSeconds); // 술래 준비 시간 (2026-11-30)
    return null;
  }

  // 술래 자리가 비어 AI 술래가 맡게 되는가 (2026-11-29 사용자): 술래를 누른 사람이 없고,
  // '랜덤'을 누른 사람이 술래가 될 수도 없을 때(혼자이거나 모두 플레이어를 눌렀을 때)
  aiTagger() {
    const list = [...this.members.values()];
    if (list.some((m) => m.role === ROLE.TAGGER)) return false;
    const randoms = list.filter((m) => m.role === ROLE.RANDOM || m.role === ROLE.NONE);
    return !(randoms.length && list.length >= 2);
  }

  // 랜덤을 누른 사람들을 남은 자리에 배정한다. 결과: { taggerId, players:[...] } 또는 { error }
  // 술래 자리가 비면 AI 술래 (roster.ai = { level })
  resolveRoster(rng = Math.random) {
    const list = [...this.members.values()];
    if (!list.length) return { error: msg('err.needPlayer') };
    const ai = this.aiTagger();
    let tagger = list.find((m) => m.role === ROLE.TAGGER) || null;
    const randoms = list.filter((m) => m.role === ROLE.RANDOM || m.role === ROLE.NONE);
    if (!tagger && !ai) tagger = randoms.splice(Math.floor(rng() * randoms.length), 1)[0];
    const players = list.filter((m) => m !== tagger && (m.role === ROLE.PLAYER || randoms.includes(m)));
    if (players.length > MAX_PLAYERS) return { error: msg('err.maxPlayers') };
    // 봇: 빈 플레이어 자리를 방장이 고른 수만큼 (사람+봇 최대 4). 동물은 남는 것
    const nBots = Math.min(this.settings.bots || 0, MAX_PLAYERS - players.length);
    if (players.length + nBots < 1) return { error: msg('err.needPlayer') };
    const used = new Set([...players.map((m) => m.animal), tagger?.animal]);
    const spare = PLAYER_ANIMALS.filter((a) => !used.has(a));
    const bots = Array.from({ length: nBots }, (_, i) => ({ id: BOT_ID(i + 1), name: 'BOT ' + (i + 1), animal: spare[i % spare.length] || PLAYER_ANIMALS[0], bot: true }));
    const base = { players: [...players.map((m) => ({ id: m.id, name: m.name, animal: m.animal })), ...bots], botLevel: this.settings.aiLevel };
    if (ai) return { ...base, taggerId: AI_TAGGER_ID, taggerName: 'AI', taggerAnimal: TAGGER_ANIMAL, ai: { level: this.settings.aiLevel } };
    return { ...base, taggerId: tagger.id, taggerName: tagger.name, taggerAnimal: TAGGER_ANIMAL }; // 랜덤으로 술래가 된 사람도 악마
  }

  view() {
    return {
      ownerId: this.ownerId,
      settings: this.settings,
      room: this.room,
      allReady: this.allReady(),
      aiTagger: this.aiTagger(),
      members: [...this.members.values()].map((m) => ({ ...m, animal: this.shownAnimal(m) })), // 술래는 악마로 보인다 (단상·참가자 얼굴)
    };
  }
}

function cleanName(n) {
  const s = String(n || '').replace(/[<>]/g, '').trim().slice(0, 12);
  return s || 'Player';
}
