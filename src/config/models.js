// 3D 모델 파일 목록과 보정값. 새 모델은 여기 한 줄 추가 (코드는 고치지 않는다).
//   url        GLB 경로
//   rotateY    모델 앞(총구·얼굴)이 -Z 를 보도록 돌리는 각도
//   size       가장 긴 변을 이 길이(m)로 맞춤
//   anchor     'center'(기본, 물체 중심이 원점) 또는 'bottom'(발이 바닥 y=0)
//   tip        '-z' 이면 가장 앞쪽 끝 점을 찾아 userData.tip 에 저장 (총구 위치)
//   procedural 코드로 만든 모델 이름 (src/client/render/models/index.js). url 대신 쓴다
//   base·tint  다른 모델(base)을 그대로 쓰고 모자·목도리 색만 tint 로 바꿈 (render/HatTint.js) — 토끼 4색
//   material   재질 보정: metalness·roughness 덮어쓰기,
//              darkenNeutral = 무채색(회색) 텍스처를 이 배율로 어둡게 (Stable Fast 3D 가 밝게 구워서)
//              brighten = 색에 이 배율을 곱해 밝게 (텍스처가 원래 어두운 모델)
//
// 파일이 아직 없으면 그 줄을 넣지 않는다 (없는 파일은 404 가 되고, 임시 모델로 대신 그린다).

import { PLAYER_COLORS } from '../shared/protocol.js';
export const PAW_SIZE = 0.38; // 1인칭 앞발(주먹+팔뚝) 긴 변(m) — AnimalModels.PAW2 가 같은 값을 쓴다

// ComfyUI TRELLIS.2 로 만든 소품 공통: 결과가 금속(1)으로 나와 어두우니 비금속으로 덮어쓴다 (2026-11-30)
const TRELLIS = { material: { metalness: 0, roughness: 0.85 } };

// maxLight: 조명 받은 색의 상한(선형) — 흰 털이 블룸(0.85)으로 번쩍이지 않게, 반사 하이라이트도 없앰 (2026-12-02 사용자)
// mapBias: 텍스처 밉맵 단계를 덜 내림(음수) — 멀리서 모자·목도리에 옆 조각 흰 털이 섞여 깨져 보이던 것 (2026-12-02 사용자, ModelLibrary capLight)
const CHARACTER = { rotateY: Math.PI, size: 1.55, anchor: 'bottom', material: { metalness: 0, roughness: 0.88, maxLight: 0.78, mapBias: -2 } };

