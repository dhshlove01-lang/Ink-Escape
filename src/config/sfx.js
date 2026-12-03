// 효과음 파일 표 (2026-11-30 사용자가 보낸 46개 묶음 "Dark_Action_SFX_46_Pack" — 묵직하고 진지한 톤, docs/ASSET_LISTS.md 효과음 목록).
// 파일: assets/sfx/<키>.wav, 변형이 있으면 <키>_1.wav … <키>_n.wav (울릴 때마다 무작위로 하나).
// 파일을 못 받으면 render/Sfx.js 의 합성음이 대신 난다 (모델 교체와 같은 방식). 새 소리 = 파일 + 여기 한 줄.
//
//   n     변형 개수 (없으면 1개, 파일 이름에 _번호 없음)
//   gain  파일 소리 크기 0~1 — 파일은 모두 최대 크기로 만들어져 와서 여기서 서로 맞춘다
//   pitch 울릴 때마다 높낮이를 이 폭(±)으로 흔든다 — 같은 소리가 반복돼도 덜 기계적
//   far   위치가 있는 소리(몬스터 공격·탄 등)가 들리는 거리(m). 가까울수록 크다
//   loop  반복 소리 (startLoop/stopLoop)
//   dur   파일 앞부분만 이 길이(초)로 (끝은 살짝 줄임) — 파일에 소리가 두 번 들어 있을 때 첫 번째만

export const SFX_DIR = 'assets/sfx/';

// 총소리: 판이 시작될 때마다 둘 중 무작위 하나 (2026-12-01 사용자 "둘 다 괜찮다 — 게임 시작할 때 랜덤"). Sfx.pickShot
// 시험용으로 주소에 ?gun=a(연사판) / ?gun=b(단발판) 를 붙이면 그 소리로 고정
// 2026-12-01 사용자: "한 발 쏘면 '터컥' 2번 → '탕' 하나로 그냥 고정" — 연사판(shot) 파일은 한 발 안에 소리가 두 번(0·0.1초) → 단발판만
export const SHOT_KEYS = ['shotb'];
export const SHOT_FORCE = typeof location !== 'undefined' ? { a: 'shot', b: 'shotb' }[new URLSearchParams(location.search).get('gun')] || null : null;

