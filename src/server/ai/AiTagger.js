import { ATTRIBUTES } from '../../shared/attributes.js';
import { AI_LEVELS } from '../../shared/protocol.js';
import { PRESET_DRAWINGS } from '../../shared/ai/presetDrawings.js';
import { minPlayerDist } from '../../shared/augmentMath.js';

// AI 술래 (2026-11-29). 경기 시스템 하나 — 사람 술래처럼 SpawnSystem.request 로 소환을 "요청"만 한다.
// 잉크·보스 대기·플레이어와의 거리 검사·판정은 사람 술래와 똑같이 SpawnSystem·Judge 가 한다 (AI 라고 봐주지 않음).
// 보급 카드는 고르지 않는다 → SupplySystem 이 시간이 지나면 무작위로 고른다.
// 하는 일: 언제(간격·난이도) · 누구 근처에(아무나 / 가장 약한 사람 앞길) · 무슨 그림으로(미리 만든 그림 + 저장된 사람 그림) · 보스로 쓸지.

export const AI_TAGGER_ID = 'ai';
export { AI_LEVELS };

const BOSS_PICKS = ['brute', 'horned', 'dragon', 'octopus']; // 보스로 쓸 때 고르는 큰 그림

export class AiTagger {
  /**
   * @param level  'easy' | 'normal' | 'hard'
   * @param saved  사람이 술래로 그려 저장한 그림들 [strokes, ...] (없으면 빈 배열)
   */
  constructor({ balance, level = 'normal', saved = [], rng = Math.random }) {
    this.cfg = balance.ai;
    this.L = this.cfg.levels[level] || this.cfg.levels.normal;
    this.saved = saved.filter((s) => Array.isArray(s) && s.length);
    this.rng = rng;
    this.nextAt = this.L.firstSec;
  }

  update(m) {
    this.tryWell(m);
    if (m.time < this.nextAt || m.result) return;
    const ok = this.trySpawn(m);
    const [a, b] = this.L.gapSec;
    const rich = m.tagger.ink >= m.tagger.max * this.cfg.inkRich ? 0.5 : 1; // 잉크가 넘치면 더 자주
    const gap = (a + (b - a) * this.rng()) * (m.doorOpen ? this.L.frenzyGap : rich);
    this.nextAt = m.time + (ok ? gap : this.cfg.retrySec);
  }

  trySpawn(m) {
    const alive = m.targets();
    if (!alive.length) return false;
    const smart = this.rng() < this.L.smart;
    const target = smart ? alive.reduce((a, p) => (p.hp / p.maxHp < a.hp / a.maxHp ? p : a)) : alive[Math.floor(this.rng() * alive.length)];
    const spot = this.pickSpot(m, target, smart, alive);
    if (!spot) return false;
    const t = m.tagger;
    // 보스: 쓸 수 있게 될 때마다 한 번 정한다(bossChance). 쓰기로 했으면 될 때까지 시도하고,
    // saveForBoss 면 그동안 일반 소환을 멈추고 잉크를 모은다 (아니면 잉크 부족일 때 일반 몬스터라도)
    const bossReady = m.time >= this.L.bossMinSec && t.bossReadyAt <= m.time;
    if (!bossReady) this.bossPlan = undefined;
    else if (this.bossPlan === undefined) this.bossPlan = this.rng() < this.L.bossChance;
    const boss = bossReady && this.bossPlan;
    const keys = Object.keys(ATTRIBUTES);
    const attr = keys[Math.floor(this.rng() * keys.length)];
    const before = m.pending.length;
    m.spawner.request(m, t.id, { strokes: this.pickDrawing(boss), x: spot.x, z: spot.z, boss, attr });
    if (m.pending.length > before) return true;
    if (boss && !this.L.saveForBoss) {
      m.spawner.request(m, t.id, { strokes: this.pickDrawing(false), x: spot.x, z: spot.z, boss: false, attr });
      return m.pending.length > before;
    }
    return false;
  }

  // 잉크병 다시 놓기 (2026-11-30): wellEvery 초마다, 병이 최대보다 적고 잉크가 비용 + wellReserve 이상이면
  // 규칙을 지키며 다른 병들과 가장 먼 자리에. 준비 시간의 처음 병은 자동 배치에 맡긴다 (준비 중엔 이 시스템이 안 돈다)
  tryWell(m) {
    if (!m.inkwells || m.time < (this.nextWellAt || 0)) return;
    this.nextWellAt = m.time + this.cfg.wellEvery;
    const t = m.tagger;
    if (m.wells.size >= m.inkwells.max(m) || m.time < (t.wellReadyAt || 0)) return;
    if (!m.doorOpen && t.ink < m.b.inkwell.cost + this.cfg.wellReserve) return;
    const spot = m.inkwells.autoSpot(m, false);
    if (spot) m.inkwells.request(m, t.id, spot);
  }

  // 노리는 플레이어 둘레의 바닥 한 곳. smart 면 그 사람이 보는 쪽(앞길)에, 아니면 아무 방향.
  // 살아 있는 모든 플레이어에게서 최소 거리(소환 금지 반경)를 지킨다.
  pickSpot(m, target, smart, alive) {
    const minD = minPlayerDist(m.b, m.tagger.aug) + 0.5;
    const [n0, n1] = this.L.near;
    // 플레이어 카메라는 -Z 를 보고 yaw 만큼 돈다 → 앞 방향 = (-sin yaw, -cos yaw)
    const face = Math.atan2(-Math.cos(target.yaw || 0), -Math.sin(target.yaw || 0));
    for (let i = 0; i < this.cfg.placeTries; i++) {
      const a = smart ? face + (this.rng() - 0.5) * Math.PI * 0.8 : this.rng() * Math.PI * 2;
      const d = Math.max(minD, n0 + (n1 - n0) * this.rng());
      const x = target.x + Math.cos(a) * d, z = target.z + Math.sin(a) * d;
      if (!m.map.isFloor(x, z)) continue;
      if (alive.some((p) => Math.hypot(p.x - x, p.z - z) < minD)) continue;
      return { x, z };
    }
    return null;
  }

  pickDrawing(boss) {
    if (!boss && this.saved.length && this.rng() < this.cfg.savedShare) return this.saved[Math.floor(this.rng() * this.saved.length)];
    const pool = boss ? PRESET_DRAWINGS.filter((d) => BOSS_PICKS.includes(d.name)) : PRESET_DRAWINGS;
    return pool[Math.floor(this.rng() * pool.length)].strokes;
  }
}