export const MODEL_DEFS = {
  gun: {
    url: 'assets/models/gun.glb',
    rotateY: -Math.PI / 2, // Tripo 원본은 총구가 -X
    size: 0.62,
    tip: '-z', // 총구 끝 = 가장 앞쪽(-Z) 점들 → 불꽃·총알 궤적 시작점
    material: { metalness: 0, roughness: 0.65, darkenNeutral: 0.3 },
  },
  // 캐릭터 (Tripo 원본은 +Z 를 보므로 반 바퀴 돌려 -Z 를 보게 한다)
  // 2026-12-01 사용자: 플레이어는 모두 토끼 (모자·목도리 색만 1P 빨강·2P 노랑·3P 초록·4P 파랑) → 토끼만 시작할 때 받는다.
  //  시바·곰·고양이는 파일만 남겨 둠 (lazy — 쓰는 곳이 없으면 안 받음)
  shiba: { url: 'assets/models/shiba.glb', ...CHARACTER, lazy: true },
  bear: { url: 'assets/models/bear.glb', ...CHARACTER, lazy: true },
  rabbit: { url: 'assets/models/rabbit.glb', ...CHARACTER },
  ...Object.fromEntries(PLAYER_COLORS.map((c) => ['rabbit_' + c.key, { base: 'rabbit', tint: c.hex }])),
  cat: { url: 'assets/models/cat.glb', ...CHARACTER, lazy: true },
  devil: { url: 'assets/models/devil.glb', ...CHARACTER, lazy: true },

  // 1인칭 앞발 (2026-11-29 2차, 사용자가 Tripo 로 다시 만듦): 주먹 + 팔뚝 한 덩어리. 원본은 팔뚝이 -X, 주먹이 +X,
  // 바닥 y=0. 긴 변(X) = size(m). 돌리지 않는다 — 자세는 AnimalModels 의 PAW2 실측으로 총에 맞춘다.
  // (예전: 손목~손가락만, 긴 변 0.16·rotateY π — PAW_RIG 는 그 모델 기준이라 지금은 뒷손(숨김)·임시 앞발에만 쓰인다)
  // lazy: 시작할 때 모두 받지 않고, 그 동물로 플레이할 때만 받는다 (4종 합쳐 15MB).
  // 원본 손바닥이 +Z 를 보므로 반 바퀴 돌려 손등이 카메라를 보게 한다 (총을 쥔 손 모양).
  // anchor 'bottom' = 손목 끝이 원점 → 팔뚝(코드)이 그 아래에서 이어진다. 자세·위치는 AnimalModels.putPaw.
  paw_shiba: { url: 'assets/models/paw_shiba.glb', size: PAW_SIZE, rotateY: 0, anchor: 'bottom', lazy: true },
  paw_bear: { url: 'assets/models/paw_bear.glb', size: PAW_SIZE, rotateY: 0, anchor: 'bottom', lazy: true },
  paw_rabbit: { url: 'assets/models/paw_rabbit.glb', size: PAW_SIZE, rotateY: 0, anchor: 'bottom', lazy: true },
  paw_cat: { url: 'assets/models/paw_cat.glb', size: PAW_SIZE, rotateY: 0, anchor: 'bottom', lazy: true },

  // 맵·게임 소품 (Tripo, 2026-11-27). 원본 앞면이 +Z → 돌리지 않고, 놓는 쪽(MapModels·PalaceBuilder)이 ry 로 방향을 준다.
  // lazy: 경기 화면을 만들 때 받는다. size = 가장 긴 변(m). 못 받으면 간단한 도형으로 대신 그린다.
  ...prop('prop_barrel', 1.1),
  ...prop('prop_crate', 1.05, 'bottom', { material: { brighten: 2.0 } }), // 텍스처가 원래 어두워 검은 덩어리처럼 보이던 것 — 좀만 밝게 (2026-12-02 사용자)
  ...prop('prop_pad', 3.0),
  ...prop('prop_inkbottle', 0.6),
  ...prop('prop_chandelier', 3.2),
  ...prop('prop_torch', 1.3, 'center'),
  ...prop('palace_throne', 3.4),
  ...prop('palace_window', 5.2),
  ...prop('palace_pillar', 1), // 놓을 때 지름·천장 높이에 맞춰 늘림
  ...prop('door_frame', 1), // 문 너비에 맞춰 키움 (EscapeGate)
  ...prop('door_leaf', 1),
  ...prop('door_lock', 2.3, 'center'),
  ...prop('crate_supply', 1.15),
  ...prop('crate_heal', 1.0),
  ...prop('grenade_eraser', 0.42, 'center'),
  ...prop('boss_inkbomb', 0.9, 'center'),
  ...prop('boss_pencil', 1.6, 'center'),

  // 궁전 이야기 소품 (2026-11-30, Gemini 그림 → ComfyUI TRELLIS.2 → tools/glb_shrink.mjs). 원본 그림 art/models/<이름>/ref_gemini.webp.
  // TRELLIS 결과 재질은 금속 1 이라 그대로면 새까맣다 → 비금속으로 (TRELLIS 줄의 공통 값). 배치는 shared/map/maps.js buildPalace.
  ...prop('palace_statue', 2.6, 'bottom', TRELLIS),
  ...prop('palace_candelabra', 2.0, 'bottom', TRELLIS),
  ...prop('palace_treasure', 1.6, 'bottom', TRELLIS),
  // 왕좌 계단: 2026-12-01 새 그림(통짜 돌 난간)으로 다시 뽑은 TRELLIS 모델 (사용자 "셋 다 넣어"). 2.9 × 높이 2.1 × 4.2, 밟는 판정은 maps.js stairs
  //  (예전 코드 계단은 ?models=code 로 비교 가능)
  ...prop('palace_throne_stairs', 4.2, 'bottom', TRELLIS),
  ...prop('palace_armor', 2.1, 'bottom', TRELLIS), // 2026-12-01 새 그림(뿔 투구·큰 칼)으로 교체
  ...prop('palace_sigil', 6.0, 'bottom', TRELLIS),
  ...prop('palace_broken_tiles', 2.0, 'bottom', TRELLIS),
  ...prop('palace_banner', 3.5, 'bottom', TRELLIS),
  // 미로 이야기 소품 (2026-11-30, 같은 방법). 배치는 maps.js buildMaze.
  // 2026-12-01 사용자: 미로가 허전 → 크기 약 2배 (초는 살짝, 뼈는 2배 넘게). 부딪힘은 maps.js buildMaze MZ
  ...prop('maze_skull_pile', 2.6, 'bottom', TRELLIS),
  ...prop('maze_bones', 4.0, 'bottom', TRELLIS),
  ...prop('maze_coffin', 3.4, 'bottom', TRELLIS),
  ...prop('maze_cage', 3.6, 'bottom', TRELLIS),
  ...prop('maze_signpost', 3.8, 'bottom', TRELLIS),
  ...prop('maze_chain_pile', 2.4, 'bottom', TRELLIS),
  ...prop('maze_tombstone', 2.4, 'bottom', TRELLIS),
  ...prop('maze_candles', 1.4, 'bottom', TRELLIS),
  ...prop('maze_rubble', 4.0, 'bottom', TRELLIS),
  ...prop('maze_banner', 5.0, 'bottom', TRELLIS),
  // 12-03 3D 7개 (Gemini 그림 art/models/<이름>/<이름>.png → 사무실 PC TRELLIS.2, 크기·면 수는 docs/ASSET_LISTS.md "12-03 3D 돌리기 지시문")
  ...prop('maze_gate', 8, 'bottom', TRELLIS),         // 레버 문 문판 (LeverGates, themes maze leverGate.models)
  ...prop('maze_lever_base', 1.0, 'bottom', TRELLIS), // 레버 받침 (돌 블록 + 세로 홈 쇠판)
  ...prop('maze_lever_handle', 0.9, 'bottom', TRELLIS), // 레버 손잡이 (경첩 블록이 아래, 막대가 −X 쪽으로 기울어짐 — SEED=1000 결과)
  // 궁전 벽 기둥 (themes palace ring.pilaster.models 첫 번째). 장식 면이 GLB -Z 쪽이라 반 바퀴 — maps.js 기둥 ry 는 +Z 가 홀 안쪽
  ...prop('palace_pilaster', 8.6, 'bottom', { ...TRELLIS, rotateY: Math.PI }),
  // 궁전 하늘 창 틀 (PalaceRing 연결은 클라우드 세션). 가운데는 뚫리지 않은 어두운 붉은 판 — 하늘은 그 앞에 그릴 것
  ...prop('palace_sky_window', 5.3, 'bottom', TRELLIS),
  // 미로 중앙 홀 랜드마크 — 목 부러진 갑옷 석상 + 떨어진 머리(일부러 부서진 모양 — --broken-ok 설치). 배치 maps.js buildMaze.
  //  회색 돌이 회색 바닥에 묻혀 술래 탑뷰에서 안 띄어서 밝게 (12-03 사용자 "탑뷰에서도 잘 보이게")
  ...prop('maze_statue', 10, 'bottom', { ...TRELLIS, material: { brighten: 1.5 } }),
  ...prop('maze_statue_head', 3, 'bottom', { ...TRELLIS, material: { brighten: 1.5 } }),
  // 햇살 미술실 소품 (2026-11-30, 같은 방법 — 크기는 HANDOFF "맵 3 낮 미술실 오브젝트 목록"). 배치는 maps.js buildArtRoom.
  // 2026-11-30 사용자 "거대 나라에 들어온 소인처럼": 창을 뺀 소품을 모두 3배 (예전 크기 × 3). 부딪힘 치수는 maps.js ART 표.
  ...prop('art_cake', 13.5, 'bottom', TRELLIS),
  ...prop('art_bust', 5.7, 'bottom', TRELLIS),
  ...prop('art_easel', 6.6, 'bottom', TRELLIS),
  ...prop('art_desk', 6.0, 'bottom', TRELLIS),
  ...prop('art_big_table', 12.0, 'bottom', TRELLIS),
  ...prop('art_stool', 2.6, 'bottom', TRELLIS), // 2026-12-01 새 모델(키 큰 네 다리 의자) — 높이 2.6, 폭 1.8. 사용자: 엄폐물만(밑으로 안 지나감)
  ...prop('art_paint_bucket', 1.8, 'bottom', TRELLIS),
  ...prop('art_shelf', 7.2, 'bottom', TRELLIS),
  ...prop('art_canvas_stack', 4.8, 'bottom', TRELLIS),
  // 케이크 오르는 마카롱 계단 (2026-12-03 사용자 "GLB 로 바꿔"): 흰 그림 art/models/art_macaron/art_macaron.png → TRELLIS 면 2000.
  //  쌓기·기둥 색은 PalaceBuilder STACKED (흰 GLB 에 기둥 색을 곱함, 놓을 때 지름·한 칸 높이로 맞춤). 예전 코드 마카롱은 ?models=code
  ...prop('art_macaron', 1, 'bottom', TRELLIS),
  ...prop('art_window', 5.2, 'bottom', TRELLIS),
  // ☆ 소품 7개 (2026-12-03, Gemini 그림 art/models/<이름>/ref_clean.png → TRELLIS.2). 크기 = 목록 긴 변 × 3 (거대 나라)
  ...prop('art_lamp', 3.6, 'bottom', TRELLIS),        // 천장 조명 — 큰 방 가운데에 매닮 (maps.js hang)
  ...prop('art_mobile', 6.0, 'bottom', TRELLIS),      // 종이 모빌 — 전시실 네 모서리 천장
  ...prop('art_drying_rack', 6.0, 'bottom', TRELLIS), // 그림 건조대 — 미술실 1·2 벽가
  ...prop('art_sink', 5.4, 'bottom', TRELLIS),        // 개수대 — 미술실 1
  ...prop('art_palette', 1.5, 'bottom', { ...TRELLIS, rotateX: -Math.PI / 2 }), // 책상·탁자 위 장식 셋 (부딪힘 없음). 팔레트는 세워져 나와서 눕힘(물감 면이 위)
  ...prop('art_brush_jar', 1.05, 'bottom', TRELLIS),
  ...prop('art_crayon_box', 1.05, 'bottom', TRELLIS),

  // 건축 모듈 (Tripo 2026-11-29). 크기는 놓는 쪽(ArchKit)이 fit 으로 맞춘다.
  // 기둥은 원본이 35도 대각선이라 세워 둔 파일을 쓴다 (assets/models/arch_pillar_ornate.glb).
  ...prop('arch_wall_molding', 1),
  ...prop('arch_pillar_ornate', 1),
  ...prop('arch_wall_arch_rib', 1),
  ...prop('ceil_rafter_module', 1),
};

