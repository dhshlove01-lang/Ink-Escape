// 모든 밸런스 수치는 여기 한 곳에만 둔다 (기획안 v1.1 기준 v0 수치).
// 2026-11-26 사용자 결정: 목표 승률 술래:플레이어 50:50. 2026-11-30 사용자: 플레이어 명중률 75% 기준, 1~4인 모두 50:50 (tools/sim.mjs 모의전으로 맞춤).
// 코드 곳곳에 숫자를 박지 말고 이 객체를 주입받아 쓴다.

export const BALANCE = {
  match: {
    seconds: 600,            // 10분 버티기
    doorRevealLeft: 30,      // 남은 30초에 탈출 문 예고
    oneMinuteLeft: 60,
    reviveWaitSec: 60,       // 사망 후 60초 뒤부터 부활 가능
    reviveHoldSec: 2,        // 부활 버튼 2초 누르기
    reviveRange: 2.2,        // 시체와 이 거리 안에서만 부활 가능 (m)
    reviveMoveCancel: 0.6,   // 부활 중 이만큼 움직이면 취소 (m)
    reviveHpRatio: 0.5,      // 부활 시 HP 50%
    reviveInvulnSec: 2,
    soloLives: 2,            // 2인전(플레이어 1명) 목숨
    soloRespawnSec: 3,
    prepSec: 60,             // 경기 전 술래 준비 시간(초) 기본값 — 로비에서 방장이 prepChoices 중 고름 (2026-11-30 사용자). 혼자 테스트는 0
    prepChoices: [30, 60, 90],
  },

  player: {
    hp: 100,
    walk: 4,
    run: 6.5,
    jumpV: 7,
    gravity: 20,
    radius: 0.45,
    eye: 1.35,
    height: 1.6, // 몸 키 (머리 높이 = 발 + height) — 탁자·책상 밑으로 지나갈 수 있나 (2026-11-30 미술실)
    // 달리기 기력: 쉬지 않고 이만큼(초) 달리면 바닥. 몬스터(4.5m/s)가 걷는 플레이어(4m/s)보다 빨라서 계속 도망만 칠 수는 없다
    stamina: {
      sec: 4,            // 가득 → 바닥까지 달릴 수 있는 시간
      refillSec: 5,      // 바닥 → 가득까지 회복 시간 (달리지 않을 때)
      regenDelay: 0.8,   // 달리기를 멈추고 이만큼 뒤부터 회복
      restart: 0.3,      // 바닥난 뒤 이만큼(비율) 차야 다시 달릴 수 있다
    },
  },

  gun: {
    mag: 30,
    reloadSec: 1,
    rps: 10,
    dmg: 10,
    range: 90,
    holeSec: 5, // 벽·바닥 총알 자국이 남는 시간(초)
    holeMax: 60, // 동시에 남는 자국 최대 개수 (넘으면 오래된 것부터 지움)
    // 약한 실제 반동 (2026-11-27): 연사하면 조준이 조금씩 올라가고, 쏘기를 멈추면 원래 조준으로 돌아온다
    recoil: {
      pitchDeg: 0.4,     // 한 발마다 위로 (표준 0.8 의 절반 — 초보·캐주얼)
      yawDeg: 0.2,       // 한 발마다 좌우 ± 무작위
      maxDeg: 6,         // 위로 쌓이는 최대
      recoverDelay: 0.12, // 마지막 발사 후 이만큼 지나면 돌아오기 시작 (초)
      recoverSpeed: 7,   // 돌아오는 빠르기 (클수록 빨리, /초)
    },
    // 탄 퍼짐: 크로스헤어가 벌어진 만큼 (config/gunfeel.js crosshair) 이 비율로 실제로 퍼진다
    spread: 0.5,
  },

  grenade: {
    radius: 4,
    startCount: 1,
    max: 2,
    rechargeSec: 90,
    normalPct: 0.6,      // 일반 몬스터: 최대 HP 의 60% (한 방에 다 지우지 않음 — 총으로 마무리)
    bossPct: 0.2,
    giantPct: 0.1,
    throwRange: 18,
    fuseSec: 0.8,
  },

  // 인원수 보정 (key = 플레이어 수). monHp·monDmg = 모든 몬스터 HP·피해 배율 (2026-11-30 추가 — 사람이 많을수록 플레이어가 유리해서)
  ink: {
    byPlayers: {
      // 2026-11-30 모의전(tools/sim.mjs, 술래 AI 보통 · 명중률 75% · 인원당 300판)으로 맞춤 → 술래 승률 1인 49% · 2인 49% · 3인 52% · 4인 50%.
      //  monHp 는 팀 화력에 맞춰 몬스터 잡는 시간이 비슷하게(1·1.3·1.7·2.0), monDmg 로 승률을 50% 에 맞췄다. 보스는 monHp 를 같이 받으므로 bossHp 는 1.
      // 2026-12-01 사용자가 관리자 옵션에서 정한 값으로 기본값을 바꿈: regen 0.5·0.8·1.1·1.4 → 1·2·4·6, 4인 monDmg 1.2 → 1.5 (위 승률 숫자는 바꾸기 전 모의전)
      // 2026-12-02 사용자 "술래 6 : 플레이어 4" → 모의전 monDmg 훑기(art/balance/sweep_k*.json · sweep2_palace_k*.json, 판마다 40판)로 칸(인원×맵)마다 0.6 이 되는 값을 찾아
      //  인원 값 = 세 맵의 기하평균, 맵 값(byMap)은 ±20% 안만 (사용자 결정). 예전 monDmg 0.75·0.8·1.0·1.5
      1: { max: 100, regen: 1, bossHp: 1.0, monHp: 1.0, monDmg: 1.43 },
      2: { max: 200, regen: 2, bossHp: 1.0, monHp: 1.3, monDmg: 1.09 },
      3: { max: 200, regen: 4, bossHp: 1.0, monHp: 1.7, monDmg: 1.01 },
      4: { max: 300, regen: 6, bossHp: 1.0, monHp: 2.0, monDmg: 1.31 }, // 12-02 확인 final_1202 0.69·0.62·0.69·0.70(궁전 1.2) → 2인 1.43·궁전 1.12 / final2_1202 0.61·0.59·0.55·0.49 → 4·5인은 3% 내린 게 너무 내려 1.01·1.31 로 되돌림(궁전 1.12 에서 0.59·0.61 이던 값)
    },
    solo: { max: 300, regen: 3, bossHp: 1.0, monHp: 1, monDmg: 1 }, // 혼자 테스트용 넉넉한 잉크
    // 맵 보정 (인원수 보정에 곱한다, shared/inkProfile.js). 새 맵은 한 줄, 없으면 1.
    // 2026-11-30 모의전: 보정 전 술래 승률 궁전 ~40%(넓어서 멀리서 쏘기 쉬움) · 미로 ~60%(좁아서 몬스터가 잘 닿음)
    //  → 몬스터 피해만 궁전 1.1 · 미로 0.9 로 두 맵 모두 ~50% (인원별은 HANDOFF 작업 기록)
    //  2026-11-30 궁전에 엄폐물(문지기 석상 4·갑옷 3)이 생겨 술래 ~60% 로 오름 → 궁전 1.1 → 1.0 (다시 ~50%)
    // 2026-12-02 사용자 "맵 보정은 ±20% 안쪽만": 칸마다 0.6 이 되는 값 ÷ 인원 값 → 궁전 1.12 · 미로 1.15 · 미술실 0.77(→ 한도 0.8).
    //  미술실이 가장 술래 쪽(케이크·탁자 위 시야), 궁전·미로가 플레이어 쪽 — 남는 차이는 맵 배치로 고칠 것 (HANDOFF)
    byMap: {
      palace: { monHp: 1, monDmg: 1.12 }, // 12-02: 1.2 로 올려 보니 오히려 가장 높음(final_1202 평균 0.72) → 1.12 그대로
      // 2026-11-30 미로 기둥 22개를 빼고(사용자) 낮은 소품으로 바꾸자 시야가 트여 술래 ~25% → 0.9 → 1.15 (다시 ~48%)
      maze: { monHp: 1, monDmg: 1.15 },
      artroom: { monHp: 1, monDmg: 0.8 },
    },
    minAreaPct: 3,       // 칠한 면적 3% 이상 (큰 외곽선 그림도 소환되게)
    minExtent: 0.2,      // 그림 높이나 너비가 도화지의 20% 이상
    bossCostMult: 2,
    giantMinInk: 100,
  },

  spawn: {
    delaySec: 3,
    minPlayerDist: 8,
    bossCooldownSec: 60,
    frenzyRecallCd: 3,
  },

  monster: {
    hpPerInk: 10,        // 2026-12-01 사용자가 관리자 옵션에서 정한 값으로 기본값을 바꿈: 20→10. (이전: 2026-11-30 30→20: 잉크 20 그림 = HP 400 → 혼자(명중 75%, 초당 75) 약 5초. 인원 보정은 ink.byPlayers.monHp
    baseHeight: 2.5,     // 도화지 꽉 찬 그림 = 2.5m
    minHeight: 0.8,
    baseSpeed: 4.5,
    sizeSlow: 0.3,       // 클수록 최대 30% 느려짐
    meleeDps: 10,        // 2026-11-30 8→10: 근접이 받은 피해의 15% 뿐이라 닿았을 때 더 아프게 (인원 보정 ink.byPlayers.monDmg)
    flyHeight: 3,
    maxHeight: 5.4,      // 몬스터 꼭대기 한계(m). 천장 7m 에서 종이 테두리·흔들림·머리 위 아이콘 여유를 뺀 값 — 보스·초대형도 넘지 않는다
    minFlyY: 0.6,        // 큰 비행 몬스터는 천장에 닿지 않게 이만큼까지 낮게 난다
    flyClimb: 3,         // 2026-11-30: 나는 몬스터가 높은 곳(케이크 위)의 플레이어 높이로 오르내리는 속도 (m/s)
    ceilGap: 0.5,        // 날아오를 때 머리와 천장 사이 여유 (m)
    meleeReachY: 0.6,    // 근접 공격이 닿는 높이 차 (m) — 몸과 몸 사이 위아래 틈이 이보다 크면 안 닿음
    // 2026-12-03 사용자 "공중몹이 플레이어를 못 때림": 3m 위를 날면 머리와 1.4m 떨어져 근접이 안 닿았다 →
    //  쫓는 플레이어에게 이 거리(m, 공격 거리 바깥으로 더)까지 오면 발 높이를 flyDiveY 까지 내려 덮친다. flyDiveY ≤ 키 + meleeReachY 여야 닿는다
    flyDiveRange: 3,
    flyDiveY: 1.0,
    dashCd: 6,
    dashMult: 3,
    dashSec: 0.6,
    dashBurst: 16,
    dashTrigger: 12,
    rangedCd: 2,
    projSpeed: 14,
    projDmg: 5,          // 2026-11-30 6→5: 원거리 탄이 받은 피해의 절반이라 조금 낮춤
  },

  // 증강 (그 판 끝까지 유지). 2026-11-30 사용자: 플레이어는 경험치 레벨업(xp)으로, 술래는 시간마다 자동 카드.
  // 보급 상자는 없애고 구급 상자만 가끔 떨어진다 — 팀 공유(먼저 먹은 한 명만, HP 가 가득이면 안 먹음).
  supply: {
    times: [180, 360, 540], // 술래 증강 카드가 오는 시각 (3·6·9분)
    offer: 3,               // 10장 중 보여 주는 장수 (플레이어 레벨업·술래 같이)
    pickSec: 10,            // 고르는 시간 (지나면 무작위)
    pickupRadius: 1.8,      // 구급 상자를 줍는 거리 (m)
    dropMinPlayerDist: 12,  // 구급 상자는 플레이어에게서 이만큼 떨어진 곳에 (가야 하는 목표)
    dropMinDoorDist: 8,
    medkitTimes: [150, 300, 450], // 구급 상자가 떨어지는 시각 (2분 30초마다, 앞 상자가 남아 있으면 치우고 새로)
    healHp: 35,             // 구급 상자 HP 회복량
  },
  // 잉크병 (2026-11-30 사용자 기획): 맵에 놓인 잉크병 수만큼 술래 잉크 회복이 빨라진다. 플레이어는 E 길게 눌러 지우고,
  // 술래는 잉크로 다시 그려 놓는다(자라는 동안은 효과 없음). 회복 = 인원수 회복값 × (baseRegen + (1 - baseRegen) × 다 자란 병 / 최대)
  inkwell: {
    maxByMap: { palace: 6, maze: 5, artroom: 4 }, // 맵마다 동시에 놓일 수 있는 최대 수 (없는 맵은 maxDefault)
    maxDefault: 5,
    baseRegen: 0.6,         // 2026-12-01 사용자가 관리자 옵션에서 정한 값으로 기본값을 바꿈: 0.4→0.6. 병이 0개일 때 회복 비율 (0 이면 술래가 아무것도 못 함 — 사용자: 기본 회복은 있어야)
    // 다 자란 병 1개당 더해지는 회복 비율 (2026-12-01 사용자: 관리자 옵션에서 조정되게 — 예전엔 (1-baseRegen)/최대 수 로 자동 계산).
    //  지금 값은 예전 계산과 같다: 최대 수만큼 다 자라면 baseRegen + 이 값 × 최대 = 1 (원래 인원수 회복값)
    //  baseRegen 0.6 으로 해 보던 판은 1개당 = (1-0.6)/최대 수 였다 → 그 느낌 그대로 (최대 수만큼 다 자라면 1)
    perWellByMap: { palace: 0.067, maze: 0.08, artroom: 0.1 },
    perWellDefault: 0.08,
    cost: 5,                // 2026-12-01 사용자가 관리자 옵션에서 정한 값으로 기본값을 바꿈: 15→5. 경기 중 병 하나 그리는 잉크 (준비 시간의 처음 병 = 최대의 절반은 공짜·바로 완성)
    growSec: 15,            // 2026-12-01 사용자가 관리자 옵션에서 정한 값으로 기본값을 바꿈: 25→15. 그린 병이 다 자랄 때까지
    cooldownSec: 15,        // 2026-12-01 사용자가 관리자 옵션에서 정한 값으로 기본값을 바꿈: 20→15. 병을 놓고 다음 병까지
    eraseSec: 2,            // 다 자란 병 지우기 (E 길게)
    eraseGrowingSec: 1,     // 자라는 중인 병 지우기
    eraseRange: 1.8,        // 지울 수 있는 거리 (m)
    eraseMoveCancel: 0.6,   // 지우는 중 이만큼 움직이면 취소 (m) — 맞아도 취소
    minSpawnDist: 12,       // 시작 지점(가운데)에서 이만큼 떨어진 곳에만
    minWellDist: 10,        // 병끼리 거리
    minPlayerDist: 10,      // 경기 중: 살아 있는 플레이어 근처 금지
    seenDist: 20,           // 경기 중: 이 거리 안에서 플레이어 눈에 보이는(시야가 트인) 곳 금지
    eyeH: 1.6,              // 2026-12-02 B안: "보이는 곳" 검사의 플레이어 눈 높이 (m)
    wellH: 0.5,             // 병 윗부분 높이 (m) — 눈→여기 선이 소품 윗면보다 낮게 지나면 가려짐
    lowPropH: 0.8,          // 높이 값이 없는 낮은 소품(촛대·해골·묘비 등)을 이 높이로 봄 (m)
    auraDist: 12,           // 플레이어 화면에서 빨간 오로라가 보이는 거리 (벽 너머로는 안 보임)
    botSeek: 30,            // 봇이 병을 알아채고 지우러 가는 거리
  },
  // 레버 문 (2026-12-03 사용자, 미로): 레버를 당기면 문이 닫혀 플레이어·몬스터·보스 모두 못 지나감. 플레이어만 당긴다 (E).
  gate: {
    reopenLockSec: 15,      // 닫은 뒤 이 초가 지나야 다시 열 수 있음
    recloseLockSec: 45,     // 연 뒤 이 초가 지나야 다시 닫을 수 있음
    reach: 2.4,             // 레버를 당길 수 있는 거리 (m)
  },
  // 경험치 (2026-11-30 사용자): 몬스터를 잡으면 최대 HP 에 비례한 경험치. 그 몬스터 최대 HP 의 minShare 이상 피해를 넣은 사람끼리
  // 인원수만큼 똑같이 나눈다(막타 상관없음). 레벨이 오를 때마다 증강 카드 1번 (levels 개 = 한 판 최대 레벨).
  xp: {
    perHp: 3,               // 2026-12-01 사용자가 관리자 옵션에서 정한 값으로 기본값을 바꿈: 1→3. 몬스터 최대 HP 1 당 경험치 (인원수 보정 monHp 를 뺀 기본 HP 기준 — 인원이 많다고 경험치가 부풀지 않게)
    minShare: 0.1,          // 최대 HP 의 10% 이상 피해를 넣어야 나눠 받는다
    levels: [1500, 3500, 6000], // 레벨 1·2·3 이 되는 누적 경험치
    // 인원수 보정 (key = 플레이어 수): 사람이 많으면 나눠 받아 덜 오르고, 혼자면 너무 빨리 오른다 →
    // 모의전(명중 75%, AI 보통)에서 레벨 1·2·3 이 대략 3·6·9분이 되게 맞춤 (2026-11-30)
    byPlayers: { 1: 0.65, 2: 0.8, 3: 1.0, 4: 1.2 },
  },
  // 증강 수치. max = 같은 증강을 몇 번까지 가질 수 있나 — 2026-12-01 사용자 "증강 중첩 안 되게" → 모두 1 (예전: 수치형 2, 효과형 1).
  //  한 번 고른 증강은 다음 카드에 다시 안 나온다 (SupplySystem.offer). 아이콘·순서는 config/augments.js
  aug: {
    // 2026-12-02 모의전 측정(art/balance/aug_1202.json, 사용자 "센 것·약한 것 다 바꿈"): 한 개가 술래 승률을 ±0.1 쯤 움직이게.
    //  내림: snack 8→3 · eraserShot dmg 30→12 · tummy 40→20 · paws 연사 0.25→0.12 · twin 0.25→0.12 · thick 0.2→0.1
    //  2차(다시 재기 aug2_1202.json, 사용자 "센 것만 내림"): snack 3→1.5 · eraserShot 5발→10발마다 · paws 재장전 0.7→0.85 · sharpener 0.35→0.2 · twin 0.12→0.07 · thick 0.1→0.06 · sharp 0.2→0.12 · wind 0.15→0.08 · recycle 0.3→0.2 · sticky 느려짐 0.6→0.45
    //  3차(aug3_1202.json): 아직 셈 → snack 1.5→1 · eraserShot dmg 12→8 · paws 재장전 0.85→1(재장전 보너스 없음) · twin 0.07→0.04 · wind 0.08→0.05 / 2차에서 너무 내려 0 이 된 것 중간값 → sharpener 0.2→0.28 · sticky 0.45→0.52
    //  올림: pierce 맞히는 수 2→3 · swift 0.12→0.25 · pencil 100→200 · sticky 4초·0.4→6초·0.6 · shadow 거리 5→3·대기 1.5→1 · bigBrush 쿨 40→25
    //  4차(12-02 사용자 "약한 증강도 필요해 운적인 요소가 있어야 증강이니까") 약한 것 올림: heart 무적 2→3(HP 는 1 그대로 — 30 은 너무 셈) · cheer 6m·12%→7m·15% · eraserPro 충전 0.65→0.45 + 늘어난 칸 바로 채움 · swift 0.25→0.32 · pencil 200→300 · bigBrush 쿨 25→20·크기 0.15→0.3 · shadow 3m·1초→2m·0.5초
    //   잰 값(aug4_1202, 목표 ±0.1): heart −0.08 · cheer −0.11 · eraserPro −0.07 · swift −0.07 · bigBrush +0.11 · pencil −0.01 · shadow −0.04 (pencil·shadow 는 AI 술래가 잉크를 꽉 채워 쓰거나 바짝 붙여 소환하지 않아 모의전에선 0 — 사람 판에서 볼 것)
    // 플레이어
    tummy: { max: 1, maxHp: 20 },
    snack: { max: 1, healOnKill: 1 },
    paws: { max: 1, fireRate: 0.12, reloadSec: 1 },
    pierce: { max: 1, targets: 3 }, // 총알 하나가 맞히는 몬스터 수 (줄 선 순서대로)
    eraserShot: { max: 1, every: 10, radius: 1.5, dmg: 8 },
    heart: { max: 1, keepHp: 1, invulnSec: 3 }, // aug4_1202: HP 30·15·10 은 −0.19·−0.17·−0.21 (HP 가 조금만 있어도 너무 셈), HP 1·3초 −0.08
    cheer: { max: 1, radius: 7, dmgBonus: 0.15 }, // aug4_1202: 8m·20% −0.27 → 7m·15% −0.11
    eraserPro: { max: 1, grenadeMax: 1, recharge: 0.45 },
    swift: { max: 1, speed: 0.32 },
    rescue: { max: 1, holdSec: 0.8, reviveHp: 1, revives: 1 },
    // 술래
    pencil: { max: 1, ink: 300 },
    sharpener: { max: 1, regen: 0.28 },
    twin: { max: 1, chance: 0.04 }, // 확률 0 이면 효과 0, 3% 만으로 +0.09 — 공짜 몬스터라 아주 셈 (aug3_1202)
    thick: { max: 1, hp: 0.06 },
    sharp: { max: 1, dmg: 0.12 },
    wind: { max: 1, speed: 0.05 },
    recycle: { max: 1, refund: 0.2 },
    bigBrush: { max: 1, bossCooldownSec: 20, bossSize: 0.3 },
    sticky: { max: 1, sec: 6, radius: 1.6, slow: 0.52 },
    shadow: { max: 1, minPlayerDist: 2, delaySec: 0.5 },
  },

  boss: { size: 2.5, hp: 3, dmg: 2, speed: 0.9 },
  giant: { size: 4, dmg: 2.5, hpCap: 4000, speed: 0.75 },

  judge: {
    grid: 128,
    blackWeight: 0.6,    // 검정 외곽선 보정
    // 부위 판정 (2026-12-03, shared/judge/detectors/parts.js). R = 그림에서 가장 두꺼운 곳의 반폭(칸). 시험 그림: tests/judge_parts.test.mjs
    parts: {
      core: 0.7,         // 몸통 씨앗 = 두께가 R 의 이 비율 이상인 덩어리
      minArea: 10,       // 이보다 작은 조각(칸)은 몸통에 붙은 티끌
      minLen: 0.35,      // 길이가 R×이 값 미만인 가지는 몸통 일부 (작은 가시도 이보단 길어야)
      sliver: 1.8,       // 몸통에 닿은 길이 ÷ 가지 길이가 이보다 크면 몸통 끝 조각 (길쭉한 몸의 양 끝 — 가시는 뿌리만 닿아 1 이하)
      shortLen: 1.3,     // R×이 값 미만은 짧은 가지 (가시 후보, 뭉툭하면 몸통)
      spikeSharp: 2.2,   // 가시: 길이 ≥ 가장 두꺼운 곳 반폭 × 이 값 (뾰족)
      headW: 0.45,       // 머리: 몸 위쪽에 붙은 둥근 덩어리 — 반폭 ≥ R×이 값
      headRound: 2.2,    //       길이 < 반폭 × 이 값 (길쭉하지 않음 = 둥긂). 날개는 이보다 길쭉해야 함
      legBelow: 0.2,     // 다리: 끝이 몸통 아랫끝보다 R×이 값 넘게 아래 (몸을 받침 — 처진 날개 끝·옆으로 뻗은 팔은 아님)
      legDown: 0.2,      //       뿌리→끝이 아래쪽을 향함 (세로 성분)
      wingW: 0.4,        // 날개: 가장 두꺼운 곳 반폭 ≥ R×이 값 (넓적 — 가는 팔·귀와 구분)
      wingHang: 0.1,     //       가지 덩어리 가운데가 뿌리보다 길이×이 값 넘게 처지지 않음 (끝이 처진 날개는 됨)
      wingBit: 0.3,      //       날개에 닿은 조각이 날개 넓이의 이 비율보다 작으면 날개에 붙임 (잘린 깃털 끝)
      spikeBody: 3,      // 가시가 이 개수 이상 나 있으면 아래로 난 짧고 뾰족한 것도 다리 말고 가시
      earUp: -0.75,      // 귀·뿔: 거의 곧게 위로
      earCenter: 0.55,   //        뿌리가 몸 가운데 쪽 (몸 반폭 × 이 값 안) — 옆에서 든 팔은 팔
      tipBox: 5,         // 끝 갈래 세기: 둘레 이 칸 안에서 가장 먼 점 = 끝
      tipFar: 0.3,       //               뿌리에서 길이 × 이 값보다 먼 곳만
    },
    minWings: 1,         // 날개가 이 개수 이상이면 비행 (옆모습 용은 날개가 하나만 보임)
    spikeCount: 5,       // 가시가 이 개수 이상이면 돌진
    armRanged: 2.2,      // 팔·촉수 길이 ≥ R×이 값이면 원거리
    armRangedSpan: 1.8,  // 그보다 이만큼(R 배) 더 길면 최대 사거리
    limbRangeMin: 8,
    limbRangeMax: 15,
    comboRangeMult: 1.3,
  },


  // AI 술래·봇 (2026-11-29): 로비에서 술래 자리가 비면 AI 가 맡고, 방장이 봇 수(0~3)와 난이도를 고른다.
  //  firstSec 첫 소환까지 · gapSec 소환 간격[최소, 최대] · bossMinSec 이 시각부터 보스 · bossChance 보스가 준비됐을 때 쓸 확률
  //  smart 0~1: 가장 약한 플레이어를 노리고 그 앞길에 소환하는 정도 (0 = 아무나·아무 데나) · near 노리는 플레이어와의 거리[최소, 최대](m)
  //  frenzyGap 문이 열린 뒤(잉크 무제한) 간격 배율 · saveForBoss 보스를 쓰기로 했으면 일반 소환을 멈추고 잉크를 모은다
  ai: {
    levels: {
      // 2026-11-30 모의전(명중 75%, 봇 움직임 보통 고정)으로 간격만 조정: 쉬움 30~40→22~30초(2~4인 12~14%로 너무 쉬웠다), 어려움 6~10→10~14초(4인 95%로 너무 셌다)
      //  → 술래 승률 목표 쉬움 ~25% · 보통 50% · 어려움 ~75% (인원별 결과는 HANDOFF 작업 기록)
      easy: { firstSec: 20, gapSec: [22, 30], bossMinSec: 240, bossChance: 0.3, smart: 0, near: [11, 17], frenzyGap: 0.7, saveForBoss: false },
      normal: { firstSec: 12, gapSec: [12, 18], bossMinSec: 150, bossChance: 0.6, smart: 0.5, near: [9.5, 15], frenzyGap: 0.55, saveForBoss: true },
      hard: { firstSec: 7, gapSec: [10, 14], bossMinSec: 90, bossChance: 0.9, smart: 1, near: [8.5, 12], frenzyGap: 0.4, saveForBoss: true },
    },
    // 봇 플레이어 실력 (같은 난이도): hit 한 발 명중 확률(가까울 때) · reaction 새 몬스터를 보고 쏘기까지(초) · range 싸우는 거리(m)
    //  strafe 싸우는 동안 좌우로 움직이는 비율(몬스터 탄 피하기) · keepDist 몬스터 손 닿는 거리 + 이만큼 안이면 물러선다 · grenadeMin 이만큼 뭉치면 수류탄 · safeDist 몬스터가 이 안에 있으면 부활·상자 미룸 · healAt HP 가 이 비율 아래면 구급 상자로 · followDist 팀원과 이보다 멀면 따라감
    bot: {
      easy: { hit: 0.3, reaction: 0.8, range: 22, strafe: 0.35, keepDist: 1.5, grenadeMin: 4, safeDist: 5, followDist: 7, healAt: 0.7 },
      normal: { hit: 0.45, reaction: 0.45, range: 28, strafe: 0.7, keepDist: 2.5, grenadeMin: 3, safeDist: 6, followDist: 6, healAt: 0.7 },
      hard: { hit: 0.6, reaction: 0.25, range: 34, strafe: 0.9, keepDist: 3.5, grenadeMin: 3, safeDist: 7, followDist: 5, healAt: 0.7 },
    },
    inkRich: 0.7,     // AI 술래 잉크가 최대의 이 비율 이상 남아 있으면 소환 간격을 절반으로 (인원이 많아 잉크가 넘칠 때)
    retrySec: 2,      // 소환이 거절되면(잉크 부족·자리 없음) 다시 해 볼 때까지
    placeTries: 20,   // 소환 자리 찾기 시도 수
    savedShare: 0.4,  // 저장된 사람 그림이 있으면 이 확률로 그것을 쓴다
    wellEvery: 8,     // AI 술래가 잉크병을 다시 놓을지 보는 간격(초) (2026-11-30)
    wellReserve: 20,  // 잉크병 비용 말고도 이만큼은 남겨 둔다 (몬스터 소환용)
  },

  net: {
    tickHz: 30,
    snapHz: 15,
    hitsPerSecMax: 13,
    // 계산 PC(호스트) 자동 선택 — 경기 시작 때 (2026-11-30 사용자, server/HostMigration.js)
    host: {
      auto: true,       // 끄면 방 만든 PC 가 계속 계산
      minGainMs: 30,    // 새 후보의 "가장 나쁜 핑"이 지금 호스트보다 이만큼 좋을 때만 옮김 (괜히 옮기지 않게)
      probeMs: 2500,    // 손님끼리 핑 재기 기다리는 시간
      readyMs: 6000,    // 새 호스트가 새 방을 여는 시간 (넘으면 그냥 예전 호스트가 시작)
      rejoinMs: 8000,   // 새 호스트가 모두 다시 들어오기를 기다리는 시간 (넘으면 온 사람끼리 시작)
      // 방장이 나가 넘겨받은 새 방장이 예전 방 코드를 되찾는 시도 (2026-12-03 사용자 "같은 코드 유지") — 간격(ms)·횟수. 못 잡으면 새 코드
      reclaimMs: 1000,
      reclaimTries: 10,
    },
  },

  // 결과 화면 점수 정산 (플레이어·술래 각각)
  score: {
    survivalPerSec: 10,   // 살아 있던 초당
    kill: 60,             // 몬스터 처치 1마리
    boss: 300,            // 보스 막타 1마리
    revive: 120,          // 팀원 1명 부활
    dmg: 0.5,             // 입힌 피해 1당
    escape: 500,          // 탈출 성공
    taggerSpawn: 300,     // 술래: 소환 1회 (2026-12-01 사용자가 관리자 옵션에서 정한 값으로 기본값을 바꿈: 20→300)
    taggerBoss: 1000,     // 술래: 보스 소환 1회 (100→1000, 12-01 사용자)
    taggerDown: 2000,     // 술래: 플레이어 1명 쓰러뜨림 (40→2000, 12-01 사용자)
  },
};
