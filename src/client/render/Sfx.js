import { GUN_FEEL } from '../../config/gunfeel.js';
import { SFX_DIR, SFX_DEFS, SHOT_KEYS, SHOT_FORCE, SPATIAL, SPRING } from '../../config/sfx.js';
import { audioSettings } from './AudioSettings.js';

// 효과음: config/sfx.js 표의 파일(assets/sfx)을 쓰고, 아직 못 받았거나 없는 소리는 WebAudio 합성음으로 대신한다.
// 첫 클릭 이후에만 소리가 난다 (브라우저 규칙). 파일은 그 첫 클릭 때 한꺼번에 받는다 (합 약 2.5MB).
// 위치가 있는 소리: play(name, { x, z, y? }) — 듣는 사람(setListener) 과의 거리로 작아지고 far 밖이면 안 난다.
// 방향 (2026-12-02 사용자 "이어폰·헤드셋으로 어디서 나는지 느껴지게"): 위치 있는 소리는 HRTF PannerNode 를 거친다.
//  거리 감쇠는 _near 가 그대로 맡고, 패너는 방향만 준다(rolloff 0, 듣는 사람 기준 상대 좌표).

export class Sfx {
  constructor() {
    this.ctx = null;
    this.volume = 0.2; // 전체 효과음 크기 (2026-11-30 사용자 "너무 시끄러" → 0.35 에서 낮춤)
    this.bufs = new Map(); // 키 → [AudioBuffer, …] (변형)
    this.loops = new Map(); // 키 → 돌고 있는 반복 소리
    this.listener = null; // { x, z, y, yaw }
    this._out = null; // 지금 울리는 소리가 나갈 곳 (방향 패너, 없으면 master)
    this.pickShot();
  }

  // 이번 판 총소리 (판마다 SHOT_KEYS 중 무작위, ?gun=a|b 면 고정)
  pickShot() {
    this.shotKey = SHOT_FORCE || SHOT_KEYS[Math.floor(Math.random() * SHOT_KEYS.length)];
  }