function prop(name, size, anchor = 'bottom', extra = {}) {
  return { [name]: { url: `assets/models/${name}.glb`, size, rotateY: 0, anchor, lazy: true, ...extra } };
}

// 다른 모양 묶음: 주소에 ?models=<이름> 을 붙이면 그 묶음의 줄이 위 기본 줄을 대신한다 (비교·시험용).
// 코드 모델을 기본으로 쓰기로 하면 그 줄을 MODEL_DEFS 로 옮기면 된다.
export const MODEL_VARIANTS = {
  code: {
    // 코드로 만든 시바 (img2threejs, art/models/shiba). 앞이 +Z 라 반 바퀴 돌림. 재질은 모델 것 그대로(눈 광택 유지).
    shiba: { procedural: 'shiba', rotateY: Math.PI, size: CHARACTER.size, anchor: 'bottom' },
    palace_throne_stairs: { procedural: 'throneStairs', size: 4.2, rotateY: 0, anchor: 'bottom', lazy: true }, // 예전 코드 계단 (11-30)
    art_macaron: { procedural: 'macaron', size: 1, rotateY: 0, anchor: 'bottom', lazy: true }, // 예전 코드 마카롱 (11-30, 12-03 GLB 로 바꿈)
  },
};

export function modelDefsFor(variant) {
  return { ...MODEL_DEFS, ...(MODEL_VARIANTS[variant] || {}) };
}
