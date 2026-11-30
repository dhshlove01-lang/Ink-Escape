// 그래픽 품질 (컴퓨터 팬·발열 줄이기). 화면에서 고르면 브라우저에 저장된다 (GraphicsSettings).
// maxWidth: 3D 를 이 가로 픽셀보다 크게 그리지 않는다 (더 큰 화면은 늘려서 보여 줌 — 픽셀 수가 곧 GPU 부담)
// fps: 초당 최대 그리기 횟수, antialias: 계단 현상 줄이기(다음 판부터 적용)
// post: 선 없는 기본 렌더의 후처리(블룸·톤매핑·색보정, render/PostRenderer.js). '끄기'는 후처리 없이 그냥 그린다
// shadows: 키 라이트 실시간 그림자 (부드러운 PCF). '끄기'는 꺼서 가볍게
// ('잉크 선' 스타일은 품질과 별개의 토글 — GraphicsSettings 의 inkStyle, render/InkRenderer.js)
export const GRAPHICS = {
  low: { maxWidth: 1100, fps: 45, antialias: false, post: false, shadows: false },
  mid: { maxWidth: 2560, fps: 60, antialias: true, post: true, shadows: true },
  high: { maxWidth: 4096, fps: 60, antialias: true, post: true, shadows: true },
};
export const GRAPHICS_DEFAULT = 'mid';
export const MENU_FPS = 30; // 로비·결과 화면 3D 무대
export const BACKGROUND_FPS = 15;
export const SHADOW_MIN_SIZE = 0.6; // 가장 긴 변이 이보다 작은 맵 조각(잉크병·잔돌·통 테·벽 사슬 고리)은 그림자를 던지지 않는다 (2026-11-30 성능)
export const SHADOW_HZ = 20; // 전장 그림자 지도를 다시 그리는 횟수(초당). 맵은 안 움직이고, 캐릭터·몬스터 그림자만 이만큼 늦게 따라온다 // 창이 다른 창 뒤로 갔을 때 (보이는데 포커스가 없을 때)

// 타이틀 화면 뒤 맵 둘러보기 (2026-11-30 사용자: "맵들을 천천히 이동하면서 번갈아 보여 주기, 맵이 늘면 자동으로").
// 맵 목록은 PLAYABLE_MAP_IDS 그대로. 장면마다 맵 하나, 바닥 위를 곧게 천천히 지나가며 앞을 본다 (render: ui/TitleFlyover.js)
export const TITLE_FLYOVER = {
  shotSec: 14, // 장면 하나 길이
  fadeSec: 1.4, // 장면이 바뀔 때 어두워졌다 밝아지는 시간
  length: [7, 13], // 카메라가 지나가는 거리(m) — 길수록 빨라 보인다
  height: [2.6, 3.3], // 카메라 높이(m): 시작 → 끝 (살짝 떠오르며)
  lookH: 2.4, // 바라보는 곳 높이(m)
  pan: 0.12, // 장면 동안 고개를 돌리는 양(라디안)
  clearance: 0.9, // 지나가는 길 양옆에 이만큼 비어 있어야 (기둥·소품 통과 안 하게)
  viewMax: 40, // 끝에서 앞이 이만큼 트여 있으면 만점 (트인 길을 고른다)
  sideMax: 14, // 길 양옆이 이만큼 트여 있으면 만점 (좁은 복도보다 넓은 방·홀을 고른다)
  fov: 60,
};
