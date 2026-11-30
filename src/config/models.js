// 3D 모델 파일 목록과 보정값. 새 모델은 여기 한 줄 추가 (코드는 고치지 않는다).
//   url        GLB 경로
//   rotateY    모델 앞(총구·얼굴)이 -Z 를 보도록 돌리는 각도
//   size       가장 긴 변을 이 길이(m)로 맞춤
//   anchor     'center'(기본, 물체 중심이 원점) 또는 'bottom'(발이 바닥 y=0)
//   tip        '-z' 이면 가장 앞쪽 끝 점을 찾아 userData.tip 에 저장 (총구 위치)
//   procedural 코드로 만든 모델 이름 (src/client/render/models/index.js). url 대신 쓴다
//   material   재질 보정: metalness·roughness 덮어쓰기,
//              darkenNeutral = 무채색(회색) 텍스처를 이 배율로 어둡게 (Stable Fast 3D 가 밝게 구워서)
//
// 파일이 아직 없으면 그 줄을 넣지 않는다 (없는 파일은 404 가 되고, 임시 모델로 대신 그린다).

export const PAW_SIZE = 0.38; // 1인칭 앞발(주먹+팔뚝) 긴 변(m) — AnimalModels.PAW2 가 같은 값을 쓴다

// ComfyUI TRELLIS.2 로 만든 소품 공통: 결과가 금속(1)으로 나와 어두우니 비금속으로 덮어쓴다 (2026-11-30)
const TRELLIS = { material: { metalness: 0, roughness: 0.85 } };

const CHARACTER = { rotateY: Math.PI, size: 1.55, anchor: 'bottom', material: { metalness: 0, roughness: 0.88 } };

export const MODEL_DEFS = {
  // 2026-11-30 사용자 총(흰 낙서·왕관 레드도트 검은 소총) — 사용자 2D(art/models/gun_scribble/ref_user.webp) → TRELLIS.2(면 1.5만).
  // 예전 Tripo 총은 assets/models/gun.glb 에 그대로 (되돌리려면 url·rotateY -Math.PI/2·darkenNeutral 0.3).
  // 손잡이·앞몸통 자리는 ModelLibrary(findGrip·findHandguard)가 모델에서 재므로 앞발은 자동으로 맞는다.
  gun: {
    url: 'assets/models/gun_scribble.glb',
    rotateY: Math.PI, // TRELLIS 결과는 총구가 +Z → -Z 로
    size: 0.8, // 예전 총(0.62)보다 날씬함 + 2026-11-30 사용자 "총 크기 좀 더 키워도" → 0.8
    tip: '-z', // 총구 끝 = 가장 앞쪽(-Z) 점들 → 불꽃·총알 궤적 시작점
    material: { metalness: 0, roughness: 0.65 }, // 흰 낙서가 어두워지지 않게 darkenNeutral 없음
  },
  // 캐릭터 (Tripo 원본은 +Z 를 보므로 반 바퀴 돌려 -Z 를 보게 한다)
  // 기본 캐릭터(시바)만 시작할 때 받고, 나머지는 방에서 누가 고를 때 받는다 (lazy — 2026-11-29 램 줄이기)
  shiba: { url: 'assets/models/shiba.glb', ...CHARACTER },
  bear: { url: 'assets/models/bear.glb', ...CHARACTER, lazy: true },
  rabbit: { url: 'assets/models/rabbit.glb', ...CHARACTER, lazy: true },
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
  ...prop('prop_crate', 1.05),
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
  ...prop('palace_throne_stairs', 4.2, 'bottom', TRELLIS),
  ...prop('palace_armor', 2.1, 'bottom', TRELLIS),
  ...prop('palace_sigil', 6.0, 'bottom', TRELLIS),
  ...prop('palace_broken_tiles', 2.0, 'bottom', TRELLIS),
  ...prop('palace_banner', 3.5, 'bottom', TRELLIS),
  // 미로 이야기 소품 (2026-11-30, 같은 방법). 배치는 maps.js buildMaze.
  ...prop('maze_skull_pile', 1.3, 'bottom', TRELLIS),
  ...prop('maze_bones', 1.8, 'bottom', TRELLIS),
  ...prop('maze_coffin', 2.1, 'bottom', TRELLIS),
  ...prop('maze_cage', 2.2, 'bottom', TRELLIS),
  ...prop('maze_signpost', 2.2, 'bottom', TRELLIS),
  ...prop('maze_chain_pile', 1.3, 'bottom', TRELLIS),
  ...prop('maze_tombstone', 1.3, 'bottom', TRELLIS),
  ...prop('maze_candles', 1.1, 'bottom', TRELLIS),
  ...prop('maze_rubble', 2.2, 'bottom', TRELLIS),
  ...prop('maze_banner', 3.0, 'bottom', TRELLIS),
  // 햇살 미술실 소품 (2026-11-30, 같은 방법 — 크기는 HANDOFF "맵 3 낮 미술실 오브젝트 목록"). 배치는 maps.js buildArtRoom.
  // 아직 GLB 가 없는 것은 임시 도형(PalaceBuilder FALLBACK)으로 그려진다.
  ...prop('art_cake', 4.5, 'bottom', TRELLIS),
  ...prop('art_bust', 1.9, 'bottom', TRELLIS),
  ...prop('art_easel', 2.2, 'bottom', TRELLIS),
  ...prop('art_desk', 2.0, 'bottom', TRELLIS),
  ...prop('art_big_table', 4.0, 'bottom', TRELLIS),
  ...prop('art_stool', 0.6, 'bottom', TRELLIS),
  ...prop('art_paint_bucket', 0.6, 'bottom', TRELLIS),
  ...prop('art_shelf', 2.4, 'bottom', TRELLIS),
  ...prop('art_canvas_stack', 1.6, 'bottom', TRELLIS),
  ...prop('art_window', 5.2, 'bottom', TRELLIS),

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
  },
};

export function modelDefsFor(variant) {
  return { ...MODEL_DEFS, ...(MODEL_VARIANTS[variant] || {}) };
}
