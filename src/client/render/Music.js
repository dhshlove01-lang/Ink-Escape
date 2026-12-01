import { MUSIC_DEFS, MUSIC_FADE } from '../../config/music.js';
import { audioSettings } from './AudioSettings.js';

// 배경음악: 화면마다 곡 하나를 끊김 없이 반복한다 (config/music.js).
// <audio loop> 는 돌아갈 때 틈이 생겨서 WebAudio 로 통째로 풀어 반복한다. mp3 앞뒤에 붙는 빈 구간은 자르고,
// 곡 끝이 잦아드는 곡은 끝 xfade 초를 다음 바퀴 처음과 겹쳐(끝은 줄이고 처음은 키우며) 이음새가 안 들리게 한다.
// 브라우저 규칙상 첫 클릭(unlock) 전에는 소리를 못 낸다 → 그 전에 고른 곡은 기억했다가 클릭 때 튼다.
// 2026-11-30 사용자: 켜고 클릭하면 2초쯤 조용했다(그때서야 4MB 곡을 받고 풀었다) → 켤 때 warm() 으로 미리 받아 풀어 둔다.

const SILENT_DB = -60; // 이보다 작으면 앞뒤 빈 구간으로 본다

export class Music {
  constructor() {
    this.ctx = null;
    this.want = null; // 지금 틀어야 할 곡 이름
    this.cur = null; // { name, src, g }
    this.bufs = new Map(); // 이름 → Promise<{ buf, start, end }>
  }

  // 소리 장치를 만들고(클릭 전이라 멈춘 상태) 곡을 미리 받아 풀어 둔다 — 클릭하는 순간 바로 나오게
  warm(...names) {
    if (!this._ensureCtx()) return;
    for (const n of names) if (MUSIC_DEFS[n]) this._load(n).catch(() => {});
    if (this.ctx.state === 'running') this.unlock(); // 브라우저가 클릭 전 재생을 허락하면(자주 온 사이트 등) 클릭 없이 바로
  }

  unlock() {
    if (this.unlocked || !this._ensureCtx()) return;
    this.unlocked = true;
    this.ctx.resume?.();
    this._apply();
  }

  _ensureCtx() {
    if (this.ctx) return true;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return false;
    }
    // 설정 창의 배경음악 크기 — 모든 곡이 이 노드를 지난다
    this.out = this.ctx.createGain();
    this.out.gain.value = audioSettings.music;
    this.out.connect(this.ctx.destination);
    audioSettings.onChange(() => this.out.gain.setTargetAtTime(audioSettings.music, this.ctx.currentTime, 0.03));
    return true;
  }

  // 화면이 바뀔 때 부른다. null = 조용히
  setTrack(name) {
    this.want = name && MUSIC_DEFS[name] ? name : null;
    this._apply();
  }

  _load(name) {
    if (!this.bufs.has(name)) {
      const p = fetch(MUSIC_DEFS[name].url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
        .then((ab) => this.ctx.decodeAudioData(ab))
        .then((buf) => ({ buf, ...trimSilence(buf) }));
      p.catch(() => this.bufs.delete(name)); // 실패하면 다음에 다시
      this.bufs.set(name, p);
    }
    return this.bufs.get(name);
  }

  async _apply() {
    if (!this.unlocked || this.cur?.name === this.want) return;
    this._fadeOut();
    const name = this.want;
    if (!name) return;
    let track;
    try {
      track = await this._load(name);
    } catch {
      return;
    }
    if (this.want !== name || this.cur) return; // 받는 사이 화면이 바뀜
    const def = MUSIC_DEFS[name];
    const g = this.ctx.createGain(); // 곡 전체 크기 (화면이 바뀔 때 줄였다 키운다)
    const t = this.ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(def.gain ?? 0.3, t + MUSIC_FADE);
    g.connect(this.out);
    const cur = { name, g, srcs: new Set(), timer: 0 };
    this.cur = cur;
    const len = track.end - track.start;
    const xf = Math.min(def.xfade || 0, len / 4);
    // 한 바퀴: 처음 xfade 초는 키우고 끝 xfade 초는 줄인다. 다음 바퀴는 끝나기 xfade 초 전에 시작
    const lap = (at, first) => {
      if (this.cur !== cur) return;
      const src = this.ctx.createBufferSource();
      src.buffer = track.buf;
      const env = this.ctx.createGain();
      if (xf > 0) {
        env.gain.setValueAtTime(first ? 1 : 0, at);
        if (!first) env.gain.linearRampToValueAtTime(1, at + xf);
        env.gain.setValueAtTime(1, at + len - xf);
        env.gain.linearRampToValueAtTime(0, at + len);
      }
      src.connect(env);
      env.connect(g);
      src.start(at, track.start, len);
      cur.srcs.add(src);
      src.onended = () => cur.srcs.delete(src);
      const next = at + len - xf;
      // 다음 바퀴는 2초 전에 미리 걸어 둔다 (타이머가 늦어도 끊기지 않게)
      cur.timer = setTimeout(() => lap(next, false), Math.max(0, (next - this.ctx.currentTime - 2) * 1000));
    };
    lap(t, true);
  }

  _fadeOut() {
    const c = this.cur;
    if (!c) return;
    this.cur = null;
    clearTimeout(c.timer);
    const t = this.ctx.currentTime;
    c.g.gain.cancelScheduledValues(t);
    c.g.gain.setValueAtTime(Math.max(0.0001, c.g.gain.value), t);
    c.g.gain.exponentialRampToValueAtTime(0.0001, t + MUSIC_FADE);
    for (const s of c.srcs) s.stop(t + MUSIC_FADE + 0.05);
  }
}

// 앞뒤 빈 구간(인코더가 붙인 무음 포함)을 뺀 반복 구간 (초)
function trimSilence(buf) {
  const th = 10 ** (SILENT_DB / 20);
  const chans = Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i));
  const loud = (i) => chans.some((c) => Math.abs(c[i]) > th);
  let a = 0, b = buf.length - 1;
  while (a < b && !loud(a)) a++;
  while (b > a && !loud(b)) b--;
  return { start: a / buf.sampleRate, end: (b + 1) / buf.sampleRate };
}
