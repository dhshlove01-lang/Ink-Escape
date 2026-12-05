// 맵별 겉모습(테마). 새 맵을 만들면 MAP_THEME 에 한 줄(필요하면 THEMES 에 새 테마) →
// 게임 전장(SceneBuilder)과 로비 대기실 배경(CharacterStage)이 같이 바뀐다.

export const THEMES = {
  dungeon: {
    tex: { wall: 'tex.wall', floor: 'tex.floor', pillar: 'tex.pillar' }, // config/assets.js 의 이미지 키
    background: 0x08060d,
    fog: { color: 0x0a0712, near: 26, far: 110 }, // 2026-11-29: 원거리 기둥·아치가 뿌옇지 않게 뒤로 물림
    hemi: { sky: 0x9a88c8, ground: 0x4a3428, intensity: 3.6 },
    key: { color: 0xffe2c4, intensity: 2.2 }, // 셀 명암을 만드는 위쪽 빛 하나 (진짜 점광원은 없음 — 횃불·샹들리에는 빛무리 그림만)
    torch: 0xff9a4a,
    decals: { chalk: [0, 1, 2, 3, 6, 9], red: [0, 1] }, // 로비 벽에 붙일 낙서 (DECALS 번호)
    rune: true, // 바닥 빨간 크레용 원
    banner: true, // 벽에 거는 천
    // 술래 미니맵 색 (tagger/TopDownMap — 2026-12-05 맵 다듬기 ⑧). 다른 테마에 없는 칸은 이 값을 쓴다.
    //  void 맵 밖 · floor 바닥 [r,g,b] + floorVar 칸마다 흔들림 · wall 벽 윗면 · wallEdge 바닥에 닿은 벽 테 · wallDeep 바닥에서 먼 두꺼운 벽 속
    //  pillar 기둥 [밝은, 중간, 어두운] · door 탈출 통로 바닥 · doorFrame 문틀
    minimap: { void: '#07060b', floor: [44, 40, 50], floorVar: 10, wall: '#5a5470', wallEdge: 'rgba(196,182,230,0.45)', wallDeep: '#3a3548',
      pillar: ['#9c90b8', '#6a6084', '#443c58'], door: '#0d0a13', doorFrame: 'rgba(150,138,178,0.85)' },
  },
  // 대마왕의 궁전 (2026-11-27): 흑요석 대리석 바닥 + 금장 몰딩 석벽 + 진홍 카펫, Tripo 소품(왕좌·기둥·창·샹들리에)
  // 2026-11-28: docs/art_direction_dark_palace.md — 차가운 밤빛(남색·보라) + 따뜻한 빛 웅덩이로 다크하게
  palace: {
    tex: { wall: 'tex.palace_wall', floor: 'tex.palace_floor', carpet: 'tex.palace_carpet', ceiling: 'tex.palace_ceiling' },
    // 바닥 한 장 4 → 6.5m: 금테 줄이 촘촘해 어지럽던 것 (2026-12-05 맵 다듬기 ⑤)
    tile: { wall: [4.5, 7], floor: 6.5, carpet: 2.4 }, // 텍스처 한 장의 실제 크기(m): 벽 [가로, 세로], 바닥 한 변, 카펫 길이
    floorColor: 0xa88a6c, // 바닥 텍스처에 곱하는 색 — 금테가 차가운 반구광에 하얗게 떠 보여서 낮추고 파랑을 빼 금색이 금색으로 (⑤). 없으면 흰색(그대로)
    background: 0x06050b,
    fog: { color: 0x1a1330, near: 34, far: 150 }, // 멀수록 푸르게 잠기는 밤 안개 (실내라 옅게)
    hemi: { sky: 0x8794d6, ground: 0x6e4a40, intensity: 6.4 }, // 위는 차가운 밤하늘, 아래는 따뜻한 돌바닥 반사 (형태가 읽히게 — 탑뷰 가독성 위해 5.8→6.4)
    key: { color: 0xd8e2ff, intensity: 1.7 }, // 창으로 드는 차가운 달빛 (그림자·윤곽용)
    rim: { color: 0x8a6cff, intensity: 0.6 }, // 뒤에서 비추는 은은한 림 — 실루엣 분리 (바닥에 보라 띠가 지지 않게 1.1 → 0.6)
    torch: 0xffc27a,
    torches: false, // 벽 횃불 없음 (2026-11-29 사용자 결정) — 밝기는 반구광·키·샹들리에가 한다
    light: { pool: 0xffc270, poolDeep: 0xd8304a, ember: 0xffb066, shaft: 0xb060ff, haze: 0x7a1230 }, // 가짜 빛(빛 웅덩이·빛줄기·불티·안개) — 주황을 눌러 노랑 섞인 온기로
    decals: null,
    rune: false,
    banner: false,
    // GLB 로 그릴 것 (없으면 코드 도형)
    models: { pillar: 'arch_pillar_ornate', torch: 'prop_torch', door: { frame: 'door_frame', leaf: 'door_leaf', lock: 'door_lock' } },
    // 건축 모듈 (ArchKit): 벽 몰딩 패널·벽-천장 아치 리브 (전부 InstancedMesh).
    // 천장 서까래(아치 들보 고리, ceil_rafter_module)는 2026-11-30 사용자 지시로 뺌 — 기둥 위 다리로 바꿔 보다가 원래대로 하고 아치만 없앰
    arch: { panel: 'arch_wall_molding', rib: 'arch_wall_arch_rib' },
    // 둥근 벽 꾸미기 (2026-12-03 사용자 궁전 아트 A·B — render/PalaceRing.js). 자리는 maps.js(기둥)·각도(하늘 창)
    ring: {
      // 벽에 반쯤 박힌 기둥: 전용 모델(palace_pilaster)이 오면 그것, 아니면 홀 기둥 모델. 폭·높이(m) — 높이 8.6 = 위 리브 밑동
      pilaster: { models: ['palace_pilaster', 'arch_pillar_ornate'], width: 1.5, height: 8.6 },
      // 하늘 창: 리브 사이(15°+30°×k) 스테인드글라스 위. tex = 2:1 파노라마 그림 키(assets.js, 없으면 코드 하늘)
      sky: {
        tex: 'tex.palace_sky', count: 12, phase: 0.5, w: 3.2, y0: 8.4, y1: 13.3, horizon: 0.31,
        frame: 0.32, depth: 0.35, skipDoor: 5,
        // 창 안 하늘 찍는 법 (PalaceRing.skyMaterial): repeat = 한 바퀴에 그림 되풀이 수 (창 12개와 서로소인 5 → 12개 창이 모두 다른 부분) ·
        //  horizonV = 올려다본 각 horizonElev(°)일 때 보이는 그림 높이(위에서 비율) · vScale = 1 rad 당 그림 높이 (repeat/π 면 가로세로 비율 그대로, 조금 작게 해 위쪽까지 담음) ·
        //  topFade = 그림 맨 위 이 비율 안은 어두운 하늘로 녹임 (더 올려다봐도 줄무늬 없이)
        view: { repeat: 5, horizonV: 0.37, horizonElev: 28, vScale: 1.15, topFade: 0.06, topColor: 0x1a0a10 },
        // 창틀 모델 (12-03 GLB): 열린 곳(하늘 깔 곳) 비율 = 모델 전체 폭·높이 대비 w·h, 아래끝 높이 y. 못 받으면 코드 창틀(frame·depth)
        model: { name: 'palace_sky_window', open: { w: 0.46, h: 0.75, y: 0.13 }, wallGap: 0 },
        tint: 0xffffff, frameColor: 0x2a2230, trimColor: 0xb08a3a,
        fallbackGradient: [[0, '#07040c'], [0.1, '#2a0b1c'], [0.22, '#8a1b22'], [0.3, '#e0602e'], [0.36, '#3a0d14'], [1, '#050306']],
        fallbackSilhouette: '#0b0610',
      },
      // 벽 맨 위 처마 띠: 단면 [벽에서 튀어나온 m, 띠 아래에서의 높이 m] · 금색 줄
      cornice: { height: 1.3, profile: [[0, 0], [0.18, 0], [0.18, 0.22], [0.1, 0.32], [0.12, 0.6], [0.45, 1.05], [0.5, 1.3], [0, 1.3]],
        color: 0x2c2533, bandColor: 0xb08a3a, bandInset: 0.19, bandH: 0.08, bandY: 0.25 },
    },
    lobby: { window: 'palace_window' }, // 대기실 뒷벽 가운데 (banner 자리)
    annexCut: 3.5, // 양옆 네모 방 벽: 술래 화면에선 이 높이(m)까지만 (위는 1인칭 화면에만) — 방 안이 보이고 소환할 수 있게 (2026-12-02 사용자)
    // 미니맵: 걷는 곳(보랏빛 대리석)이 벽보다 밝게 + 금테 벽 (둥근 벽 바깥은 void 로 — TopDownMap 이 bounds 원 밖을 비움)
    minimap: { void: '#040308', floor: [70, 54, 92], wall: '#241a30', wallEdge: 'rgba(214,170,70,0.75)', wallDeep: '#1a1324',
      pillar: ['#d4b46a', '#8a7048', '#45351f'], door: '#0b0710', doorFrame: 'rgba(214,170,70,0.85)' },
  },
  // 어둠의 미로 성채 (2026-11-29, 사용자 사진 IMG_1324): 지하 성채·감옥 미로.
  // 돌벽 + 분필 낙서 + 횃불은 던전 그대로, 문은 궁전 문 GLB 로 통일. 빛만 더 차갑고 어둡게.
  maze: {
    // 2026-11-29 사용자: 맵끼리 물건이 겹치면 안 된다(다른 맵이니까) → 궁전 고딕 기둥·금장 벽 패널·궁전 천장 무늬를 미로에서 뺌.
    // 기둥은 돌벽 텍스처 돌기둥(DungeonKit), 천장은 어두운 돌 천장(코드 그림)
    // 2026-11-30 사용자: Gemini 이끼 돌 텍스처로 (벽돌 크게 · 바닥 살짝 어둡게 · 들보 천장). 원본 art/textures/maze_*_ref_gemini.webp
    tex: { wall: 'tex.maze_wall', floor: 'tex.maze_floor', pillar: 'tex.pillar', ceiling: 'tex.maze_ceiling' },
    wallWorldTile: 7, // 벽 텍스처 한 장 = 가로 7m × 세로 7m (칸마다 2m 로 붙이면 벽돌이 자글거렸다, 4m 도 14m 벽엔 잘았다 — render/worldUv.js)
    background: 0x06070c,
    fog: { color: 0x0a0e18, near: 30, far: 130 }, // 2026-11-29: 복도 끝도 또렷하게 // 복도 끝이 어둠에 잠기게
    // 2026-11-30 사용자: 윗부분이 안개 낀 것처럼 살짝 뿌옇고 어둡게 → 천장 쪽 반투명 안개 판 여러 겹 (render/HeightHaze.js)
    haze: { color: 0x161b27, from: 5.5, to: 13.6, layers: 8, opacity: [0.07, 0.32], drift: 0.006 },
    // 횃불을 뺀 뒤(2026-11-29) 기본 환경광을 조금 올려 너무 어둡지 않게
    hemi: { sky: 0x8fa2d8, ground: 0x3a3230, intensity: 4.8 },
    key: { color: 0xd8e4ff, intensity: 2.2 },
    torch: 0xffc27a,
    torchGlow: { scale: 0.6, opacity: 0.8 },
    // 벽 횃불 (2026-12-02 사용자: 11-29 '없음'을 미로만 되돌림 — 무작위로 띄엄띄엄, 불꽃·빛은 샹들리에 방식).
    //  'lit' = 맵 데이터에서 불 켜진 자리(t.lit, maps.js)만. 진짜 조명 없음: 작은 불꽃 + 빛무리(config/flames.js 모양) + 벽·바닥 빛 번짐
    torches: 'lit',
    torchFlame: { flame: [0.2, 0.36], halo: 0.9, haloOpacity: 0.24 },
    torchPool: { color: 0xffb060, floor: [2.6, 0.22], wall: [1.3, 1.6, 0.18] }, // floor: [반지름, 진하기], wall: [폭, 높이, 진하기] (m)
    decals: { chalk: [0, 1, 2, 3, 6, 9], red: [0] },
    rune: false,
    banner: true,
    models: { torch: 'prop_torch', door: { frame: 'door_frame', leaf: 'door_leaf', lock: 'door_lock' } }, // 탈출문은 게임 표시라 궁전과 같은 모양 유지
    // 레버 문 겉모습 (2026-12-03, render/LeverGates.js — 판정·대기시간은 balance.gate). openH = 문판 높이 = 위 벽 밑면, peek = 열렸을 때 위 벽 아래로 보이는 문판,
    //  closeSec·openSec = 내려오는·올라가는 시간, lever: 높이 y · 받침 크기 · 손잡이 길이 · 벽에서 나온 거리 · 세로에서 벽 밖으로 기운 각(rad, 코드 손잡이) · modelLean = 손잡이 모델이 원래 기운 각
    //  hubLow = 손잡이 모델 아래 몇 % 를 경첩 블록으로 볼지(회전축 = 그 가운데) · hubOut = 경첩 가운데가 받침 앞면에서 나온 거리(m) — 모델일 때
    leverGate: {
      openH: 7.5, slabT: 0.5, peek: 0.6, closeSec: 0.45, openSec: 1.6,
      models: { slab: 'maze_gate', base: 'maze_lever_base', handle: 'maze_lever_handle' },
      colors: { wood: 0x6e4c32, iron: 0x5c5048, knob: 0xb02a24 },
      lever: { y: 1.4, base: 1.0, len: 0.9, out: 0.25, angle: 0.45, modelLean: 0.5, hubLow: 0.3, hubOut: 0.02 },
    },
    arch: null, // 궁전 건축 모듈(서까래·몰딩 패널) 없음
    minimap: { void: '#06070c', floor: [96, 102, 104], wall: '#2c323a', wallEdge: 'rgba(140,190,110,0.7)', wallDeep: '#20252c',
      pillar: ['#a8b0bc', '#6c7480', '#40464e'], door: '#0a0d12', doorFrame: 'rgba(170,180,195,0.85)' }, // 밝은 돌 바닥 길 + 어두운 벽 + 이끼 테 (길이 눈에 띄게)
  },
  // 햇살 미술실 (2026-11-30 사용자: 귀염뽀짝·낮 햇살·밝게 — 해피한 느낌은 이 맵만). 임시 맵, 2D·소품은 사용자가 바꿔 끼움.
  // 크림색 물감 벽 + 밝은 나무 마루 + 나무 격자 천장, 따뜻한 햇빛 키 + 밝은 반구광, 어두운 키트 색(걸레받이·외곽선)을 파스텔로.
  artroom: {
    tex: { wall: 'tex.art_wall', floor: 'tex.art_floor', ceiling: 'tex.art_ceiling' },
    wallWorldTile: 6, // 벽 텍스처 한 장 = 6m (render/worldUv.js)
    floorTile: 4, // 바닥 텍스처 한 장 = 4m (마루 무늬)
    ceilingColor: 0xfff4e4, // 천장 텍스처 색 곱 (기본은 보랏빛 0xb9b2d6)
    // 벽·벽 윗면(술래 탑뷰에서 바닥과 구분되게 파스텔 하늘색)·걸레받이(나무)·외곽선(진갈색)
    kitColors: { stone: 0xffffff, stoneTop: 0x8fb8e6, stoneDark: 0xd9a77a, outline: 0x7a5440 },
    background: 0xfff3dc,
    fog: { color: 0xfbeedb, near: 90, far: 260 }, // 햇살 든 공기 — 아주 멀리만. 가까우면 높은 술래 탑뷰가 크림색으로 바램
    hemi: { sky: 0xfff6e6, ground: 0xe9c9a0, intensity: 1.35 }, // 텍스처가 밝아서 궁전(6.4)보다 훨씬 낮게 — 2.6 은 하얗게 날아감, 창 햇살이 보이게 1.6 → 1.35
    key: { color: 0xfff0d2, intensity: 1.6 }, // 창으로 드는 오후 햇빛
    torch: 0xffd27a,
    torches: false,
    hangCord: 0xb48a64, // 천장 조명·모빌을 매단 줄 (render/PalaceBuilder — 기본은 검은 사슬)
    decals: null,
    rune: false,
    banner: false,
    post: { exposure: 1.2, grade: 0.15, vignette: 0.12 }, // 노출 1.55 → 1.2, 차가운 그림자 색보정·가장자리 어둡게를 약하게 (밝고 따뜻하게)
    topPost: { exposure: 1.05, grade: 0.15 }, // 술래 3D 탑뷰 (기본 1.62 — 밝은 맵은 하얗게 날아감)
    models: { door: { frame: 'door_frame', leaf: 'door_leaf', lock: 'door_lock' } }, // 탈출문은 게임 표시라 같은 모양 유지
    arch: null,
    // 창밖 풍경 (render/WindowView.js) — art_window(5.2 × 5.0) 창살 안쪽 크기, 창 아래끝(map y 1.6) 기준
    windowView: { kind: 'artwindow', w: 4.5, y0: 0.5, y1: 4.7, back: 0.1 },
    // 창 햇살 (render/WindowLight.js, 궁전 스테인드글라스 빛과 같은 방법) — 따뜻한 오후 햇빛 색
    windowLight: { kinds: ['artwindow'], win: { yB: 2.2, yT: 6.1, hw: 2.0 }, color: 0xffdc96, shaftAlpha: [0.12, 0.09], patchAlpha: 0.2, poolAlpha: 0.05 }, // 밝은 방이라 궁전(0.04·0.26)보다 훨씬 세게
    // 벽에 붙인 아이들 낙서 6장 (2026-12-02 사용자, 원본 art/textures/artroom_wall — render/WallArt.js): 방마다 나눠서, 한 변 size m,
    //  가운데 높이 y, 벽을 따라 spacing 간격 후보 중 서로 size×1.6 이상 떨어진 max 장, 창·문·키 큰 소품(avoid·tall)은 피함, ±tilt° 삐뚤게
    // 미니맵: 3D 탑뷰처럼 밝은 나무 마루 + 남색 벽 윗면 + 크림색 벽 테
    minimap: { void: '#26304f', floor: [226, 190, 134], floorVar: 8, wall: '#36467a', wallEdge: 'rgba(255,246,226,0.95)', wallDeep: '#2b375f',
      pillar: ['#fff4e0', '#e0c49a', '#b08a5c'], door: '#7a5638', doorFrame: 'rgba(255,240,215,0.95)' },
    wallArt: { keys: ['art.wall1', 'art.wall2', 'art.wall3', 'art.wall4', 'art.wall5', 'art.wall6'], size: 5, y: 5.4, spacing: 7, max: 16, tilt: 4, avoid: ['artwindow'] },
  },
};

// 맵 id → 테마 id
export const MAP_THEME = {
  dungeon: 'dungeon',
  palace: 'palace',
  maze: 'maze',
  artroom: 'artroom',
};

export function themeFor(mapId) {
  return THEMES[MAP_THEME[mapId]] || THEMES.dungeon;
}