  unlock() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume * audioSettings.sfx; // 설정 창의 효과음 크기
      this.master.connect(this.ctx.destination);
      audioSettings.onChange(() => this.master.gain.setTargetAtTime(this.volume * audioSettings.sfx, this.ctx.currentTime, 0.03));
      this._loadFiles();
    } catch {}
  }

  _loadFiles() {
    for (const [key, def] of Object.entries(SFX_DEFS)) {
      const names = def.n ? Array.from({ length: def.n }, (_, i) => `${key}_${i + 1}`) : [key];
      Promise.all(
        names.map((nm) =>
          fetch(SFX_DIR + nm + '.wav')
            .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
            .then((ab) => this.ctx.decodeAudioData(ab)),
        ),
      )
        .then((list) => this.bufs.set(key, list))
        .catch(() => {}); // 없으면 합성음
    }
  }

  // 듣는 사람 위치·바라보는 방향 (1인칭 화면이 매 프레임 알려 준다). yaw: 카메라 y 회전 (앞 = -Z), y: 귀 높이
  setListener(x, z, yaw = 0, y = 0) {
    this.listener = { x, z, yaw, y };
  }

  // 방향 패너: 소리 자리를 듣는 사람 기준 좌표(오른쪽 +X, 위 +Y, 앞 -Z)로 돌려 단위 거리에 둔다. 아주 가까우면 가운데(null)
  _panner(at) {
    const L = this.listener;
    if (!at || !L || !this.ctx.createPanner) return null;
    const dx = at.x - L.x, dz = at.z - L.z, dy = at.y != null ? at.y - L.y : 0;
    const c = Math.cos(L.yaw), s = Math.sin(L.yaw);
    const x = dx * c - dz * s, z = dx * s + dz * c;
    const d = Math.hypot(x, dy, z);
    if (!(d >= SPATIAL.center)) return null; // 아주 가깝거나 값이 깨졌으면(NaN) 가운데로
    const p = this.ctx.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = 1;
    p.rolloffFactor = 0; // 거리 감쇠는 _near 가
    const [px, py, pz] = [x / d, dy / d, z / d];
    if (p.positionX) {
      p.positionX.value = px;
      p.positionY.value = py;
      p.positionZ.value = pz;
    } else p.setPosition(px, py, pz);
    p.connect(this.master);
    return p;
  }

  // 거리에 따른 크기 0~1 (위치 없는 소리는 1)
  _near(name, at) {
    const far = SFX_DEFS[name]?.far;
    if (!at || !far || !this.listener) return 1;
    const d = Math.hypot(at.x - this.listener.x, at.z - this.listener.z);
    if (d >= far) return 0;
    const k = 1 - d / far;
    return k * k;
  }

  // 파일 소리 한 번. 파일이 있으면 true
  _playFile(name, vol, rate = 1) {
    const list = this.bufs.get(name);
    if (!list?.length) return false;
    const def = SFX_DEFS[name];
    const src = this.ctx.createBufferSource();
    src.buffer = list[Math.floor(Math.random() * list.length)];
    const pr = def.pitch || 0;
    src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * pr);
    const g = this.ctx.createGain();
    const peak = (def.gain ?? 1) * vol;
    g.gain.value = peak;
    src.connect(g);
    g.connect(this._out || this.master);
    if (def.dur) {
      // 앞부분만 (파일 뒤에 붙은 두 번째 소리를 뺀다) — 끝 FADE 초는 줄여서 뚝 끊기지 않게
      const t = this.ctx.currentTime, FADE = Math.min(0.02, def.dur / 3);
      g.gain.setValueAtTime(peak, t + def.dur - FADE);
      g.gain.linearRampToValueAtTime(0, t + def.dur);
      src.start(t, 0, def.dur + 0.01);
    } else src.start();
    return true;
  }

  // 반복 소리 (술래가 그리는 동안의 연필 소리 등). 파일이 없으면 조용히 넘어간다
  startLoop(name) {
    if (!this.ctx || this.loops.has(name)) return;
    const buf = this.bufs.get(name)?.[0];
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = this.ctx.createGain();
    g.gain.value = SFX_DEFS[name]?.gain ?? 1;
    src.connect(g);
    g.connect(this.master);
    src.start();
    this.loops.set(name, { src, g });
  }

  stopLoop(name) {
    const l = this.loops.get(name);
    if (!l) return;
    this.loops.delete(name);
    const t = this.ctx.currentTime;
    l.g.gain.setTargetAtTime(0, t, 0.04); // 뚝 끊기지 않게 살짝 줄이며
    l.src.stop(t + 0.2);
  }

  _env(node, t, a, d, peak = 1) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    node.connect(g);
    g.connect(this._out || this.master);
    return g;
  }

  _noise(dur) {
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    return src;
  }

  // 걸러진 잡음 한 겹 (총성·기계음)
  _band(len, type, freq, t, a, d, peak) {
    const n = this._noise(len);
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    n.connect(f);
    this._env(f, t, a, d, peak);
    n.start(t);
  }

  _tone(type, f0, f1, t, dur, peak) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    this._env(o, t, 0.005, dur, peak);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // at: { x, z, y? } 를 주면 거리에 따라 작아지고(config/sfx.js far) 그 방향에서 들린다
  play(name, at = null) {
    if (!this.ctx) return;
    const near = this._near(name, at);
    if (near <= 0.01) return;
    this._out = this._panner(at);
    try {
      if (name === 'shot') {
        // 매 발 피치·볼륨 무작위 (config/gunfeel.js sound)
        const { pitch: pr, volume: vr } = GUN_FEEL.sound;
        const p = pr[0] + Math.random() * (pr[1] - pr[0]);
        const v = vr[0] + Math.random() * (vr[1] - vr[0]);
        if (this._playFile(this.shotKey, v * near, p)) return;
      } else if (this._playFile(name, near)) return;
      this._synth(name, near);
    } finally {
      this._out = null;
    }
  }

  // 파일이 없을 때의 합성음 (예전 임시 소리)
  _synth(name, near = 1) {
    const t = this.ctx.currentTime;
    switch (name) {
      case 'boing': {
        // 2단 점프 '뽀잉~' (2026-12-02 사용자: 만화 소리 금지의 예외). 스프링처럼 위로 휘는 음 + 떨림이 잦아듦
        const B = SPRING;
        const o = this.ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(B.f0, t);
        o.frequency.exponentialRampToValueAtTime(B.f1, t + B.rise);
        o.frequency.exponentialRampToValueAtTime(B.f2, t + B.dur);
        const lfo = this.ctx.createOscillator(), depth = this.ctx.createGain();
        lfo.frequency.setValueAtTime(B.wobble, t);
        depth.gain.setValueAtTime(B.depth, t);
        depth.gain.exponentialRampToValueAtTime(1, t + B.dur);
        lfo.connect(depth);
        depth.connect(o.frequency);
        this._env(o, t, 0.008, B.dur, B.gain * near);
        // 위 배음 살짝 (통통 튀는 느낌)
        const o2 = this.ctx.createOscillator();
        o2.type = 'triangle';
        o2.frequency.setValueAtTime(B.f0 * 2, t);
        o2.frequency.exponentialRampToValueAtTime(B.f1 * 2, t + B.rise);
        depth.connect(o2.frequency);
        this._env(o2, t, 0.008, B.dur * 0.6, B.gain * 0.25 * near);
        for (const n of [o, o2, lfo]) {
          n.start(t);
          n.stop(t + B.dur + 0.05);
        }
        break;
      }
      case 'shot': {
        // 3겹: 저음 펀치 + 날카로운 총성 + 노리쇠·탄피 기계음. 매 발 피치·볼륨 무작위 (config/gunfeel.js sound)
        const { pitch: pr, volume: vr } = GUN_FEEL.sound;
        const p = pr[0] + Math.random() * (pr[1] - pr[0]);
        const v = vr[0] + Math.random() * (vr[1] - vr[0]);
        this._tone('sine', 120 * p, 42 * p, t, 0.11, 0.55 * v); // 저음 펀치 (몸으로 느끼는 쿵)
        this._tone('square', 190 * p, 70 * p, t, 0.05, 0.16 * v);
        this._band(0.07, 'highpass', 1700 * p, t, 0.0015, 0.06, 0.5 * v); // 날카로운 총성 (탕)
        this._band(0.03, 'bandpass', 3600 * p, t + 0.032, 0.001, 0.025, 0.22 * v); // 노리쇠 철컥
        this._tone('square', 1500 * p, 950 * p, t + 0.034, 0.018, 0.05 * v);
        break;
      }
      case 'shell': // 탄피가 바닥에 떨어지는 팅
        this._tone('sine', 5200 + Math.random() * 900, 4300, t, 0.05, 0.05);
        this._tone('sine', 7300 + Math.random() * 600, 6600, t + 0.06, 0.035, 0.025);
        break;
      case 'hitKill': // 처치 한 발: 높은 '띵'
        this._tone('triangle', 1600, 2400, t, 0.07, 0.3);
        this._tone('sine', 3200, 3600, t + 0.02, 0.09, 0.14);
        break;
      case 'hit':
        this._tone('triangle', 900, 1400, t, 0.05, 0.25);
        break;
      case 'kill':
        this._tone('triangle', 500, 1200, t, 0.18, 0.35);
        break;
      case 'reload':
        this._tone('square', 300, 200, t, 0.05, 0.15);
        this._tone('square', 420, 380, t + 0.7, 0.05, 0.15);
        break;
      case 'empty':
        this._tone('square', 900, 850, t, 0.03, 0.1);
        break;
      case 'hurt':
        this._tone('sawtooth', 220, 110, t, 0.15, 0.3);
        break;
      case 'spawn':
        this._tone('sine', 200, 600, t, 0.25, 0.25);
        break;
      case 'pending':
        this._tone('sine', 160, 120, t, 0.4, 0.2);
        break;
      case 'siren':
        for (let i = 0; i < 3; i++) {
          this._tone('sawtooth', 420, 820, t + i * 0.6, 0.3, 0.25);
          this._tone('sawtooth', 820, 420, t + i * 0.6 + 0.3, 0.3, 0.25);
        }
        break;
      case 'boom': {
        const n = this._noise(0.5);
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 600;
        n.connect(f);
        this._env(f, t, 0.005, 0.45, 0.9);
        n.start(t);
        break;
      }
      case 'death':
        this._tone('sawtooth', 300, 50, t, 0.6, 0.35);
        break;
      case 'revive':
        this._tone('sine', 400, 900, t, 0.3, 0.3);
        this._tone('sine', 600, 1300, t + 0.15, 0.3, 0.25);
        break;
      case 'door':
        this._tone('square', 120, 240, t, 0.8, 0.3);
        break;
      case 'tick':
        this._tone('sine', 1000, 1000, t, 0.04, 0.1);
        break;
      case 'pickup': // 보급 카드가 열림
        this._tone('triangle', 520, 780, t, 0.12, 0.25);
        this._tone('triangle', 780, 1170, t + 0.1, 0.16, 0.22);
        break;
      case 'crate': // 보급 상자 착지
        this._tone('square', 160, 70, t, 0.25, 0.3);
        this._tone('sine', 880, 1320, t + 0.18, 0.2, 0.15);
        break;
    }
  }
}