export const SFX_DEFS = {
  // 총소리 (2026-12-01 사용자 파일, 출처는 assets/sfx/CREDITS.md). 높낮이·크기 흔들기는 config/gunfeel.js sound
  //  shot  = 연사 녹음(gun-fire, 초당 10발 — 게임과 같은 박자)에서 한 발씩 5개. 묵직하고 둔탁
  //  shotb = 단발 녹음(gun-shot)의 "탕"만 0.2초 (긴 울림·메아리는 잘라 냄). 날카롭고 또렷
  //  판마다 둘 중 무작위 (SHOT_KEYS · Sfx.pickShot)
  //  far: 다른 플레이어 총소리가 들리는 거리 (2026-12-02 사용자 — 내 총은 위치 없이 늘 그대로)
  shot: { n: 5, gain: 0.9, far: 45 },
  shotb: { n: 5, gain: 0.85, far: 45 },
  hit: { n: 3, gain: 0.45, pitch: 0.06 },
  hitKill: { gain: 0.6 },
  kill: { gain: 0.55, far: 35 },
  hurt: { n: 3, gain: 0.65, pitch: 0.05 },
  mon_attack: { n: 3, gain: 0.6, pitch: 0.06, far: 18 },
  mon_throw: { gain: 0.5, pitch: 0.06, far: 25 },
  proj_hit: { gain: 0.5, pitch: 0.06, far: 20 },
  // 2026-12-01 사용자 파일로 교체 ("너무 게임 같고 유아틱 → 실제 소리처럼"): 발소리 = footstep_0_to_4s.m4a 의 7걸음을 한 발씩 잘라 최대 -1dB 로 맞춤,
  // 재장전 = ElevenLabs "무기 교체·짧은 금속성 딸깍" 2개 (0.36초). 실제 녹음이라 예전 합성 파일보다 평균 크기가 작아 gain 을 올림 (출처·라이선스: assets/sfx/CREDITS.md)
  step: { n: 7, gain: 1.2, pitch: 0.06 },
  reload: { n: 2, gain: 1.2, pitch: 0.03 },
  pending: { gain: 0.4, far: 40 },
  spawn: { gain: 0.55, far: 40 },
  boom: { gain: 0.85, far: 45 },
  grenade_throw: { gain: 0.5, far: 25 },
  boss: { gain: 0.85 },
  dash: { gain: 0.6, pitch: 0.05, far: 25 },
  death: { gain: 0.75 },
  // 쓰러질 때 '펑' (2026-12-01 사용자 파일 둘을 겹침: 묵직한 쿵 + 파직 터짐, 1.3초) — 내가 쓰러지면 크게, 남이면 거리만큼
  poof: { gain: 0.9, far: 35 },
  revive: { gain: 0.65 },
  heart: { gain: 0.7 },
  siren: { gain: 0.55 },
  door: { gain: 0.75 },
  escape: { gain: 0.7 },
  lose: { gain: 0.7 },
  crate: { gain: 0.65, far: 50 },
  pickup: { gain: 0.55 },
  card: { gain: 0.55 },
  burn: { gain: 0.5 },
  poison: { gain: 0.5 },
  slow: { gain: 0.5 },
  draw: { gain: 0.22, loop: true },
  click: { gain: 0.35 },
  empty: { gain: 0.6 },
  // 탄피가 바닥에 떨어질 때 (2026-12-01 사용자 파일 둘을 겹침: 반지 떨어지는 금속 "팅" + 연필 떨어지는 "타닥" 몇 번, 0.5초 3변형)
  //  12-01 사용자 "탄피 배출 소리를 빼줘" → 쓰지 않음 (Shells.js 가 안 부름). 파일은 남겨 둠
  shell: { n: 3, gain: 0.7, pitch: 0.1, dur: 0.18 },
  tick: { gain: 0.45 },
  // 임시 소리 13개 중 11개 (2026-12-03 사용자 "있는 소리 편집해서 임시로"): 위 46개 묶음을 자르고·높낮이·겹쳐 만듦 (tools/sfx_mix.py).
  //  진짜 파일을 받으면 같은 이름으로 덮어쓰기만. 목록·프롬프트: docs/ASSET_LISTS.md 효과음 "새로 필요한 소리"
  jump: { gain: 0.45, pitch: 0.05 },
  land: { gain: 0.5, pitch: 0.05 },
  well_place: { gain: 0.5 },
  well_grown: { gain: 0.45 },
  well_erase: { gain: 0.3, loop: true },
  well_gone: { gain: 0.55 },
  levelup: { gain: 0.6 },
  heal: { gain: 0.55 },
  gren_ready: { gain: 0.45 },
  boss_ready: { gain: 0.55 },
  allin: { gain: 0.7 },
};

// 착지 소리: 떨어지는 속도(m/s)가 이 값 이상일 때만 (계단·작은 턱에서 매번 나지 않게)
export const LAND_MIN_VY = 3;

// 남은 시간 '똑딱'(tick.wav)을 마지막 몇 초부터 (2026-12-03): 준비 시간 끝 · 판(문 열린 뒤 탈출 시간 포함) 끝
// 레버 문 소리 (2026-12-03, render/GateSounds.js) — 전용 소리(gate_close·gate_open·lever)를 받으면 이름만 바꾼다
export const GATE_SFX = { close: 'door', open: 'door', lever: 'click' };

export const TICK_LAST_SEC = { prep: 5, match: 10 };

// 플레이어 발소리 간격(m) — 걸음 길이. 달리면 걸음이 길어져 소리 간격은 시간상 비슷하게 빨라진다
export const STEP_STRIDE = { walk: 1.7, run: 2.3 };

// 몬스터 근접 공격은 닿아 있는 동안 계속 들어온다 → 휘두르는 소리를 이 간격(초)마다
export const MELEE_SWING_SEC = 0.7;

// 방향 소리 (2026-12-02): 듣는 사람과 이만큼(m) 안이면 방향 없이 가운데로 (머리 바로 옆에서 좌우가 튀지 않게)
export const SPATIAL = { center: 0.6 };

// 2단 점프 '뽀잉~' 합성음 (2026-12-02 사용자: 만화 소리 금지의 예외, AI 가 합성). Hz·초
export const SPRING = { f0: 170, f1: 520, f2: 360, rise: 0.12, dur: 0.42, wobble: 16, depth: 70, gain: 0.32 };
